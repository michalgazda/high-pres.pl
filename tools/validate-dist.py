import os
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
BASE = os.environ.get("BASE_PATH", "/")

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.canonicals = []
        self.ogimages = []
        self.tels = []
        self.form_actions = []
        self.h1 = 0
        self.title = 0
        self.description = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"a", "img", "script", "link"}:
            url = attrs.get("href") or attrs.get("src")
            if url:
                self.urls.append(url)
        if tag == "form":
            self.form_actions.append(attrs.get("action", ""))
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href", ""))
        if tag == "meta" and attrs.get("property") == "og:image":
            self.ogimages.append(attrs.get("content", ""))
        if tag == "a" and attrs.get("href", "").startswith("tel:"):
            self.tels.append(attrs["href"] or "")
        if tag == "h1": self.h1 += 1
        if tag == "title": self.title += 1
        if tag == "meta" and attrs.get("name") == "description": self.description += 1

errors = []
pages = sorted(DIST.rglob("*.html"))
for page in pages:
    raw = page.read_text(errors="replace")
    if 'http-equiv="refresh"' in raw:
        continue  # strona-przekierowanie (stary adres → nowy)
    parser = PageParser()
    parser.feed(raw)
    if parser.title != 1: errors.append(f"{page}: expected one title")
    if parser.description != 1: errors.append(f"{page}: expected one description")
    if parser.h1 != 1: errors.append(f"{page}: expected one h1")
    for canonical in parser.canonicals:
        if "high-pres.pl/high-pres.pl" in canonical or "//high-pres.pl//" in canonical:
            errors.append(f"{page}: malformed canonical {canonical}")
    if len(parser.canonicals) != 1:
        errors.append(f"{page}: expected one canonical")
    for image in parser.ogimages:
        if not image.startswith("https://high-pres.pl/"):
            errors.append(f"{page}: malformed og:image {image}")
    if any("*" in value for value in parser.tels):
        errors.append(f"{page}: invalid telephone URI")
    for action in parser.form_actions:
        if not action.startswith("https://api.web3forms.com/"):
            errors.append(f"{page}: unexpected form action {action}")
    for url in parser.urls:
        if not url.startswith("/"):
            continue  # external or root-relative handled below
        rel = url[len(BASE):] if BASE != "/" and url.startswith(BASE) else (url[1:] if BASE == "/" else None)
        if rel is None:
            errors.append(f"{page}: path outside base {url}")
            continue
        target = DIST / rel.split("#", 1)[0].split("?", 1)[0]
        if target.is_dir(): target /= "index.html"
        if not target.exists(): errors.append(f"{page}: missing {url}")

if errors:
    print("\n".join(errors))
    raise SystemExit(1)
print(f"validated {len(pages)} HTML pages (base={BASE})")
