"""Check public provider pages for explicit kids' classes. No personal data or forms."""

import ipaddress, socket, hashlib
from html.parser import HTMLParser
import json, re, subprocess, sys, time, threading, os
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, urljoin
from urllib.robotparser import RobotFileParser
from datetime import date

ROOT = Path(__file__).resolve().parents[1] / "src/lib"
CACHE = Path(os.environ.get("YOUTH_CACHE", "/tmp/daycamp-checks"))
CACHE.mkdir(exist_ok=True)


def fresh(path):
    # Allow resuming an interrupted run within the same day only.
    return path.exists() and date.fromtimestamp(path.stat().st_mtime) == date.today()


def directory(slug):
    f = CACHE / slug
    if fresh(f):
        return f.read_text()
    with gate:
        time.sleep(0.55)
    page = request("https://firmenschweiz.ch/unternehmen/" + slug + "/")
    if not page:
        return ""
    for item in re.findall(
        r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>', page, re.S
    ):
        try:
            obj = json.loads(item)
            if obj.get("@type") == "Organization":
                url = obj.get("url") or ""
                if not isinstance(url, str):
                    return ""
                f.write_text(url)
                return url
        except (ValueError, AttributeError):
            pass
    return ""


def request(url):
    try:
        return subprocess.check_output(
            [
                "curl",
                "-fsS",
                "--proto",
                "=https",
                "--max-filesize",
                "3000000",
                "--max-time",
                "18",
                "-A",
                "DaycampDirectory/1.0 (+https://daycamp.ch/freizeit)",
                url,
            ],
            stderr=subprocess.DEVNULL,
        ).decode("utf8", "replace")
    except subprocess.CalledProcessError:
        return ""


gate = threading.Lock()


def inputs():
    for kind in ("tennis", "swim", "ride", "climb"):
        for name, town, code, slug in json.loads(
            (ROOT / f"leisureSport-{kind}.json").read_text()
        ):
            if re.fullmatch("[a-z0-9-]+", slug):
                yield slug, kind


def origin(url):
    try:
        p = urlsplit(url)
        if (
            p.scheme not in ("http", "https")
            or "@" in p.netloc
            or ":" in p.netloc
            or p.port
        ):
            return ""
        h = (p.hostname or "").encode("idna").decode()
        if re.fullmatch(r"[a-z0-9.-]+\.(ch|swiss|org|com|net|li|eu|de|fr|it)", h):
            return "https://" + h
    except (ValueError, UnicodeError):
        pass
    return ""


def fetch(url, base, depth=0):
    if (
        re.search(r"[\s\\{}\[\]?#@]", url)
        or depth > 3
        or len(url) > 450
        or not origin(url)
        or origin(url).removeprefix("https://www.").removeprefix("https://") != base
    ):
        return 0, "", url
    host = urlsplit(url).hostname
    ip = socket.getaddrinfo(host, 443, socket.AF_INET)[0][4][0]
    if not ipaddress.ip_address(ip).is_global or ipaddress.ip_address(ip).is_multicast:
        return 0, "", url
    result = subprocess.run(
        [
            "curl",
            "--silent",
            "--globoff",
            "--resolve",
            host + ":443:" + ip,
            "--proto",
            "=https",
            "--max-time",
            "14",
            "--max-filesize",
            "3000000",
            "-A",
            "DaycampDirectory/1.0 (+https://daycamp.ch/freizeit)",
            "-w",
            "\n%{http_code} %{redirect_url}",
            url,
        ],
        capture_output=True,
    )
    if result.returncode:
        return 0, "", url
    raw, meta = result.stdout.rsplit(b"\n", 1)
    code, redirect = meta.decode().split(" ", 1)
    if redirect and redirect.startswith("https://"):
        return fetch(redirect, base, depth + 1)
    return int(code), raw.decode("utf8", "replace"), url


class Content(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []
        self.links = []
        self.skip = False

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self.skip = True
        if tag == "a" and not self.skip:
            href = dict(attrs).get("href")
            if (
                href
                and len(href) < 220
                and not re.search(
                    r"[?#@]|\.pdf|mailto:|tel:|logout|delete|cancel", href, re.I
                )
            ):
                self.links.append(href)

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript"):
            self.skip = False

    def handle_data(self, s):
        if not self.skip:
            self.text.append(" ".join(s.replace("\xad", "").split()))


common = r"tennis per ragazzi|mini[ -]?tennis bambini|école de tennis pour enfants|natation junior|escalade junior|équitation enfant|arrampicata per bambini|equitazione per bambini|kinderschwimm(?:en|kurs)|schwimmkurse? für (?:babys und )?kinder|babyschwimmen|natation (?:pour |des )?(?:les )?enfants|nuoto (?:per )?(?:i )?bambini|kids swimming|kids tennis|kidstennis|kinder[ -]?tennis|mini[ -]?tennis|junioren[ -]?(?:training|kurse?|tennis|förderung)|tennis(?:kurse?)? für kinder|tennis (?:pour )?(?:les )?(?:enfants|junior)|tennis (?:per )?bambini|école de tennis junior|kinder[ -]?(?:reiten|reitkurs|reitstunde|reitschule|ponyreiten)|ponyreiten|pony[ -]?(?:schule|kurs)|reiten für kinder|équitation (?:pour )?(?:les )?enfants|kind(er)?[ -]?(?:klettern|bouldern|kletterkurs)|kletter(?:kurse?|training) für kinder|kinder[ -]?(?:kurse?|training|gruppe)|jugend[ -]?(?:training|kurs|klettern)|(?:cours|stages?) (?:pour )?(?:les )?enfants|(?:corso|corsi) (?:per )?(?:i )?bambini|kids (?:classes|courses|climbing|training)|escalade (?:pour )?(?:les )?enfants"
EVIDENCE = re.compile(r"\b(?:" + common + r")(?:e|en|s)?\b", re.I)
HINT = re.compile(
    "kind|junior|jugend|jeune|enfant|bambin|kids|pony|poney|nachwuchs|baby|mini-tennis|ragazz|scuola",
    re.I,
)
MORE = re.compile("kurse|training|angebot|cours|corsi|schule|ecole", re.I)


def check(url):
    root = origin(url)
    if not root:
        return "unknown", ""
    base = root[8:].removeprefix("www.")
    code, body, _ = fetch(root + "/robots.txt", base)
    robots = RobotFileParser()
    if code not in (200, 404, 410):
        return "blocked", ""
    robots.parse(body.splitlines() if code == 200 else [])
    targets = [root + (urlsplit(url).path or "/")]
    for i, link in enumerate(targets):
        if not robots.can_fetch("DaycampDirectory", link):
            continue
        if i:
            time.sleep(0.7)
        status, content, final = fetch(link, base)
        if status != 200 or not robots.can_fetch("DaycampDirectory", final):
            continue
        doc = Content()
        doc.feed(content)
        for line in doc.text:
            match = EVIDENCE.search(line)
            if match and not re.search(
                "nicht|keine|abgesagt|actuellement pas|annul|non offriamo|no longer|not available|20(?:1[0-9]|2[0-5])",
                line,
                re.I,
            ):
                if not urlsplit(final).query:
                    return final, match[0]
        if not i:
            links = sorted(
                set(doc.links), key=lambda h: (not HINT.search(h), len(h), h)
            )
            for href in links:
                u = urljoin(final, href)
                if not u.startswith("https://") or not (
                    HINT.search(href) or MORE.search(href)
                ):
                    continue
                if origin(u)[8:].removeprefix("www.") != base or u in targets:
                    continue
                targets.append(u)
                if len(targets) >= 4:
                    break
    return "unconfirmed", ""


def proof_file(key):
    return CACHE / (
        "proof." + (hashlib.sha256(key.encode()).hexdigest() if "/" in key else key)
    )


def scan(item):
    slug, url = item
    file = proof_file(slug)
    if fresh(file):
        return
    try:
        link, phrase = check(url)
        file.write_text(json.dumps([link, phrase]))
    except (OSError, ValueError, AssertionError, subprocess.SubprocessError):
        file.write_text(json.dumps(["unavailable", ""]))


def candidates():
    out = {}
    for slug, k in inputs():
        f = CACHE / slug
        if fresh(f) and origin(f.read_text()):
            out[slug] = f.read_text()
    for row in json.loads((ROOT / "leisureSeed.json").read_text()):
        if row.get("verifiedYouth") is False and "openstreetmap.org" not in row["url"]:
            out[row["url"]] = row["url"]
    return out


def publish():
    providers = candidates()
    checks = {}
    for key, provider in providers.items():
        file = proof_file(key)
        if not fresh(file):
            continue
        url, phrase = json.loads(file.read_text())
        if not EVIDENCE.fullmatch(phrase) or not url.startswith("https://"):
            continue
        if not origin(url) or origin(url)[8:].removeprefix("www.") != origin(provider)[
            8:
        ].removeprefix("www."):
            continue
        if re.search(r"[\s\\{}\[\]?#@]|20(?:1\d|2[0-5])|archive|\.pdf", url, re.I):
            continue
        checks[key] = url
    path = ROOT / "youthChecks.json"
    print(f"{len(providers)} linked sites, {len(checks)} positive checks")
    if (
        path.exists()
        and len(checks) < len(json.loads(path.read_text())["proofs"]) * 0.65
    ):
        raise SystemExit("Unusual evidence loss. Review before replacing snapshot.")
    path.write_text(
        json.dumps(
            dict(checked=date.today().isoformat(), proofs=checks),
            ensure_ascii=False,
            indent=2,
            sort_keys=True,
        )
        + "\n"
    )


if __name__ == "__main__":
    if "discover" in sys.argv:
        with ThreadPoolExecutor(5) as pool:
            list(pool.map(directory, dict(inputs())))
    if "scan" in sys.argv:
        with ThreadPoolExecutor(10) as pool:
            list(pool.map(scan, candidates().items()))
    if "publish" in sys.argv:
        publish()
