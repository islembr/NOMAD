import asyncio
import os
import unittest
from unittest.mock import patch

from fastapi import HTTPException
from pypdf import PdfReader

import main
from agents import analyzer_agent, consistency_agent, quality_agent
from services.document_service import extract_text
from services.export_service import export_docx, export_pdf, export_txt
from workflows.document_workflow import process_document


class FakeRequest:
    def __init__(self, filename, content):
        self.headers = {"x-document-name": filename, "content-length": str(len(content))}
        self.content = content

    async def stream(self):
        yield self.content


class DocAgentTests(unittest.TestCase):
    def test_txt_docx_pdf_extraction_and_export(self):
        text = "# Namib report\nRecorded value: 42 & <script>bad</script>"
        for extension, exporter in (("txt", export_txt), ("docx", export_docx), ("pdf", export_pdf)):
            path = exporter(text, f"test-{extension}.{extension}")
            try:
                self.assertTrue(path.exists())
                self.assertIn("Namib report", extract_text(str(path)))
                if extension == "pdf":
                    self.assertIn("<script>", PdfReader(str(path)).pages[0].extract_text())
            finally:
                path.unlink(missing_ok=True)

    def test_upload_extracts_without_calling_ai_and_rejects_bad_type(self):
        with patch.object(main, "restructure_document", side_effect=AssertionError("AI invoked")):
            response = asyncio.run(main.upload_raw(FakeRequest("journal.txt", b"Namib field note")))
        self.assertEqual(response["text"], "Namib field note")
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(main.upload_raw(FakeRequest("bad.exe", b"payload")))
        self.assertEqual(raised.exception.status_code, 400)

    def test_missing_provider_returns_503(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            with self.assertRaises(HTTPException) as raised:
                asyncio.run(main.ai_call(lambda: "should not run"))
        self.assertEqual(raised.exception.status_code, 503)

    def test_supervisor_uses_specialized_agents_with_mock_provider(self):
        with patch.object(analyzer_agent, "generate_response", return_value="summary"), \
             patch.object(quality_agent, "generate_response", return_value="quality"), \
             patch.object(consistency_agent, "generate_response", return_value="consistency"):
            self.assertEqual(process_document("Recorded field note"),
                             {"analysis": "summary", "quality": "quality", "consistency": "consistency"})

    def test_restructure_returns_proposal_and_preserves_original(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": "mock-only"}), \
             patch.object(main, "restructure_document", return_value="# Field note"):
            response = asyncio.run(main.restructure(main.AnalysisRequest(text="Field note")))
        self.assertEqual(response, {"original_text": "Field note", "proposed_text": "# Field note"})


if __name__ == "__main__":
    unittest.main()
