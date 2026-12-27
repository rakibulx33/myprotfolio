"""Make the two CV PDFs from their pages in public/cv/, so each page and its PDF always match.

Run it after editing a CV page:  pip install weasyprint && python3 scripts/cv-pdf.py
"""
from pathlib import Path

from weasyprint import HTML

cv = Path(__file__).resolve().parent.parent / "public" / "cv"
font = (cv / "anek-latin.woff2").as_uri()
# page, its PDF, and the most A4 pages it may take
for page, pdf, most in [("index.html", "Rakibul-Hasan-CV.pdf", 2), ("short/index.html", "short/Rakibul-Hasan-CV-one-page.pdf", 1)]:
    # Links resolve against the live address; the font is read from this folder.
    html = (cv / page).read_text(encoding="utf-8").replace('url("anek-latin.woff2")', f'url("{font}")').replace('url("../anek-latin.woff2")', f'url("{font}")')
    doc = HTML(string=html, base_url=f"https://rakibulx33.me/cv/{page.removesuffix('index.html')}").render()
    if len(doc.pages) > most:
        raise SystemExit(f"{page} should fit {most} A4 page(s), but it has {len(doc.pages)}. Shorten the text or the print sizes.")
    doc.write_pdf(str(cv / pdf))
    print("Wrote", cv / pdf)
