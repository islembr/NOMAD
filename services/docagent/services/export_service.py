import re
from html import escape
from pathlib import Path

from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable

EXPORT_DIR = Path("exports")
EXPORT_DIR.mkdir(exist_ok=True)


# ---------------------------------------------------------------------------
# Helpers — parse Markdown lines
# ---------------------------------------------------------------------------

def _parse_inline(text: str):
    """
    Retourne une liste de tuples (segment, bold, italic) depuis du Markdown inline.
    Supporte **gras**, *italique*, ***gras+italique***.
    """
    pattern = re.compile(r"(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*)")
    parts = []
    last = 0
    for m in pattern.finditer(text):
        if m.start() > last:
            parts.append((text[last:m.start()], False, False))
        if m.group(2):
            parts.append((m.group(2), True, True))
        elif m.group(3):
            parts.append((m.group(3), True, False))
        elif m.group(4):
            parts.append((m.group(4), False, True))
        last = m.end()
    if last < len(text):
        parts.append((text[last:], False, False))
    return parts


def _md_to_reportlab_html(text: str) -> str:
    """Convertit le Markdown inline en HTML compatible ReportLab."""
    text = escape(text)
    # ***bold+italic***
    text = re.sub(r"\*\*\*(.+?)\*\*\*", r"<b><i>\1</i></b>", text)
    # **bold**
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    # *italic*
    text = re.sub(r"\*(.+?)\*", r"<i>\1</i>", text)
    # échapper les & < > restants (hors balises)
    # On fait simple : on ne touche pas aux balises déjà insérées
    return text


# ---------------------------------------------------------------------------
# TXT export
# ---------------------------------------------------------------------------

def export_txt(text: str, filename: str = "document.txt") -> Path:
    path = EXPORT_DIR / Path(filename).name
    path.write_text(text, encoding="utf-8")
    return path


# ---------------------------------------------------------------------------
# DOCX export  (Markdown → styles Word)
# ---------------------------------------------------------------------------

def export_docx(text: str, filename: str = "document.docx") -> Path:
    path = EXPORT_DIR / Path(filename).name
    doc = Document()

    # Marges
    for section in doc.sections:
        section.top_margin    = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin   = Inches(1.2)
        section.right_margin  = Inches(1.2)

    for raw_line in text.splitlines():
        line = raw_line.rstrip()

        # Titres
        if line.startswith("### "):
            p = doc.add_heading(line[4:], level=3)
        elif line.startswith("## "):
            p = doc.add_heading(line[3:], level=2)
        elif line.startswith("# "):
            p = doc.add_heading(line[2:], level=1)

        # Séparateur horizontal
        elif line.strip() in ("---", "***", "___"):
            doc.add_paragraph("─" * 60)

        # Listes à puces  (- ou *)
        elif re.match(r"^[-*]\s+", line):
            content = re.sub(r"^[-*]\s+", "", line)
            p = doc.add_paragraph(style="List Bullet")
            _add_inline_runs(p, content)

        # Listes numérotées
        elif re.match(r"^\d+\.\s+", line):
            content = re.sub(r"^\d+\.\s+", "", line)
            p = doc.add_paragraph(style="List Number")
            _add_inline_runs(p, content)

        # Blockquote
        elif line.startswith("> "):
            content = line[2:]
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.5)
            run = p.add_run(content)
            run.italic = True
            run.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)

        # Ligne vide
        elif line.strip() == "":
            doc.add_paragraph("")

        # Paragraphe normal
        else:
            p = doc.add_paragraph()
            _add_inline_runs(p, line)

    doc.save(str(path))
    return path


def _add_inline_runs(paragraph, text: str):
    """Ajoute des runs avec gras/italique dans un paragraphe Word."""
    for segment, bold, italic in _parse_inline(text):
        run = paragraph.add_run(segment)
        run.bold   = bold
        run.italic = italic


# ---------------------------------------------------------------------------
# PDF export  (Markdown → ReportLab styles)
# ---------------------------------------------------------------------------

def export_pdf(text: str, filename: str = "document.pdf") -> Path:
    path = EXPORT_DIR / Path(filename).name

    doc = SimpleDocTemplate(
        str(path),
        pagesize=A4,
        rightMargin=2.5 * cm,
        leftMargin=2.5 * cm,
        topMargin=2.5 * cm,
        bottomMargin=2.5 * cm,
    )

    base = getSampleStyleSheet()

    # Styles personnalisés
    styles = {
        "h1": ParagraphStyle(
            "h1",
            parent=base["Heading1"],
            fontSize=20,
            textColor=colors.HexColor("#1e293b"),
            spaceAfter=10,
            spaceBefore=16,
            leading=26,
        ),
        "h2": ParagraphStyle(
            "h2",
            parent=base["Heading2"],
            fontSize=16,
            textColor=colors.HexColor("#334155"),
            spaceAfter=8,
            spaceBefore=12,
            leading=22,
        ),
        "h3": ParagraphStyle(
            "h3",
            parent=base["Heading3"],
            fontSize=13,
            textColor=colors.HexColor("#475569"),
            spaceAfter=6,
            spaceBefore=10,
            leading=18,
        ),
        "body": ParagraphStyle(
            "body",
            parent=base["Normal"],
            fontSize=11,
            textColor=colors.HexColor("#1e293b"),
            spaceAfter=6,
            leading=16,
        ),
        "bullet": ParagraphStyle(
            "bullet",
            parent=base["Normal"],
            fontSize=11,
            textColor=colors.HexColor("#1e293b"),
            leftIndent=20,
            bulletIndent=8,
            spaceAfter=4,
            leading=16,
        ),
        "quote": ParagraphStyle(
            "quote",
            parent=base["Normal"],
            fontSize=11,
            textColor=colors.HexColor("#64748b"),
            leftIndent=24,
            borderPad=6,
            spaceAfter=8,
            leading=16,
            italic=True,
        ),
    }

    story = []

    for raw_line in text.splitlines():
        line = raw_line.rstrip()

        if line.startswith("### "):
            story.append(Paragraph(_md_to_reportlab_html(line[4:]), styles["h3"]))

        elif line.startswith("## "):
            story.append(Paragraph(_md_to_reportlab_html(line[3:]), styles["h2"]))

        elif line.startswith("# "):
            story.append(Paragraph(_md_to_reportlab_html(line[2:]), styles["h1"]))

        elif line.strip() in ("---", "***", "___"):
            story.append(Spacer(1, 4))
            story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cbd5e1")))
            story.append(Spacer(1, 4))

        elif re.match(r"^[-*]\s+", line):
            content = re.sub(r"^[-*]\s+", "", line)
            story.append(Paragraph(f"• {_md_to_reportlab_html(content)}", styles["bullet"]))

        elif re.match(r"^\d+\.\s+", line):
            m = re.match(r"^(\d+)\.\s+(.*)", line)
            num, content = m.group(1), m.group(2)
            story.append(Paragraph(f"{num}. {_md_to_reportlab_html(content)}", styles["bullet"]))

        elif line.startswith("> "):
            story.append(Paragraph(_md_to_reportlab_html(line[2:]), styles["quote"]))

        elif line.strip() == "":
            story.append(Spacer(1, 8))

        else:
            story.append(Paragraph(_md_to_reportlab_html(line), styles["body"]))

    doc.build(story)
    return path
