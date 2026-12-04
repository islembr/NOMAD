
from agents.supervisor_agent import supervise_document
from agents.editor_agent import edit_document


def process_document(text: str) -> dict:
    return supervise_document(text)


def correct_document(text: str, instruction: str) -> dict:
    corrected_text = edit_document(text, instruction)

    return {
        "original_text": text,
        "corrected_text": corrected_text,
        "explanation": (
            "Le document a été modifié selon votre instruction. "
            "Vérifiez les changements avant de les accepter."
        )
    }
