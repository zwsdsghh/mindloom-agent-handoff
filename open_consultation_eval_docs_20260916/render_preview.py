from html import escape
from pathlib import Path

from docx import Document
from docx.document import Document as _Document
from docx.oxml.ns import qn
from docx.table import Table, _Cell
from docx.text.paragraph import Paragraph


DOCX = Path(r"E:\data expand\open_consultation_eval_docs_20260916\开放咨询模型评测步骤及资产路径_20260916.docx")
OUT = Path(r"E:\data expand\open_consultation_eval_docs_20260916\preview\preview.html")


def iter_blocks(parent):
    elm = parent.element.body if isinstance(parent, _Document) else parent._tc
    for child in elm.iterchildren():
        if child.tag == qn("w:p"):
            yield Paragraph(child, parent)
        elif child.tag == qn("w:tbl"):
            yield Table(child, parent)


def para_html(p, number):
    text = escape(p.text)
    if not text:
        return "", number
    style = p.style.name if p.style else "Normal"
    shaded = bool(p._p.xpath("./w:pPr/w:shd"))
    if style == "Title":
        return f"<h1 class='title'>{text}</h1>", 0
    if style.startswith("Heading"):
        level = int(style.split()[-1])
        return f"<h{level + 1}>{text}</h{level + 1}>", 0
    if style.startswith("List Bullet"):
        return f"<p class='bullet'>• {text}</p>", 0
    if style.startswith("List Number"):
        number += 1
        return f"<p class='number'>{number}. {text}</p>", number
    cls = "code" if shaded else ""
    return f"<p class='{cls}'>{text.replace(chr(10), '<br>')}</p>", 0


def table_html(table):
    parts = ["<table><thead><tr>"]
    for cell in table.rows[0].cells:
        parts.append(f"<th>{escape(cell.text).replace(chr(10), '<br>')}</th>")
    parts.append("</tr></thead><tbody>")
    for row in table.rows[1:]:
        parts.append("<tr>")
        for cell in row.cells:
            parts.append(f"<td>{escape(cell.text).replace(chr(10), '<br>')}</td>")
        parts.append("</tr>")
    parts.append("</tbody></table>")
    return "".join(parts)


doc = Document(DOCX)
body = []
number = 0
for block in iter_blocks(doc):
    if isinstance(block, Paragraph):
        html, number = para_html(block, number)
        body.append(html)
    else:
        number = 0
        body.append(table_html(block))

html = """<!doctype html><html><head><meta charset='utf-8'><style>
@page { size: A4 portrait; margin: 17mm 17mm 16mm; }
* { box-sizing: border-box; }
body { margin:0; color:#1F2937; font-family:'Microsoft YaHei','Noto Sans CJK SC',sans-serif; font-size:9.4pt; line-height:1.28; }
p { margin:0 0 5pt; }
.title { color:#000; font-size:24pt; line-height:1.15; margin:0 0 8pt; }
h2 { color:#000; font-size:16pt; margin:12pt 0 6pt; break-after:avoid; }
h3 { color:#000; font-size:12.5pt; margin:8pt 0 5pt; break-after:avoid; }
.bullet { padding-left:14pt; text-indent:-11pt; margin-bottom:3pt; }
.number { padding-left:18pt; text-indent:-16pt; margin-bottom:4pt; }
.code { white-space:pre-wrap; background:#F4F6F8; padding:5pt 7pt; margin:3pt 0 6pt; font-family:Consolas,monospace; font-size:8.2pt; line-height:1.16; }
table { width:100%; border-collapse:collapse; margin:4pt 0 8pt; table-layout:fixed; break-inside:auto; }
thead { display:table-header-group; }
tr { break-inside:avoid; }
th, td { border:0.6pt solid #D9D9D9; padding:5pt 6pt; vertical-align:middle; font-size:8.2pt; line-height:1.17; overflow-wrap:anywhere; }
th { background:#1F4E78; color:white; text-align:center; font-weight:700; }
tbody tr:nth-child(even) td { background:#F5F8FB; }
footer { position:fixed; bottom:-10mm; left:0; right:0; text-align:center; color:#7A869A; font-size:8pt; }
</style></head><body>""" + "".join(body) + "<footer>开放咨询模型评测执行手册 2026 09 16</footer></body></html>"

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print(OUT)
