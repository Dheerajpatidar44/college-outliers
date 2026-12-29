from app.services.filename_matcher import detect_day_and_slot


def test_detects_iota_handout_and_quiz():
    assert detect_day_and_slot("IOTA_DA_Excel_D01_Student_Handout.pdf") == (1, "handout")
    assert detect_day_and_slot("IOTA_DA_Excel_D02_Student_Handout.pdf") == (2, "handout")
    assert detect_day_and_slot("IOTA_DA_Excel_D02_Warmup_Quiz.pdf") == (2, "quiz")
    assert detect_day_and_slot("Day02_Practice_Start.xlsx") == (2, "practice")
    assert detect_day_and_slot("Day16_Debug_Broken.xlsx") == (16, "practice")
    assert detect_day_and_slot("Excel_Cheat_Sheet.docx") == (None, "handout")
