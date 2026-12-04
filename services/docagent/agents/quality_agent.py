
from services.llm_service import generate_response


def evaluate_quality(text: str) -> str:
    prompt = f"""
Tu es un agent spécialisé dans la qualité rédactionnelle.

Évalue ce document :
{text}

Analyse :
1. Grammaire et orthographe.
2. Clarté et lisibilité.
3. Structure et organisation.
4. Répétitions.
5. Suggestions d'amélioration.

Donne une note indicative sur 100 et justifie-la.
"""
    return generate_response(prompt)
