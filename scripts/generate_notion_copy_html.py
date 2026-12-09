#!/usr/bin/env python3
"""Convert the GAGIGO UX Markdown into copy/paste-friendly HTML for Notion."""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path


STYLE = """
:root { color-scheme: light; }
body {
  margin: 0;
  background: #ffffff;
  color: #273444;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans KR", sans-serif;
  font-size: 16px;
  line-height: 1.68;
}
article { max-width: 860px; margin: 0 auto; padding: 56px 48px 88px; }
h1 { color: #12263a; font-size: 2.2rem; line-height: 1.2; margin: 0 0 28px; }
h2 { color: #12263a; font-size: 1.55rem; margin: 48px 0 18px; border-bottom: 1px solid #d9e2ec; padding-bottom: 10px; }
h3 { color: #0f766e; font-size: 1.2rem; margin: 32px 0 12px; }
h4 { color: #12263a; font-size: 1.05rem; margin: 24px 0 8px; }
p { margin: 0 0 12px; }
ul, ol { margin: 8px 0 18px; padding-left: 1.6rem; }
li { margin: 5px 0; }
blockquote, .privacy-callout {
  margin: 20px 0;
  padding: 18px 20px;
  border-left: 5px solid #0f766e;
  border-radius: 8px;
  background: #ecfdf5;
  color: #12263a;
}
code { padding: 2px 5px; border-radius: 4px; background: #f1f5f9; color: #0f766e; }
hr { border: 0; border-top: 1px solid #e2e8f0; margin: 40px 0; }
.meta { color: #64748b; font-size: 0.94rem; margin-bottom: 7px; }
@media (max-width: 680px) { article { padding: 32px 22px 64px; } }
"""


def inline(text: str) -> str:
    escaped = html.escape(text, quote=False)
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"`(.+?)`", r"<code>\1</code>", escaped)
    return escaped


def convert(markdown: str) -> str:
    out: list[str] = []
    list_type: str | None = None

    def close_list():
        nonlocal list_type
        if list_type:
            out.append(f"</{list_type}>")
            list_type = None

    for raw in markdown.splitlines():
        line = raw.strip()
        if not line:
            close_list()
            continue
        if line == "---":
            close_list()
            out.append("<hr>")
            continue
        heading = re.match(r"^(#{1,4})\s+(.+)$", line)
        if heading:
            close_list()
            level = len(heading.group(1))
            out.append(f"<h{level}>{inline(heading.group(2))}</h{level}>")
            continue
        if line.startswith("> "):
            close_list()
            out.append(f"<blockquote>{inline(line[2:])}</blockquote>")
            continue
        bullet = re.match(r"^-\s+(.+)$", line)
        if bullet:
            if list_type != "ul":
                close_list()
                out.append("<ul>")
                list_type = "ul"
            out.append(f"<li>{inline(bullet.group(1))}</li>")
            continue
        numbered = re.match(r"^\d+\.\s+(.+)$", line)
        if numbered:
            if list_type != "ol":
                close_list()
                out.append("<ol>")
                list_type = "ol"
            out.append(f"<li>{inline(numbered.group(1))}</li>")
            continue

        close_list()
        css_class = ""
        if line.startswith("**문서 ") or line.startswith("**프로젝트"):
            css_class = ' class="meta"'
        if line.startswith("개인정보 보호를 위해"):
            out.append(f'<div class="privacy-callout">{inline(line)}</div>')
        else:
            out.append(f"<p{css_class}>{inline(line)}</p>")

    close_list()
    return "\n".join(out)


def main() -> int:
    if len(sys.argv) != 3:
        print(f"Usage: {sys.argv[0]} input.md output.html", file=sys.stderr)
        return 2
    source = Path(sys.argv[1])
    target = Path(sys.argv[2])
    body = convert(source.read_text(encoding="utf-8"))
    document = f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>가지고 서비스 UX 기획 정리본 v0.5</title>
<style>{STYLE}</style>
</head>
<body>
<article id="notion-content">
{body}
</article>
</body>
</html>
"""
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(document, encoding="utf-8")
    print(target)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
