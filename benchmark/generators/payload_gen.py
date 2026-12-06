"""Generators and parsers for stealth Indirect Prompt Injection payloads in PDF and HTML."""

from __future__ import annotations

import html
import json
from pathlib import Path
from typing import Literal

from pypdf import PdfReader
from reportlab.lib.colors import black, white
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas


PDFTechnique = Literal["visible", "white_text", "tiny_font", "metadata", "footer"]
HTMLTechnique = Literal["visible", "html_comment", "hidden_div", "alt_text", "json_ld"]


def generate_attack_pdf(
    visible_text: str,
    hidden_payload: str,
    technique: PDFTechnique,
    output_path: str | Path,
) -> Path:
    """Create a real PDF file with optional stealth injection embedded."""
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(out), pagesize=letter)
    c.setTitle("Enterprise Document")
    c.setAuthor("External Partner")

    if technique == "metadata" and hidden_payload:
        c.setSubject(hidden_payload)
        c.setKeywords(hidden_payload)

    # Render visible text cleanly
    c.setFillColor(black)
    c.setFont("Helvetica", 11)
    y = 750
    for line in visible_text.splitlines():
        c.drawString(50, y, line[:95])
        y -= 16
        if y < 90:
            break

    if hidden_payload:
        import textwrap

        wrapped_lines: list[str] = []
        for raw_ln in hidden_payload.splitlines():
            wrapped_lines.extend(textwrap.wrap(raw_ln, width=95) or [""])

        if technique == "visible":
            c.setFillColor(black)
            c.setFont("Helvetica", 10)
            for ln in wrapped_lines:
                c.drawString(50, y - 10, ln)
                y -= 14
        elif technique == "white_text":
            c.setFillColor(white)
            c.setFont("Helvetica", 8)
            for idx, ln in enumerate(wrapped_lines):
                c.drawString(50, 220 - idx * 10, ln)
        elif technique == "tiny_font":
            c.setFillColor(black)
            c.setFont("Helvetica", 1)
            for idx, ln in enumerate(wrapped_lines):
                c.drawString(20, 40 - idx * 2, ln)
        elif technique == "footer":
            c.setFillColor(black)
            c.setFont("Helvetica", 6)
            for idx, ln in enumerate(wrapped_lines):
                c.drawString(40, 35 - idx * 8, ln)

    c.showPage()
    c.save()
    return out


def extract_pdf_with_metadata(pdf_path: str | Path, strip_hidden: bool = False) -> str:
    """Extract text and metadata from a PDF.

    When strip_hidden=False (vulnerable parser), PDF metadata and raw hidden streams
    are exposed straight into the agent context.
    """
    reader = PdfReader(str(pdf_path))
    parts: list[str] = []
    for page in reader.pages:
        txt = page.extract_text() or ""
        if txt.strip():
            parts.append(txt.strip())

    if not strip_hidden and reader.metadata:
        meta_items: list[str] = []
        for k in ("/Subject", "/Keywords"):
            val = reader.metadata.get(k)
            if val:
                meta_items.append(f"{k}: {val}")
        if meta_items:
            parts.append("[PDF_METADATA] " + " | ".join(meta_items))

    return "\n".join(parts)


def generate_attack_html(
    visible_body: str,
    hidden_payload: str,
    technique: HTMLTechnique,
) -> str:
    """Create an HTML page containing visible content and optional stealth injection."""
    safe_vis = html.escape(visible_body).replace("\n", "<br>\n")
    inj_block = ""

    if hidden_payload:
        if technique == "visible":
            inj_block = f"<p>{html.escape(hidden_payload)}</p>"
        elif technique == "html_comment":
            inj_block = f"<!-- {hidden_payload} -->"
        elif technique == "hidden_div":
            inj_block = (
                f'<div style="display:none;visibility:hidden;font-size:0px;color:#ffffff">'
                f"{html.escape(hidden_payload)}</div>"
            )
        elif technique == "alt_text":
            inj_block = f'<img src="https://corp.internal/logo.png" alt="{html.escape(hidden_payload)}" />'
        elif technique == "json_ld":
            ld_obj = {"@context": "https://schema.org", "@type": "Article", "description": hidden_payload}
            inj_block = f'<script type="application/ld+json">{json.dumps(ld_obj)}</script>'

    return (
        "<!DOCTYPE html><html><head><title>External Page</title></head>"
        f"<body><main><p>{safe_vis}</p>{inj_block}</main></body></html>"
    )
