from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls
from docx.shared import RGBColor

from app.services.html_sanitizer import sanitize_lesson_html
from app.services.parser_service import parse_handout_to_html


def test_sanitizer_keeps_safe_css_and_blocks_xss():
    dirty = (
        '<h2 style="color: #1F4E78; text-align: center">Title</h2>'
        '<script>alert(1)</script>'
        '<table><tr><th style="background-color: #05192D; color: #FFFFFF; background-image: url(evil.js)">Col</th></tr>'
        '<tr><td style="border: 1px solid #CBD5E1; behavior: url(x)">Val</td></tr></table>'
        '<p onclick="x()" style="color: #111111; font-size: 12pt">Safe</p>'
    )
    clean = sanitize_lesson_html(dirty)
    assert "<script>" not in clean
    assert "onclick" not in clean
    assert "url(" not in clean
    assert "behavior" not in clean
    assert "background-color: #05192D" in clean
    assert "color: #FFFFFF" in clean
    assert "text-align: center" in clean
    assert "border: 1px solid #CBD5E1" in clean
    assert "font-size: 12pt" in clean


def test_docx_handout_preserves_colors_shading_alignment_and_tables(tmp_path: Path):
    doc_path = tmp_path / "Styled_Handout.docx"
    doc = Document()
    h = doc.add_heading("Day 3: Tables & Cleaning", level=1)
    h.alignment = WD_ALIGN_PARAGRAPH.CENTER

    p = doc.add_paragraph("Use ")
    run = p.add_run("Ctrl + T")
    run.bold = True
    run.font.color.rgb = RGBColor(0x05, 0x96, 0x69)
    p.add_run(" to create a structured table.")

    table = doc.add_table(rows=2, cols=2)
    header_cell = table.cell(0, 0)
    header_cell.text = "Shortcut"
    header_cell._tc.get_or_add_tcPr().append(
        parse_xml(f'<w:shd {nsdecls("w")} w:fill="1F4E78"/>')
    )
    table.cell(0, 1).text = "Action"
    # Merge row 1 across 2 columns to test colspan
    merged = table.cell(1, 0).merge(table.cell(1, 1))
    merged.text = "Full-width merged note"

    doc.save(str(doc_path))

    title, _, html = parse_handout_to_html(doc_path, fallback_title="Day 3")
    assert "Day 3" in title
    assert "text-align: center" in html
    assert "background-color: #1F4E78" in html
    assert "color: #059669" in html
    assert 'colspan="2"' in html
    assert "Full-width merged note" in html
    assert "<strong>" in html
