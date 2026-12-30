from html import escape
from pathlib import Path
import re
from typing import Any

from docx import Document as DocxDocument
from pypdf import PdfReader

from app.services.docx_html_converter import convert_docx_to_styled_html
from app.services.html_sanitizer import sanitize_lesson_html, strip_leading_doc_header

_NOISE_PATTERNS = [
    re.compile(r"^CONFIDENTIAL\b", re.IGNORECASE),
    re.compile(r"^©\s*\d{4}\b", re.IGNORECASE),
    re.compile(r"^Page\s+\d+\s+of\s+\d+", re.IGNORECASE),
    re.compile(r"^Data Analytics\s*[—–-]\s*Excel\s*$", re.IGNORECASE),
    re.compile(r"^Day\s+\d+\s*·\s*(Student Handout|Warm-up Quiz)\s*$", re.IGNORECASE),
    re.compile(r"^Name:\s*_+.*Date:\s*_+", re.IGNORECASE),
]

_TITLE_DAY_RE = re.compile(r"Day\s+(\d{1,2})\s*[:\-–—]\s*(.+)", re.IGNORECASE)
_QUESTION_START_RE = re.compile(r"^(\d{1,2})[.)]\s+(.+)$")
_OPTION_RE = re.compile(r"^([A-D])[.)]\s+(.+)$")
_STEP_RE = re.compile(r"^Step\s+(\d{1,2})\s*[—–-]\s*(.+)$", re.IGNORECASE)
_BULLET_RE = re.compile(r"^[•\-\*]\s+(.+)$")
_NUMBERED_RE = re.compile(r"^(\d{1,2})[.)]\s+(.+)$")

_SECTION_HEADINGS = (
    "part a",
    "part b",
    "part c",
    "part d",
    "part e",
    "part f",
    "part g",
    "by the end of today",
    "golden rules",
    "key words",
    "how every class day runs",
    "the 16 days of excel",
    "your files",
    "check your work",
    "what just happened",
)


def extract_text_lines(file_path: Path) -> list[str]:
    ext = file_path.suffix.lower()
    raw_lines: list[str] = []

    if ext == ".pdf":
        reader = PdfReader(str(file_path))
        for page in reader.pages:
            text = page.extract_text() or ""
            raw_lines.extend(text.splitlines())
    elif ext == ".docx":
        doc = DocxDocument(str(file_path))
        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                raw_lines.append(paragraph.text)
        for table in doc.tables:
            for row in table.rows:
                cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if cells:
                    raw_lines.append(" | ".join(cells))
    else:
        raise ValueError(f"Unsupported document extension for parsing: {ext}")

    cleaned: list[str] = []
    for line in raw_lines:
        text = re.sub(r"\s+", " ", line.replace("\u00a0", " ").replace("\ufffd", "-")).strip()
        if not text:
            continue
        if any(pattern.search(text) for pattern in _NOISE_PATTERNS):
            continue
        cleaned.append(text)
    return cleaned


def _looks_like_heading(line: str) -> bool:
    if len(line) > 95:
        return False
    lower = line.lower()
    if any(lower.startswith(prefix) for prefix in _SECTION_HEADINGS):
        return True
    if _STEP_RE.match(line):
        return True
    return False


def parse_handout_document(file_path: Path, fallback_title: str) -> tuple[str, list[dict[str, Any]]]:
    lines = extract_text_lines(file_path)
    if not lines:
        return fallback_title, [{"type": "paragraph", "text": "No readable text found in this document."}]

    title = fallback_title
    title_idx: int | None = None
    for idx, line in enumerate(lines[:10]):
        match = _TITLE_DAY_RE.search(line)
        if match:
            title = line
            title_idx = idx
            break

    body_lines = lines[title_idx + 1 :] if title_idx is not None else lines
    # Remove single metadata subtitle line right beneath title (e.g. "Data Analytics · Excel Day 1 of 16...")
    if body_lines and "·" in body_lines[0] and len(body_lines[0]) < 140:
        body_lines = body_lines[1:]

    sections: list[dict[str, Any]] = []
    current_bullets: list[str] = []
    current_numbered: list[str] = []
    current_paragraph: list[str] = []
    active_list_title: str | None = None

    def flush_paragraph() -> None:
        if current_paragraph:
            text = " ".join(current_paragraph).strip()
            if text:
                sections.append({"type": "paragraph", "text": text})
            current_paragraph.clear()

    def flush_bullets() -> None:
        nonlocal active_list_title
        if current_bullets:
            sections.append(
                {
                    "type": "bullets",
                    "title": active_list_title,
                    "items": list(current_bullets),
                }
            )
            current_bullets.clear()
            active_list_title = None

    def flush_numbered() -> None:
        nonlocal active_list_title
        if current_numbered:
            sections.append(
                {
                    "type": "numbered",
                    "title": active_list_title,
                    "items": list(current_numbered),
                }
            )
            current_numbered.clear()
            active_list_title = None

    for line in body_lines:
        if _looks_like_heading(line):
            flush_paragraph()
            flush_bullets()
            flush_numbered()
            if line.lower().startswith(("by the end of today", "golden rules")):
                active_list_title = line
            else:
                sections.append({"type": "heading", "title": line})
            continue

        if line.lower().startswith("checkpoint:"):
            flush_paragraph()
            flush_bullets()
            flush_numbered()
            sections.append(
                {
                    "type": "callout",
                    "label": "Checkpoint",
                    "text": line[len("checkpoint:") :].strip(),
                }
            )
            continue

        bullet_match = _BULLET_RE.match(line)
        if bullet_match:
            flush_paragraph()
            flush_numbered()
            current_bullets.append(bullet_match.group(1).strip())
            continue

        num_match = _NUMBERED_RE.match(line)
        if num_match and active_list_title and "golden rules" in active_list_title.lower():
            flush_paragraph()
            flush_bullets()
            current_numbered.append(num_match.group(2).strip())
            continue

        if current_bullets or current_numbered:
            # Wrapped continuation line of the last list item
            if current_bullets:
                current_bullets[-1] = f"{current_bullets[-1]} {line}".strip()
            else:
                current_numbered[-1] = f"{current_numbered[-1]} {line}".strip()
            continue

        current_paragraph.append(line)
        if line.endswith((".", "?", "!")) and len(" ".join(current_paragraph)) >= 140:
            flush_paragraph()

    flush_paragraph()
    flush_bullets()
    flush_numbered()

    return title[:240], sections


def sections_to_html(sections: list[dict[str, Any]]) -> str:
    """Convert structured lesson sections into clean sanitized HTML."""
    parts: list[str] = []
    for section in sections:
        sec_type = section.get("type")
        if sec_type == "heading":
            parts.append(f"<h2>{escape(str(section.get('title', '')))}</h2>")
        elif sec_type == "paragraph":
            parts.append(f"<p>{escape(str(section.get('text', '')))}</p>")
        elif sec_type == "bullets":
            if section.get("title"):
                parts.append(f"<h3>{escape(str(section['title']))}</h3>")
            items = "".join(f"<li>{escape(str(i))}</li>" for i in section.get("items", []))
            parts.append(f"<ul>{items}</ul>")
        elif sec_type == "numbered":
            if section.get("title"):
                parts.append(f"<h3>{escape(str(section['title']))}</h3>")
            items = "".join(f"<li>{escape(str(i))}</li>" for i in section.get("items", []))
            parts.append(f"<ol>{items}</ol>")
        elif sec_type == "callout":
            label = escape(str(section.get("label", "Note")))
            text = escape(str(section.get("text", "")))
            parts.append(f"<blockquote><p><strong>{label}:</strong> {text}</p></blockquote>")
    return sanitize_lesson_html("\n".join(parts))


def parse_handout_to_html(file_path: Path, fallback_title: str) -> tuple[str, list[dict[str, Any]], str]:
    """Convert any DOCX (preserving exact tables, shading, borders, widths & formatting) or PDF into sanitized HTML."""
    ext = file_path.suffix.lower()

    if ext == ".docx":
        title, raw_html = convert_docx_to_styled_html(file_path, fallback_title=fallback_title)
        sanitized_html = strip_leading_doc_header(sanitize_lesson_html(raw_html), title=title)
        return title, [], sanitized_html

    # Fallback for PDF handouts
    title, sections = parse_handout_document(file_path, fallback_title=fallback_title)
    html_content = strip_leading_doc_header(sections_to_html(sections), title=title)
    return title, sections, html_content


def parse_quiz_document(file_path: Path, fallback_title: str) -> tuple[str, list[dict[str, Any]]]:
    lines = extract_text_lines(file_path)
    title = fallback_title
    for line in lines[:5]:
        if "quiz" in line.lower() and len(line) < 120:
            title = line
            break

    questions: list[dict[str, Any]] = []
    current_q: dict[str, Any] | None = None

    def push_current() -> None:
        if current_q and current_q["question_text"] and len(current_q["options_json"]) >= 2:
            questions.append(current_q)

    for line in lines:
        if line == title:
            continue
        if "questions ·" in line.lower() or "no laptop" in line.lower():
            continue

        q_match = _QUESTION_START_RE.match(line)
        if q_match:
            push_current()
            current_q = {
                "order_index": len(questions) + 1,
                "question_text": q_match.group(2).strip(),
                "options_json": [],
                "correct_index": None,
                "explanation": "",
            }
            continue

        opt_match = _OPTION_RE.match(line)
        if opt_match and current_q is not None:
            current_q["options_json"].append(opt_match.group(2).strip())
            continue

        # Handle wrapped continuation lines
        if current_q is not None:
            if current_q["options_json"]:
                current_q["options_json"][-1] = f"{current_q['options_json'][-1]} {line}".strip()
            else:
                current_q["question_text"] = f"{current_q['question_text']} {line}".strip()

    push_current()
    return title[:240], questions
