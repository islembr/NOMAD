from services.llm_service import generate_response


def restructure_document(text: str) -> str:
    """
    Restructure le texte brut extrait d'un PDF/DOCX/TXT en un document
    propre et organisé avec du Markdown (titres, sections, listes).
    Ne modifie PAS le contenu — uniquement la mise en forme.
    """
    prompt = f"""
Tu es un expert en mise en forme de documents.

Voici un texte brut extrait automatiquement d'un fichier (PDF, DOCX ou TXT).
Il peut contenir des sauts de ligne aléatoires, des espaces inutiles,
des titres non formatés et un manque de structure générale.

Texte brut :
{text}

Ta mission : restructurer ce texte en un document Markdown propre et lisible.

Règles ABSOLUES :
- Ne modifie JAMAIS le contenu, les faits, les chiffres, les dates ou les noms.
- N'ajoute AUCUNE information absente du texte original.
- N'enlève AUCUNE information du texte original.
- Utilise des titres Markdown (# pour titre principal, ## pour sections, ### pour sous-sections).
- Utilise des listes à puces (- ) pour les énumérations.
- Utilise **gras** pour les termes importants.
- Regroupe les paragraphes liés ensemble.
- Supprime les sauts de ligne inutiles et les espaces en trop.
- Retourne UNIQUEMENT le texte Markdown restructuré, sans explication.
"""
    return generate_response(prompt)
