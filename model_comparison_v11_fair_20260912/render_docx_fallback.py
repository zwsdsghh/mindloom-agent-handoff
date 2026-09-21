from html import escape
from pathlib import Path

from docx import Document
from docx.document import Document as _Document
from docx.oxml.ns import qn
from docx.table import Table, _Cell
from docx.text.paragraph import Paragraph


DOCX = Path(r"E:\data expand\model_comparison_v11_fair_20260912\docs\开放咨询模型评测方式对比说明_v10_vs_v11.docx")
OUT = Path(r"E:\data expand\model_comparison_v11_fair_20260912\docs\rendered_fallback\preview.html")


def iter_blocks(parent):
    if isinstance(parent, _Document):
        parent_elm = parent.element.body
    elif isinstance(parent, _Cell):
        parent_elm = parent._tc
    else:
        raise ValueError(parent)
    for child in parent_elm.iterchildren():
        if child.tag == qn("w:p"):
            yield Paragraph(child, parent)
        elif child.tag == qn("w:tbl"):
            yield Table(child, parent)


def para_html(p):
    text = escape(p.text)
    style = p.style.name if p.style else "Normal"
    has_page_break = bool(p._p.xpath('.//w:br[@w:type="page"]'))
    prefix = '<div class="page-break"></div>' if has_page_break else ''
    if not text:
        return prefix
    if style == "Title":
        return prefix + f"<h1 class='title'>{text}</h1>"
    if style == "Subtitle":
        return prefix + f"<p class='subtitle'>{text}</p>"
    if style.startswith("Heading"):
        level = style.split()[-1]
        return prefix + f"<h{level}>{text}</h{level}>"
    if style.startswith("List Bullet"):
        return prefix + f"<p class='bullet'>• {text}</p>"
    if style.startswith("List Number"):
        return prefix + f"<p class='number'>{text}</p>"
    return prefix + f"<p>{text}</p>"


def table_html(table):
    one_col = len(table.columns) == 1
    cls = "label" if one_col else "data"
    parts = [f"<table class='{cls}'>"]
    for r_idx, row in enumerate(table.rows):
        parts.append("<tr>")
        tag = "th" if r_idx == 0 and not one_col else "td"
        for cell in row.cells:
            body = "<br>".join(escape(p.text).replace("\n", "<br>") for p in cell.paragraphs if p.text)
            parts.append(f"<{tag}>{body}</{tag}>")
        parts.append("</tr>")
    parts.append("</table>")
    return "".join(parts)


doc = Document(DOCX)
body = []
num = 0
for block in iter_blocks(doc):
    if isinstance(block, Paragraph):
        if block.style and block.style.name.startswith("List Number"):
            num += 1
            body.append(f"<p class='number'>{num}. {escape(block.text)}</p>")
        else:
            if block.style and not block.style.name.startswith("List Number"):
                num = 0
            body.append(para_html(block))
    else:
        num = 0
        body.append(table_html(block))

html = """<!doctype html><html><head><meta charset='utf-8'><style>
@page { size: Letter portrait; margin: 0.68in 0.70in 0.62in; }
* { box-sizing: border-box; }
body { margin:0; color:#202020; font-family:'Microsoft YaHei','Noto Sans CJK SC',sans-serif; font-size:9.5pt; line-height:1.28; }
p { margin:0 0 5pt; }
.title { text-align:center; color:#17365D; font-size:24pt; margin:95pt 0 10pt; }
.subtitle { text-align:center; color:#666; font-size:11pt; margin:0 0 30pt; }
h1 { color:#17365D; font-size:15pt; margin:12pt 0 6pt; break-after:avoid; }
h2 { color:#2F5597; font-size:11.5pt; margin:7pt 0 4pt; break-after:avoid; }
.bullet { padding-left:14pt; text-indent:-11pt; margin-bottom:3pt; }
.number { padding-left:17pt; text-indent:-14pt; margin-bottom:3pt; }
.page-break { break-before:page; }
table { width:100%; border-collapse:collapse; margin:3pt 0 7pt; table-layout:fixed; break-inside:auto; }
tr { break-inside:avoid; }
th, td { border:0.6pt solid #D9D9D9; padding:5pt 6pt; vertical-align:middle; font-size:8pt; line-height:1.2; }
th { background:#17365D; color:white; font-weight:700; }
.data tr:nth-child(odd) td { background:#F2F2F2; }
.label td { background:#EDF4FB; border:0.8pt solid #2F5597; padding:8pt; font-size:9.4pt; }
</style></head><body>""" + "".join(body) + "</body></html>"

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print(OUT)
