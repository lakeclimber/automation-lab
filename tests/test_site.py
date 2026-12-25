import tempfile
import unittest
from pathlib import Path

from scripts.check_site import inspect_site


class SiteTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def write(self, name, contents):
        p = self.root / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(contents, encoding="utf-8")

    def test_good_links_and_cross_page_anchor(self):
        self.write("index.html", '<h1 id="start">Hi</h1><a href="#start">Jump</a><a href="guide.html#go">Guide</a><img src="image.png?v=1" alt="">')
        self.write("guide.html", '<h1 id="go">Guide</h1><a href="./">Home</a>')
        self.write("image.png", "fixture")
        self.assertEqual(inspect_site(self.root), ([], 4, 0))

    def test_missing_local_asset(self):
        self.write("index.html", '<img src="not-here.png" alt="Unavailable">')
        self.assertIn("missing local target", inspect_site(self.root)[0][0])

    def test_missing_cross_page_anchor(self):
        self.write("index.html", '<a href="guide.html#bad">Guide</a>')
        self.write("guide.html", '<h1 id="good">Guide</h1>')
        self.assertIn("missing local fragment", inspect_site(self.root)[0][0])

    def test_duplicate_ids(self):
        self.write("index.html", '<h1 id="x">X</h1><h2 id="x">Y</h2>')
        self.assertIn("duplicate id", inspect_site(self.root)[0][0])

    def test_missing_alt(self):
        self.write("index.html", '<img src="img.png">')
        self.write("img.png", "fixture")
        self.assertIn("missing alt", inspect_site(self.root)[0][0])

    def test_srcset(self):
        self.write("index.html", '<picture><source srcset="small.png 1x, large.png 2x"><img src="small.png" alt=""></picture>')
        self.write("small.png", "fixture")
        self.assertEqual(len(inspect_site(self.root)[0]), 1)

    def test_external_ignored_no_fetch(self):
        self.write("index.html", '<a href="https://example.invalid/">External</a><a href="mailto:test@example.invalid">Mail</a>')
        self.assertEqual(inspect_site(self.root), ([], 0, 2))

    def test_nested_page_relative_links(self):
        self.write("index.html", '<a href="lesson/">Lesson</a>')
        self.write("lesson/index.html", '<a href="../#home">Home</a>')
        self.assertIn("missing local fragment", inspect_site(self.root)[0][0])

    def test_encoded_escape(self):
        self.write("index.html", '<a href="%2e%2e/secret">Escape</a>')
        self.assertIn("path escapes site root", inspect_site(self.root)[0][0])

    def test_no_pages(self):
        self.assertEqual(inspect_site(self.root)[0], ["No HTML pages found"])


if __name__ == "__main__":
    unittest.main()
