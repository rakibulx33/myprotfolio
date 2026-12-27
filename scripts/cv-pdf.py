"""Make public/cv/Rakibul-Hasan-CV.pdf from public/cv/index.html, so the page and the PDF always match.

Run it after editing the CV page:  pip install weasyprint && python3 scripts/cv-pdf.py
"""
from pathlib import Path

from weasyprint import HTML

cv = Path(__file__).resolve().parent.parent / "public" / "cv"
# Links resolve against the live address; the font is read from this folder.
html = (cv / "index.html").read_text(encoding="utf-8").replace('url("anek-latin.woff2")', f'url("{(cv / "anek-latin.woff2").as_uri()}")')
doc = HTML(string=html, base_url="https://rakibulx33.me/cv/").render()
if len(doc.pages) != 1:
    raise SystemExit(f"The CV should fit one page, but it has {len(doc.pages)}. Shorten the text or the print sizes.")
doc.write_pdf(str(cv / "Rakibul-Hasan-CV.pdf"))
print("Wrote", cv / "Rakibul-Hasan-CV.pdf")
