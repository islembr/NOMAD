
from agents.analyzer_agent import analyze_document
from agents.quality_agent import evaluate_quality
from agents.consistency_agent import check_consistency


def supervise_document(text: str) -> dict:
    analysis = analyze_document(text)
    quality = evaluate_quality(text)
    consistency = check_consistency(text)

    return {
        "analysis": analysis,
        "quality": quality,
        "consistency": consistency
    }
