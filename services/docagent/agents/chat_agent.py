
from services.llm_service import generate_response


def chat_with_document(text: str, question: str, history: list = None) -> str:
    """
    Agent de chat qui répond aux questions sur le document en langage naturel.

    Args:
        text: Le contenu du document
        question: La question de l'utilisateur
        history: L'historique des conversations précédentes (optionnel)
    """

    # Construire le contexte de l'historique si disponible
    history_context = ""
    if history:
        history_context = "\n\nHistorique de la conversation:\n"
        for item in history[-5:]:  # Garder les 5 derniers échanges
            history_context += f"Utilisateur: {item.get('question', '')}\n"
            history_context += f"Assistant: {item.get('answer', '')}\n\n"

    prompt = f"""
Tu es un assistant intelligent spécialisé dans l'analyse de documents.

Document de référence :
{text}

{history_context}

Question de l'utilisateur :
{question}

Instructions :
1. Réponds de manière claire et concise à la question.
2. Base-toi UNIQUEMENT sur le contenu du document fourni.
3. Si la réponse n'est pas dans le document, dis-le clairement.
4. Cite les passages pertinents du document si nécessaire.
5. Sois conversationnel et naturel dans tes réponses.
6. Si l'utilisateur demande une action (correction, reformulation), explique comment utiliser les fonctionnalités appropriées.

Réponds maintenant à la question :
"""

    return generate_response(prompt)
