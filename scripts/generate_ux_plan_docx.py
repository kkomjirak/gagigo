#!/usr/bin/env python3
"""Generate the GAGIGO UX planning DOCX from Markdown."""
from __future__ import annotations

import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

TOKENS = {
    "font": "Noto Sans CJK KR",
    "ink": "12263A",
    "text": "334155",
    "muted": "64748B",
    "accent": "0F766E",
    "accent_soft": "ECFDF5",
    "surface": "F8FAFC",
    "line": "CBD5E1",
    "white": "FFFFFF",
}


def rgb(hex_value: str) -> RGBColor:
    return RGBColor.from_string(hex_value)


def set_cell_or_run_font(run, font_name: str = TOKENS["font"]):
    run.font.name = font_name
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), font_name)


def set_cell_shading(cell, fill: str):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_paragraph_shading(paragraph, fill: str):
    p_pr = paragraph._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    p_pr.append(shd)


def set_paragraph_border(paragraph, color: str, size: str = "18"):
    p_pr = paragraph._p.get_or_add_pPr()
    borders = p_pr.find(qn("w:pBdr"))
    if borders is None:
        borders = OxmlElement("w:pBdr")
        p_pr.append(borders)
    left = OxmlElement("w:left")
    left.set(qn("w:val"), "single")
    left.set(qn("w:sz"), size)
    left.set(qn("w:space"), "8")
    left.set(qn("w:color"), color)
    borders.append(left)


def add_field(paragraph, instruction: str, fallback: str = "1"):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = fallback
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    for node in (begin, instr, separate, text, end):
        run._r.append(node)
    set_cell_or_run_font(run)


def apply_inline(paragraph, text: str, *, color: str | None = None, size: float | None = None):
    pattern = re.compile(r"(\*\*.+?\*\*|`.+?`)")
    pos = 0
    for match in pattern.finditer(text):
        if match.start() > pos:
            run = paragraph.add_run(text[pos:match.start()])
            set_cell_or_run_font(run)
            if color:
                run.font.color.rgb = rgb(color)
            if size:
                run.font.size = Pt(size)
        token = match.group(0)
        value = token[2:-2] if token.startswith("**") else token[1:-1]
        run = paragraph.add_run(value)
        set_cell_or_run_font(run)
        if token.startswith("**"):
            run.bold = True
            run.font.color.rgb = rgb(TOKENS["ink"])
        else:
            run.font.name = "Noto Sans Mono CJK KR"
            run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "Noto Sans Mono CJK KR")
            run.font.color.rgb = rgb(TOKENS["accent"])
        if size:
            run.font.size = Pt(size)
        pos = match.end()
    if pos < len(text):
        run = paragraph.add_run(text[pos:])
        set_cell_or_run_font(run)
        if color:
            run.font.color.rgb = rgb(color)
        if size:
            run.font.size = Pt(size)


def style_document(doc: Document):
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.1)
    section.bottom_margin = Cm(2)
    section.left_margin = Cm(2.2)
    section.right_margin = Cm(2.2)

    normal = doc.styles["Normal"]
    normal.font.name = TOKENS["font"]
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), TOKENS["font"])
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = rgb(TOKENS["text"])
    normal.paragraph_format.space_after = Pt(5)
    normal.paragraph_format.line_spacing = 1.22

    styles = {
        "Title": (28, TOKENS["ink"], True, 0, 10),
        "Subtitle": (12, TOKENS["muted"], False, 0, 12),
        "Heading 1": (18, TOKENS["ink"], True, 18, 8),
        "Heading 2": (13.5, TOKENS["accent"], True, 13, 5),
        "Heading 3": (11.5, TOKENS["ink"], True, 9, 3),
    }
    for name, (size, color, bold, before, after) in styles.items():
        style = doc.styles[name]
        style.font.name = TOKENS["font"]
        style._element.rPr.rFonts.set(qn("w:eastAsia"), TOKENS["font"])
        style.font.size = Pt(size)
        style.font.color.rgb = rgb(color)
        style.font.bold = bold
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.keep_with_next = True

    for name in ("List Bullet", "List Number"):
        style = doc.styles[name]
        style.font.name = TOKENS["font"]
        style._element.rPr.rFonts.set(qn("w:eastAsia"), TOKENS["font"])
        style.font.size = Pt(10.3)
        style.font.color.rgb = rgb(TOKENS["text"])
        style.paragraph_format.left_indent = Cm(0.55)
        style.paragraph_format.first_line_indent = Cm(-0.3)
        style.paragraph_format.space_after = Pt(3)


def add_header_footer(section):
    header = section.header
    hp = header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = hp.add_run("GAGIGO  ·  PRODUCT UX")
    set_cell_or_run_font(run)
    run.font.size = Pt(8)
    run.font.bold = True
    run.font.color.rgb = rgb(TOKENS["accent"])

    footer = section.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = fp.add_run("가지고 서비스 UX 기획  ·  ")
    set_cell_or_run_font(run)
    run.font.size = Pt(8)
    run.font.color.rgb = rgb(TOKENS["muted"])
    add_field(fp, " PAGE ")
    run = fp.add_run(" / ")
    set_cell_or_run_font(run)
    run.font.size = Pt(8)
    run.font.color.rgb = rgb(TOKENS["muted"])
    add_field(fp, " NUMPAGES ")


def add_cover(doc: Document):
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(70)

    kicker = doc.add_paragraph()
    kicker.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = kicker.add_run("PRODUCT UX · PLANNING DOCUMENT")
    set_cell_or_run_font(r)
    r.bold = True
    r.font.size = Pt(10)
    r.font.color.rgb = rgb(TOKENS["accent"])
    kicker.paragraph_format.space_after = Pt(18)

    title = doc.add_paragraph(style="Title")
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = title.add_run("가지고")
    set_cell_or_run_font(r)
    title.paragraph_format.space_after = Pt(4)

    sub = doc.add_paragraph(style="Subtitle")
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = sub.add_run("서비스 UX 기획 정리본")
    set_cell_or_run_font(r)

    statement = doc.add_paragraph()
    statement.alignment = WD_ALIGN_PARAGRAPH.CENTER
    statement.paragraph_format.left_indent = Cm(1.8)
    statement.paragraph_format.right_indent = Cm(1.8)
    statement.paragraph_format.space_before = Pt(26)
    statement.paragraph_format.space_after = Pt(30)
    set_paragraph_shading(statement, TOKENS["accent_soft"])
    set_paragraph_border(statement, TOKENS["accent"], "20")
    r = statement.add_run("누구나 물품을 보낼 수 있고,\n누구나 자신의 이동을 활용해 캐리어가 될 수 있다.")
    set_cell_or_run_font(r)
    r.bold = True
    r.font.size = Pt(13)
    r.font.color.rgb = rgb(TOKENS["ink"])

    meta = doc.add_table(rows=3, cols=2)
    meta.autofit = True
    meta.style = "Table Grid"
    rows = [("문서 버전", "v0.3"), ("문서 상태", "제품 방향 합의용 초안"), ("프로젝트", "GAGIGO / 가지고")]
    for idx, (label, value) in enumerate(rows):
        left, right = meta.rows[idx].cells
        left.text = label
        right.text = value
        set_cell_shading(left, TOKENS["surface"])
        for run in left.paragraphs[0].runs:
            set_cell_or_run_font(run)
            run.bold = True
            run.font.color.rgb = rgb(TOKENS["ink"])
            run.font.size = Pt(9)
        for run in right.paragraphs[0].runs:
            set_cell_or_run_font(run)
            run.font.color.rgb = rgb(TOKENS["text"])
            run.font.size = Pt(9)
        for cell in (left, right):
            cell.vertical_alignment = 1

    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def add_heading(doc: Document, text: str, level: int):
    style = {2: "Heading 1", 3: "Heading 2", 4: "Heading 3"}.get(level, "Heading 3")
    p = doc.add_paragraph(style=style)
    apply_inline(p, text)
    if level == 2:
        p_pr = p._p.get_or_add_pPr()
        borders = OxmlElement("w:pBdr")
        bottom = OxmlElement("w:bottom")
        bottom.set(qn("w:val"), "single")
        bottom.set(qn("w:sz"), "8")
        bottom.set(qn("w:space"), "5")
        bottom.set(qn("w:color"), TOKENS["line"])
        borders.append(bottom)
        p_pr.append(borders)


def add_callout(doc: Document, text: str):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.35)
    p.paragraph_format.right_indent = Cm(0.2)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(10)
    set_paragraph_shading(p, TOKENS["accent_soft"])
    set_paragraph_border(p, TOKENS["accent"], "18")
    apply_inline(p, text, color=TOKENS["ink"], size=11)
    for run in p.runs:
        run.bold = True


def add_markdown(doc: Document, markdown: str):
    lines = markdown.splitlines()
    started = False
    for raw in lines:
        line = raw.rstrip()
        if not started:
            if line.startswith("## 1."):
                started = True
            else:
                continue
        if not line:
            continue
        if line.strip() == "---":
            continue
        heading = re.match(r"^(#{2,4})\s+(.+)$", line)
        if heading:
            heading_text = heading.group(2)
            heading_level = len(heading.group(1))
            if heading_level == 2 and heading_text.startswith("8. 개인정보 보호"):
                doc.add_page_break()
            add_heading(doc, heading_text, heading_level)
            continue
        if line.startswith("> "):
            add_callout(doc, line[2:])
            continue
        if re.match(r"^-\s+", line):
            p = doc.add_paragraph(style="List Bullet")
            apply_inline(p, re.sub(r"^-\s+", "", line))
            continue
        numbered = re.match(r"^(\d+)\.\s+(.+)$", line)
        if numbered:
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(0.65)
            p.paragraph_format.first_line_indent = Cm(-0.45)
            p.paragraph_format.space_after = Pt(3)
            r = p.add_run(f"{numbered.group(1)}. ")
            set_cell_or_run_font(r)
            r.bold = True
            r.font.color.rgb = rgb(TOKENS["accent"])
            apply_inline(p, numbered.group(2))
            continue
        p = doc.add_paragraph()
        apply_inline(p, line)


def generate(markdown_path: Path, output_path: Path):
    markdown = markdown_path.read_text(encoding="utf-8")
    doc = Document()
    style_document(doc)
    add_header_footer(doc.sections[0])
    add_cover(doc)
    add_markdown(doc, markdown)

    props = doc.core_properties
    props.title = "가지고 서비스 UX 기획 정리본"
    props.subject = "GAGIGO 제품 UX 및 거래 흐름 기획"
    props.author = "GAGIGO Product Team"
    props.keywords = "GAGIGO, 가지고, UX, 배송 매칭, 개인정보 보호"

    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(output_path)
    print(output_path)


def main() -> int:
    if len(sys.argv) != 3:
        print(f"Usage: {sys.argv[0]} input.md output.docx", file=sys.stderr)
        return 2
    generate(Path(sys.argv[1]), Path(sys.argv[2]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
