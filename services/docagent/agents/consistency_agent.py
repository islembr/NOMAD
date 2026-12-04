
from services.llm_service import generate_response


def check_consistency(text: str) -> str:
    prompt = f"""
Tu es un agent spécialisé dans la cohérence documentaire.

Examine ce document :
{text}

Détecte :
1. Les contradictions entre les paragraphes.
2. Les dates incompatibles.
3. Les nombres ou statistiques contradictoires.
4. Les noms ou termes utilisés de manière incohérente.
5. Les informations qui semblent manquer.

Pour chaque problème, indique le passage concerné.
Ne décide pas toi-même quelle information est correcte.
"""
    return generate_response(prompt)
