#!/usr/bin/env python3
"""Offline validation for this repository's HTML pages and local assets."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import sys

SITE = "https://lakeclimber.github.io/automation-lab/"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = Counter()
        self.refs = []
        self.errors = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        line, _ = self.getpos()
        if attrs.get("id"):
            self.ids[attrs["id"]] += 1
        if tag == "img" and attrs.get("alt") is None:
            self.errors.append(f"{self.path.name}:{line}: img missing alt attribute")
        for key in ("href", "src", "poster"):
            value = attrs.get(key)
            if value:
                self.refs.append((line, value))
        srcset = attrs.get("srcset", "")
        # Data URL commas cannot be split safely. The checker only validates
        # ordinary local URL candidates in srcset.
        if srcset and not srcset.startswith("data:"):
            for part in srcset.split(","):
                candidate = part.strip().split()
                if candidate:
                    self.refs.append((line, candidate[0]))


def inspect_site(root, site=SITE):
    root = Path(root).resolve()
    page_paths = sorted(p for p in root.rglob("*.html")
                        if not any(part.startswith(".") for part in p.relative_to(root).parts))
    if not page_paths:
        return ["No HTML pages found"], 0, 0
    pages = {p: Page(p) for p in page_paths}
    errors = []
    checked = external = 0
    base = urlsplit(site)
    for path, page in pages.items():
        rel = path.relative_to(root).as_posix()
        current = urljoin(site, rel)
        errors.extend(page.errors)
        for anchor, count in page.ids.items():
            if count > 1:
                errors.append(f"{rel}: duplicate id #{anchor}")
        for line, raw in page.refs:
            url = urlsplit(urljoin(current, raw))
            if (url.scheme != base.scheme or url.netloc != base.netloc
                    or not url.path.startswith(base.path)):
                external += 1
                continue
            suffix = unquote(url.path[len(base.path):])
            target = (root / suffix).resolve()
            if root not in target.parents and target != root:
                errors.append(f"{rel}:{line}: path escapes site root: {raw}")
                continue
            if target.is_dir():
                target = target / "index.html"
            checked += 1
            if not target.is_file():
                errors.append(f"{rel}:{line}: missing local target: {raw}")
                continue
            if url.fragment and target.suffix.lower() == ".html":
                target_page = pages.get(target)
                if target_page is None:
                    target_page = Page(target)
                if unquote(url.fragment) not in target_page.ids:
                    errors.append(f"{rel}:{line}: missing local fragment: {raw}")
    return errors, checked, external


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    root = Path(args[0]) if args else Path(__file__).resolve().parents[1]
    errors, checked, external = inspect_site(root)
    for error in errors:
        print(error, file=sys.stderr)
    if errors:
        print(f"FAIL: {len(errors)} problem(s), {checked} local references checked.")
        return 1
    print(f"PASS: {checked} local references checked; {external} external references not fetched.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
