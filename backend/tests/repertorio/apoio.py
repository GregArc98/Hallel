import io
import zipfile
from xml.sax.saxutils import escape

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def docx_de(
    paragrafos: list[list[str | tuple]], com_borda: bool = False, com_tabs: bool = False
) -> bytes:
    """Monta um .docx mínimo: str vira w:t; ("tab",) e ("br",) viram w:tab e w:br."""
    corpo = []
    for runs in paragrafos:
        xml = ""
        if com_borda or com_tabs:
            xml += "<w:pPr>"
            if com_tabs:
                xml += '<w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs>'
            if com_borda:
                xml += '<w:pBdr><w:top w:val="single" w:sz="4"/></w:pBdr>'
            xml += "</w:pPr>"
        for item in runs:
            if isinstance(item, str):
                xml += f'<w:r><w:t xml:space="preserve">{escape(item)}</w:t></w:r>'
            elif item[0] == "tab":
                xml += "<w:r><w:tab/></w:r>"
            elif item[0] == "br":
                tipo = f' w:type="{item[1]}"' if len(item) > 1 else ""
                xml += f"<w:r><w:br{tipo}/></w:r>"
            elif item[0] == "caixa":  # parágrafo aninhado numa caixa de texto
                xml += (
                    "<w:r><w:pict><w:txbxContent><w:p><w:r>"
                    f"<w:t>{escape(item[1])}</w:t></w:r></w:p></w:txbxContent></w:pict></w:r>"
                )
        corpo.append(f"<w:p>{xml}</w:p>")
    documento = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{W}"><w:body>{"".join(corpo)}</w:body></w:document>'
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", documento)
    return buf.getvalue()
