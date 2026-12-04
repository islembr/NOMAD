
from services.llm_service import generate_response


def analyze_document(text: str) -> str:
    prompt = f"""
Tu es un expert en analyse documentaire.

Analyse le document suivant :
{text}

Présente clairement :
1. Le sujet principal.
2. Un résumé structuré.
3. Les informations importantes.
4. Les informations manquantes.
5. Les erreurs ou problèmes détectés.

Ne crée aucune information absente du document.
"""
    return generate_response(prompt)
