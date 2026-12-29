import re

import nh3

ALLOWED_TAGS = {
    "p",
    "h1",
    "h2",
    "h3",
    "h4",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
    "br",
    "hr",
    "span",
    "div",
}

ALLOWED_ATTRIBUTES = {
    "p": {"style", "class"},
    "h1": {"style", "class"},
    "h2": {"style", "class"},
    "h3": {"style", "class"},
    "h4": {"style", "class"},
    "span": {"style", "class"},
    "blockquote": {"style", "class"},
    "div": {"style", "class"},
    "pre": {"style", "class"},
    "code": {"style", "class"},
    "ul": {"style", "class"},
    "ol": {"style", "class"},
    "li": {"style", "class"},
    "table": {"style", "class"},
    "thead": {"style", "class"},
    "tbody": {"style", "class"},
    "tr": {"style", "class"},
    "th": {"colspan", "rowspan", "style", "class"},
    "td": {"colspan", "rowspan", "style", "class"},
}

ALLOWED_CSS_PROPERTIES = {
    "color",
    "background-color",
    "text-align",
    "vertical-align",
    "font-size",
    "font-weight",
    "font-style",
    "text-decoration",
    "border",
    "border-top",
    "border-right",
    "border-bottom",
    "border-left",
    "border-collapse",
    "width",
    "padding",
    "padding-left",
    "margin-top",
    "margin-bottom",
    "list-style-type",
}

_UNSAFE_CSS_RE = re.compile(r"(url\s*\(|expression\s*\(|javascript:|@import|behavior\s*:)", re.IGNORECASE)
_STYLE_ATTR_RE = re.compile(r'\sstyle="([^"]*)"', re.IGNORECASE)

_NOISE_BLOCK_PATTERNS = [
    re.compile(r"<p[^>]*>\s*CONFIDENTIAL\b.*?</p>", re.IGNORECASE | re.DOTALL),
    re.compile(r"<p[^>]*>\s*©\s*\d{4}.*?</p>", re.IGNORECASE | re.DOTALL),
    re.compile(r"<p[^>]*>\s*Page\s+\d+\s+of\s+\d+\s*</p>", re.IGNORECASE | re.DOTALL),
]


def _filter_style_declaration(raw_style: str) -> str:
    if not raw_style:
        return ""
    safe_parts: list[str] = []
    for declaration in raw_style.split(";"):
        if ":" not in declaration:
            continue
        prop, val = declaration.split(":", 1)
        prop_clean = prop.strip().lower()
        val_clean = val.strip()
        if prop_clean not in ALLOWED_CSS_PROPERTIES:
            continue
        if not val_clean or _UNSAFE_CSS_RE.search(val_clean):
            continue
        safe_parts.append(f"{prop_clean}: {val_clean}")
    return "; ".join(safe_parts)


def _strip_unsafe_inline_styles(html: str) -> str:
    def replace(match: re.Match[str]) -> str:
        filtered = _filter_style_declaration(match.group(1))
        return f' style="{filtered}"' if filtered else ""

    return _STYLE_ATTR_RE.sub(replace, html)


def sanitize_lesson_html(raw_html: str) -> str:
    """Clean and sanitize lesson HTML strictly while preserving safe Word visual styles."""
    if not raw_html:
        return ""
    cleaned = nh3.clean(
        raw_html,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRIBUTES,
        strip_comments=True,
    )
    cleaned = _strip_unsafe_inline_styles(cleaned)
    for pattern in _NOISE_BLOCK_PATTERNS:
        cleaned = pattern.sub("", cleaned)
    return cleaned.strip()
