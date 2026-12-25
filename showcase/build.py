"""Genera docs/index.html a partir de la plantilla y los datos grabados."""
import base64
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent


def build() -> str:
    page = (HERE / "template.html").read_text()
    page = re.sub(
        r"FONT_([a-z]+-\d+)",
        lambda m: base64.b64encode(
            (HERE / f"fonts/{m[1]}.woff2").read_bytes()).decode(), page)
    page = page.replace("/*DRAW*/", (HERE / "draw.js").read_text())
    return page.replace("DATA_JSON", (HERE / "data.json").read_text().strip())


if __name__ == "__main__":
    out = HERE.parent / "docs/index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(build())
    print(f"{out.name}: {out.stat().st_size // 1024} KB")
