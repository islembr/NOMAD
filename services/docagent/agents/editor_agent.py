
from services.llm_service import generate_response


def edit_document(text: str, instruction: str) -> str:
    prompt = f"""
Tu es un éditeur professionnel de documents.

Document original :
{text}

Instruction de l'utilisateur :
{instruction}

Réécris le document en respectant strictement l'instruction.

Règles :
- Préserve le sens du document.
- Ne modifie pas les faits, les dates ou les nombres.
- N'invente aucune information.
- Retourne uniquement la version modifiée.
"""
    return generate_response(prompt)
