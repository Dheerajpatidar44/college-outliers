from pathlib import Path

import pytest

from app.services.parser_service import parse_handout_document, parse_quiz_document

DAY1_HANDOUT = Path(r"c:\Users\HP\Downloads\Excel Material\Excel\Day01\2_Student_Print\IOTA_DA_Excel_D01_Student_Handout.pdf")
DAY2_HANDOUT = Path(r"c:\Users\HP\Downloads\Excel Material\Excel\Day02\2_Student_Print\IOTA_DA_Excel_D02_Student_Handout.pdf")
DAY2_QUIZ = Path(r"c:\Users\HP\Downloads\Excel Material\Excel\Day02\2_Student_Print\IOTA_DA_Excel_D02_Warmup_Quiz.pdf")


@pytest.mark.skipif(not DAY1_HANDOUT.exists(), reason="Sample Day 1 PDF not present")
def test_parse_real_day1_handout():
    title, sections = parse_handout_document(DAY1_HANDOUT, fallback_title="Day 1")
    assert "Day 1" in title
    assert len(sections) >= 5
    # Repeating CONFIDENTIAL footer should be stripped
    assert all("CONFIDENTIAL" not in str(sec) for sec in sections)


@pytest.mark.skipif(not DAY2_HANDOUT.exists(), reason="Sample Day 2 PDF not present")
def test_parse_real_day2_handout():
    title, sections = parse_handout_document(DAY2_HANDOUT, fallback_title="Day 2")
    assert "Day 2" in title
    assert len(sections) >= 5


@pytest.mark.skipif(not DAY2_QUIZ.exists(), reason="Sample Day 2 Quiz PDF not present")
def test_parse_real_day2_warmup_quiz():
    title, questions = parse_quiz_document(DAY2_QUIZ, fallback_title="Day 2 Quiz")
    assert "Quiz" in title
    assert len(questions) == 6
    assert all(len(q["options_json"]) == 4 for q in questions)
    assert all(q["correct_index"] is None for q in questions)
