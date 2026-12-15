"""Grades patient answers against the approved plan (coordinate with Member 5).

The backend decides what is correct; it does not trust the frontend to do so.
"""
from .schemas import ComprehensionAnswer


def grade_answers(plan_items: list[dict], answers: list[ComprehensionAnswer]) -> list[dict]:
    """Raise ValueError unless there is exactly one answer per medicine in the plan."""
    expected = {item["medicine_id"]: item for item in plan_items}
    ids = [a.medicine_id for a in answers]
    if len(ids) != len(set(ids)) or set(ids) != set(expected):
        raise ValueError("Send exactly one answer for each medicine in the plan.")

    graded = []
    for answer in answers:
        item = expected[answer.medicine_id]
        slots = item["slots"]
        graded.append({
            **answer.model_dump(),
            "which_medicine_correct": answer.chosen_identity_id == item["identity"]["identity_id"],
            "how_much_correct": answer.chosen_dose_units == slots[0]["dose_units"],
            "when_correct": answer.chosen_times is not None
            and sorted(answer.chosen_times) == sorted(s["time_of_day"] for s in slots),
        })
    return graded


def count_correct(graded: list[dict]) -> tuple[int, int]:
    keys = ("which_medicine_correct", "how_much_correct", "when_correct")
    return sum(g[k] for g in graded for k in keys), len(graded) * len(keys)
