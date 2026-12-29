import re
from pathlib import Path
from typing import Literal

MaterialSlot = Literal["handout", "quiz", "practice"]

_DAY_PATTERN = re.compile(r"(?:^|[^a-zA-Z])(?:day|d)[\s_-]?0?(\d{1,2})(?:[^0-9]|$)", re.IGNORECASE)
_PRACTICE_EXTENSIONS = {".xlsx", ".xls", ".csv"}


def detect_day_and_slot(filename: str) -> tuple[int | None, MaterialSlot | None]:
    """Infer day number and material slot from filenames like IOTA_DA_Excel_D02_Warmup_Quiz.pdf."""
    stem = Path(filename).stem
    ext = Path(filename).suffix.lower()

    day_number: int | None = None
    match = _DAY_PATTERN.search(stem)
    if match:
        parsed_day = int(match.group(1))
        if 1 <= parsed_day <= 90:
            day_number = parsed_day

    lower = stem.lower()
    slot: MaterialSlot | None = None

    if any(keyword in lower for keyword in ("quiz", "warmup", "warm_up", "warm-up", "mcq")):
        slot = "quiz"
    elif any(keyword in lower for keyword in ("handout", "student_handout", "notes", "lesson", "guide")):
        slot = "handout"
    elif ext in _PRACTICE_EXTENSIONS or any(
        keyword in lower for keyword in ("practice", "debug", "home_practice", "workbook", "dataset")
    ):
        slot = "practice"
    elif ext in {".pdf", ".docx", ".doc"}:
        # Default unclassified PDF/DOCX docs to handout slot
        slot = "handout"

    return day_number, slot
