"""Offline checks for the weekly course verifier."""
import unittest
from unittest.mock import patch

from youth import check, fetch


class YouthChecks(unittest.TestCase):
    def probe(self, page, robots="", child=""):
        def response(url, base):
            if url.endswith("/robots.txt"):
                return 200, robots, url
            if url.endswith("/kinder"):
                return 200, child, url
            self.assertEqual(url, "https://example.ch/")
            return 200, page, url

        with patch("youth.fetch", response), patch("youth.time.sleep"):
            return check("http://example.ch/")[0]

    def test_languages(self):
        for offer in ["Juniorentraining", "Natation enfants", "Kids Tennis",
                      "Arrampicata per bambini"]:
            with self.subTest(offer=offer):
                self.assertEqual(self.probe(offer), "https://example.ch/")

    def test_ambiguous(self):
        for text in ["Kinder willkommen", "Keine Kinderkurse", "Pony Club",
                     "Juniorentraining 2023", "<script>Kids Tennis</script>",
                     '<a href="https://elsewhere.ch/kinder">Angebot</a>']:
            with self.subTest(text=text):
                self.assertEqual(self.probe(text), "unconfirmed")

    def test_child_link(self):
        page = '<a href="/kinder">Nachwuchs</a>'
        self.assertEqual(self.probe(page, child="Kinderkurse"),
                         "https://example.ch/kinder")
        rules = "User-agent: *\nDisallow: /kinder"
        self.assertEqual(self.probe(page, rules, "Kinderkurse"), "unconfirmed")

    def test_reject_unsafe_sources(self):
        for url in ["https://example.ch@other.ch/", "https://other.ch/",
                    "https://example.ch:8080/", "https://example.ch/?token=x"]:
            self.assertEqual(fetch(url, "example.ch")[0], 0)


if __name__ == "__main__":
    unittest.main()
