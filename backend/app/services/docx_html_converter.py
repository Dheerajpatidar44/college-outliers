from __future__ import annotations

from html import escape
from pathlib import Path
import re
from typing import Any
from xml.etree import ElementTree as ET

from docx import Document as DocxDocument
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph

_HIGHLIGHT_MAP = {
    "yellow": "#FEF08A",
    "green": "#86EFAC",
    "cyan": "#A5F3FC",
    "magenta": "#F5D0FE",
    "blue": "#BFDBFE",
    "red": "#FECACA",
    "darkBlue": "#1E3A8A",
    "darkCyan": "#155E75",
    "darkGreen": "#166534",
    "darkMagenta": "#86198F",
    "darkRed": "#991B1B",
    "darkYellow": "#854D0E",
    "darkGray": "#4B5563",
    "lightGray": "#E5E7EB",
    "black": "#000000",
}

_ALIGN_MAP = {
    "left": "left",
    "start": "left",
    "center": "center",
    "right": "right",
    "end": "right",
    "both": "justify",
    "distribute": "justify",
}

_VALIGN_MAP = {
    "top": "top",
    "center": "middle",
    "bottom": "bottom",
}

_NOISE_LINE_RE = [
    re.compile(r"^CONFIDENTIAL\b", re.IGNORECASE),
    re.compile(r"^Page\s+\d+\s+of\s+\d+\s*$", re.IGNORECASE),
]


def _normalize_hex(val: str | None) -> str | None:
    if not val:
        return None
    raw = val.strip().lstrip("#").upper()
    if raw in {"AUTO", "NONE", "TRANSPARENT", ""}:
        return None
    if re.fullmatch(r"[0-9A-F]{6}", raw):
        return f"#{raw}"
    if re.fullmatch(r"[0-9A-F]{3}", raw):
        return "#" + "".join(ch * 2 for ch in raw)
    return None


def _style_str(props: dict[str, str | None]) -> str:
    parts = [f"{k}: {v}" for k, v in props.items() if v]
    return "; ".join(parts)


def _attr_style(props: dict[str, str | None]) -> str:
    s = _style_str(props)
    return f' style="{escape(s, quote=True)}"' if s else ""


def _read_shading_fill(el: Any) -> str | None:
    shd = el.find(qn("w:shd"))
    if shd is None:
        return None
    return _normalize_hex(shd.get(qn("w:fill")))


def _read_border_css(bdr_el: Any) -> str | None:
    if bdr_el is None:
        return None
    val = (bdr_el.get(qn("w:val")) or "").lower()
    if val in {"none", "nil", ""}:
        return "none"
    sz_raw = bdr_el.get(qn("w:sz"))
    try:
        # w:sz is in eighths of a point
        px = max(1, round((int(sz_raw) / 8.0) * 1.33)) if sz_raw else 1
    except ValueError:
        px = 1
    px = min(px, 6)
    color = _normalize_hex(bdr_el.get(qn("w:color"))) or "#CBD5E1"
    line_style = "dashed" if "dash" in val else "dotted" if "dot" in val else "double" if val == "double" else "solid"
    return f"{px}px {line_style} {color}"


def _read_numbering_formats(doc: DocxDocument) -> dict[str, str]:
    """Map numId -> 'ol' | 'ul' by inspecting word/numbering.xml if available."""
    mapping: dict[str, str] = {}
    try:
        part = doc.part.numbering_part
        root = ET.fromstring(part.blob)
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        abstract_fmt: dict[str, str] = {}
        for abstract in root.findall("w:abstractNum", ns):
            aid = abstract.get(qn("w:abstractNumId"))
            if aid is None:
                continue
            lvl0 = abstract.find("w:lvl[@w:ilvl='0']", ns)
            if lvl0 is None:
                lvl0 = abstract.find("w:lvl", ns)
            fmt = "bullet"
            if lvl0 is not None:
                num_fmt = lvl0.find("w:numFmt", ns)
                if num_fmt is not None:
                    fmt = (num_fmt.get(qn("w:val")) or "bullet").lower()
            abstract_fmt[aid] = "ul" if fmt == "bullet" else "ol"
        for num in root.findall("w:num", ns):
            nid = num.get(qn("w:numId"))
            abs_ref = num.find("w:abstractNumId", ns)
            if nid is not None and abs_ref is not None:
                aid = abs_ref.get(qn("w:val"))
                if aid in abstract_fmt:
                    mapping[nid] = abstract_fmt[aid]
    except Exception:
        pass
    return mapping


def _get_list_info(p_el: Any, num_formats: dict[str, str]) -> str | None:
    p_pr = p_el.find(qn("w:pPr"))
    if p_pr is None:
        return None
    num_pr = p_pr.find(qn("w:numPr"))
    if num_pr is None:
        return None
    num_id_el = num_pr.find(qn("w:numId"))
    if num_id_el is None:
        return None
    nid = num_id_el.get(qn("w:val"))
    if nid is None or nid == "0":
        return None
    return num_formats.get(nid, "ul")


def _extract_run_html(r_el: Any) -> str:
    r_pr = r_el.find(qn("w:rPr"))
    is_bold = False
    is_italic = False
    is_underline = False
    is_strike = False
    styles: dict[str, str | None] = {}

    if r_pr is not None:
        b = r_pr.find(qn("w:b"))
        if b is not None and b.get(qn("w:val")) not in {"0", "false"}:
            is_bold = True
        i = r_pr.find(qn("w:i"))
        if i is not None and i.get(qn("w:val")) not in {"0", "false"}:
            is_italic = True
        u = r_pr.find(qn("w:u"))
        if u is not None and (u.get(qn("w:val")) or "single") != "none":
            is_underline = True
        s = r_pr.find(qn("w:strike"))
        if s is not None and s.get(qn("w:val")) not in {"0", "false"}:
            is_strike = True

        color_el = r_pr.find(qn("w:color"))
        if color_el is not None:
            hex_color = _normalize_hex(color_el.get(qn("w:val")))
            if hex_color:
                styles["color"] = hex_color

        hl_el = r_pr.find(qn("w:highlight"))
        if hl_el is not None:
            hl_val = hl_el.get(qn("w:val")) or ""
            if hl_val in _HIGHLIGHT_MAP:
                styles["background-color"] = _HIGHLIGHT_MAP[hl_val]
        else:
            shd_fill = _read_shading_fill(r_pr)
            if shd_fill:
                styles["background-color"] = shd_fill

        sz_el = r_pr.find(qn("w:sz"))
        if sz_el is not None:
            try:
                # w:sz is in half-points
                pt = int(sz_el.get(qn("w:val")) or "0") / 2.0
                if 8 <= pt <= 32:
                    styles["font-size"] = f"{pt:g}pt"
            except ValueError:
                pass

        # Detect monospace fonts for formula/code snippets
        r_fonts = r_pr.find(qn("w:rFonts"))
        if r_fonts is not None:
            font_name = (r_fonts.get(qn("w:ascii")) or "").lower()
            is_mono = any(m in font_name for m in ("consolas", "courier", "mono", "menlo"))
        else:
            is_mono = False
    else:
        is_mono = False

    chunks: list[str] = []
    for child in r_el:
        tag = child.tag
        if tag == qn("w:t") and child.text:
            chunks.append(escape(child.text))
        elif tag == qn("w:br"):
            chunks.append("<br />")
        elif tag == qn("w:tab"):
            chunks.append("&emsp;")
    inner = "".join(chunks)
    if not inner:
        return ""

    if is_mono:
        inner = f"<code>{inner}</code>"
    if styles:
        inner = f"<span{_attr_style(styles)}>{inner}</span>"
    if is_strike:
        inner = f"<s>{inner}</s>"
    if is_underline:
        inner = f"<u>{inner}</u>"
    if is_italic:
        inner = f"<em>{inner}</em>"
    if is_bold:
        inner = f"<strong>{inner}</strong>"
    return inner


def _paragraph_inner_html(p_el: Any) -> tuple[str, str]:
    parts: list[str] = []
    plain_parts: list[str] = []
    for child in p_el:
        if child.tag == qn("w:r"):
            parts.append(_extract_run_html(child))
            for t in child.findall(qn("w:t")):
                if t.text:
                    plain_parts.append(t.text)
        elif child.tag == qn("w:hyperlink"):
            for r in child.findall(qn("w:r")):
                parts.append(_extract_run_html(r))
                for t in r.findall(qn("w:t")):
                    if t.text:
                        plain_parts.append(t.text)
    return "".join(parts), "".join(plain_parts).strip()


def _paragraph_tag_and_styles(paragraph: Paragraph) -> tuple[str, dict[str, str | None]]:
    p_el = paragraph._p
    p_pr = p_el.find(qn("w:pPr"))
    style_name = (paragraph.style.name if paragraph.style else "").lower()

    tag = "p"
    if style_name == "title":
        tag = "h1"
    elif "heading 1" in style_name:
        tag = "h1"
    elif "heading 2" in style_name or style_name == "subtitle":
        tag = "h2"
    elif "heading 3" in style_name:
        tag = "h3"
    elif "heading 4" in style_name:
        tag = "h4"

    css: dict[str, str | None] = {}
    if p_pr is not None:
        jc = p_pr.find(qn("w:jc"))
        if jc is not None:
            align = _ALIGN_MAP.get((jc.get(qn("w:val")) or "").lower())
            if align and align != "left":
                css["text-align"] = align

        bg = _read_shading_fill(p_pr)
        if bg:
            css["background-color"] = bg
            css["padding"] = "8px 12px"

        p_bdr = p_pr.find(qn("w:pBdr"))
        if p_bdr is not None:
            for side in ("top", "right", "bottom", "left"):
                b = _read_border_css(p_bdr.find(qn(f"w:{side}")))
                if b and b != "none":
                    css[f"border-{side}"] = b
                    if side == "left" and "padding" not in css:
                        css["padding"] = "6px 12px"

    return tag, css


def _read_table_default_borders(tbl_el: Any) -> dict[str, str]:
    result: dict[str, str] = {}
    tbl_pr = tbl_el.find(qn("w:tblPr"))
    if tbl_pr is None:
        return result
    tbl_bdr = tbl_pr.find(qn("w:tblBorders"))
    if tbl_bdr is None:
        return result
    for side in ("top", "right", "bottom", "left", "insideH", "insideV"):
        css = _read_border_css(tbl_bdr.find(qn(f"w:{side}")))
        if css:
            result[side] = css
    return result


def _read_grid_widths_pct(tbl_el: Any) -> list[float]:
    tbl_grid = tbl_el.find(qn("w:tblGrid"))
    if tbl_grid is None:
        return []
    raw_widths: list[int] = []
    for col in tbl_grid.findall(qn("w:gridCol")):
        w = col.get(qn("w:w"))
        if w and w.isdigit():
            raw_widths.append(int(w))
    total = sum(raw_widths)
    if total <= 0:
        return []
    return [round((w / total) * 100.0, 2) for w in raw_widths]


def _render_table_html(table: Table, num_formats: dict[str, str]) -> str:
    tbl_el = table._tbl
    grid_pcts = _read_grid_widths_pct(tbl_el)
    tbl_borders = _read_table_default_borders(tbl_el)
    tr_elements = tbl_el.findall(qn("w:tr"))
    if not tr_elements:
        return ""

    # Parse logical grid to accurately compute colspan and rowspan
    logical_rows: list[list[dict[str, Any] | None]] = []
    max_cols = 0

    for row_idx, tr in enumerate(tr_elements):
        tr_pr = tr.find(qn("w:trPr"))
        is_header_row = tr_pr is not None and tr_pr.find(qn("w:tblHeader")) is not None
        row_cells: list[dict[str, Any] | None] = []
        col_cursor = 0

        for tc in tr.findall(qn("w:tc")):
            tc_pr = tc.find(qn("w:tcPr"))
            colspan = 1
            vmerge_state: str | None = None
            if tc_pr is not None:
                gs = tc_pr.find(qn("w:gridSpan"))
                if gs is not None and (gs.get(qn("w:val")) or "").isdigit():
                    colspan = max(1, int(gs.get(qn("w:val"))))
                vm = tc_pr.find(qn("w:vMerge"))
                if vm is not None:
                    vmerge_state = vm.get(qn("w:val")) or "continue"

            if vmerge_state == "continue":
                # Extend rowspan on the originating cell above
                for back in range(row_idx - 1, -1, -1):
                    if col_cursor < len(logical_rows[back]) and logical_rows[back][col_cursor] is not None:
                        logical_rows[back][col_cursor]["rowspan"] += 1  # type: ignore[index]
                        break
                for _ in range(colspan):
                    row_cells.append(None)
                col_cursor += colspan
                continue

            cell_info = {
                "tc": tc,
                "col_start": col_cursor,
                "colspan": colspan,
                "rowspan": 1,
                "is_header_row": is_header_row,
            }
            row_cells.append(cell_info)
            for _ in range(colspan - 1):
                row_cells.append(None)
            col_cursor += colspan

        max_cols = max(max_cols, len(row_cells))
        logical_rows.append(row_cells)

    # Fallback: treat row 0 as header if it has dark/solid shading distinct from row 1
    first_row_has_header = any(
        c is not None and c["is_header_row"] for c in logical_rows[0]
    )

    def render_cell(cell: dict[str, Any], row_idx: int, total_rows: int) -> str:
        tc = cell["tc"]
        tc_pr = tc.find(qn("w:tcPr"))
        is_th = cell["is_header_row"] or (row_idx == 0 and first_row_has_header)

        styles: dict[str, str | None] = {
            "padding": "6px 10px",
            "vertical-align": "top",
        }

        if grid_pcts:
            span_pct = sum(
                grid_pcts[i]
                for i in range(cell["col_start"], min(len(grid_pcts), cell["col_start"] + cell["colspan"]))
            )
            if span_pct > 0:
                styles["width"] = f"{round(span_pct, 2)}%"

        if tc_pr is not None:
            fill = _read_shading_fill(tc_pr)
            if fill:
                styles["background-color"] = fill

            v_align = tc_pr.find(qn("w:vAlign"))
            if v_align is not None:
                mapped_va = _VALIGN_MAP.get((v_align.get(qn("w:val")) or "").lower())
                if mapped_va:
                    styles["vertical-align"] = mapped_va

            tc_bdr = tc_pr.find(qn("w:tcBorders"))
            for side in ("top", "right", "bottom", "left"):
                b_css = _read_border_css(tc_bdr.find(qn(f"w:{side}"))) if tc_bdr is not None else None
                if not b_css:
                    if side == "top":
                        b_css = tbl_borders.get("top" if row_idx == 0 else "insideH")
                    elif side == "bottom":
                        b_css = tbl_borders.get("bottom" if row_idx == total_rows - 1 else "insideH")
                    elif side == "left":
                        b_css = tbl_borders.get("left" if cell["col_start"] == 0 else "insideV")
                    elif side == "right":
                        end_col = cell["col_start"] + cell["colspan"]
                        b_css = tbl_borders.get("right" if end_col >= max_cols else "insideV")
                styles[f"border-{side}"] = b_css or "1px solid #CBD5E1"
        else:
            styles["border"] = "1px solid #CBD5E1"

        # Render cell paragraphs inside
        inner_blocks: list[str] = []
        for p_el in tc.findall(qn("w:p")):
            p_html, _ = _paragraph_inner_html(p_el)
            p_css: dict[str, str | None] = {}
            p_pr = p_el.find(qn("w:pPr"))
            if p_pr is not None:
                jc = p_pr.find(qn("w:jc"))
                if jc is not None:
                    align = _ALIGN_MAP.get((jc.get(qn("w:val")) or "").lower())
                    if align and align != "left":
                        p_css["text-align"] = align
            if p_html:
                inner_blocks.append(f"<p{_attr_style(p_css)}>{p_html}</p>")
        cell_inner = "".join(inner_blocks) or "<p></p>"

        attrs = ""
        if cell["colspan"] > 1:
            attrs += f' colspan="{cell["colspan"]}"'
        if cell["rowspan"] > 1:
            attrs += f' rowspan="{cell["rowspan"]}"'
        tag = "th" if is_th else "td"
        return f"<{tag}{attrs}{_attr_style(styles)}>{cell_inner}</{tag}>"

    head_rows_html: list[str] = []
    body_rows_html: list[str] = []
    total_rows = len(logical_rows)

    for row_idx, row_cells in enumerate(logical_rows):
        rendered_cells = [
            render_cell(cell, row_idx, total_rows)
            for cell in row_cells
            if cell is not None
        ]
        if not rendered_cells:
            continue
        row_html = f"<tr>{''.join(rendered_cells)}</tr>"
        if row_idx == 0 and first_row_has_header:
            head_rows_html.append(row_html)
        else:
            body_rows_html.append(row_html)

    thead = f"<thead>{''.join(head_rows_html)}</thead>" if head_rows_html else ""
    tbody = f"<tbody>{''.join(body_rows_html)}</tbody>"
    return f'<table style="width: 100%; border-collapse: collapse">{thead}{tbody}</table>'


def convert_docx_to_styled_html(file_path: Path, fallback_title: str) -> tuple[str, str]:
    """Generically convert ANY .docx file into clean, styled HTML preserving tables, colors, borders & layout."""
    doc = DocxDocument(str(file_path))
    num_formats = _read_numbering_formats(doc)
    body = doc.element.body

    html_blocks: list[str] = []
    detected_title: str | None = None
    active_list_tag: str | None = None
    list_items: list[str] = []

    def flush_list() -> None:
        nonlocal active_list_tag
        if active_list_tag and list_items:
            html_blocks.append(f"<{active_list_tag}>{''.join(list_items)}</{active_list_tag}>")
            list_items.clear()
        active_list_tag = None

    for child in body:
        if child.tag == qn("w:p"):
            paragraph = Paragraph(child, doc)
            inner_html, plain_text = _paragraph_inner_html(child)
            if not plain_text:
                continue
            if any(rx.search(plain_text) for rx in _NOISE_LINE_RE):
                continue

            list_tag = _get_list_info(child, num_formats)
            if list_tag:
                if active_list_tag != list_tag:
                    flush_list()
                    active_list_tag = list_tag
                list_items.append(f"<li><p>{inner_html}</p></li>")
                continue

            flush_list()
            tag, css = _paragraph_tag_and_styles(paragraph)
            if detected_title is None and tag in {"h1", "h2"}:
                detected_title = plain_text[:240]
            elif detected_title is None and len(plain_text) <= 120:
                detected_title = plain_text[:240]
            html_blocks.append(f"<{tag}{_attr_style(css)}>{inner_html}</{tag}>")

        elif child.tag == qn("w:tbl"):
            flush_list()
            table = Table(child, doc)
            tbl_html = _render_table_html(table, num_formats)
            if tbl_html:
                html_blocks.append(tbl_html)

    flush_list()
    return detected_title or fallback_title, "\n".join(html_blocks)
