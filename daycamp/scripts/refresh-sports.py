"""Public organisation facts only. Refresh independently, never replace a source with partial results."""
import html
import json
import re
import subprocess
import sys
import time
import unicodedata
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1] / "src/lib"
CACHE = Path(sys.argv[1]) if len(sys.argv)>1 else None
STV = "https://www.stv-fsg.ch/mitglieder-vereine/fuer-mitglieder/turnverein-finder/"
FIRMS = "https://firmenschweiz.ch/"
CATEGORIES = {"swim":"schwimmschulen", "ride":"reitschulen", "climb":"kletterhallen", "tennis":"tennisclubs"}
MINIMUM = {"swim":70, "ride":200, "climb":35, "tennis":650, "gym":150}
places = [line.split("\t")[:3] for line in (ROOT/"ch.tsv").read_text().splitlines()]

def load(key, url):
    if CACHE:
        return (CACHE/key).read_text()
    time.sleep(1)
    return subprocess.check_output(["curl","-fsSL","--proto","=https","--max-time","30","--retry","2",url],text=True)

def clean(raw):
    return " ".join(html.unescape(raw).split())

def norm(val):
    return re.sub("[^a-z0-9]","",unicodedata.normalize("NFKD",val.lower()))

def resolve(place, canton=""):
    zip_code = place[:4] if re.match(r"\d{4} ",place) else ""
    name = norm(re.sub(r"^(\d{4} )+","",place))
    candidates = [p for p in places if (not canton or p[2]==canton) and (not zip_code or p[0]==zip_code)]
    for z,t,c in candidates:
        if name in (norm(t),norm(t.removesuffix(" "+c))):
            return t,c
    if zip_code and candidates and len(set(p[2] for p in candidates))==1:
        return min(candidates,key=lambda p:len(p[1]))[1:]
    return None

def companies(category):
    first=load(category,FIRMS+category+"/")
    if category=="tennisclubs":
        pages=max(map(int,re.findall(r"\?seite=(\d+)#liste",first)))
        if not 10<=pages<=30:
            raise ValueError("Unexpected page count")
        for i in range(1,pages+1):
            page=first if i==1 else load(category+str(i),FIRMS+category+"/?seite="+str(i))
            batch=re.findall(r'href="/unternehmen/([a-z0-9-]+)/"><b>([^<]+)</b></a><span class="meta">([^<]+)<!-- -->, ([A-Z]{2})</span>',page)
            if not batch:
                raise ValueError("Tennis list missing")
            for slug,name,place,canton in batch:
                yield clean(name),resolve(clean(place),canton),slug
    else:
        cities=sorted(set(re.findall('href="/'+category+'/([a-z-]+)/"',first))-{"marketing"})
        for town in [""]+cities:
            page=load(category+"-"+town,FIRMS+category+"/"+town+"/") if town else first
            batch=re.findall(r'class="pt-name"><a href="/unternehmen/([a-z0-9-]+)/">([^<]+)</a></p><div class="meta">(\d{4})<!-- --> <!-- -->([^<]+)',page)
            for slug,name,zip_code,place in batch:
                yield clean(name),resolve(zip_code+" "+clean(place)),slug

def gymnastics():
    url=STV
    count=0
    for i in range(1,201):
        page=load("turn" if i==1 else "g"+str(i),url)
        if i==1:
            expected=int(re.search(r'data-hits="(\d+)"',page)[1])
        for card in page.split('c-club-teaser__heading')[1:]:
            count+=1
            if not re.search(r"<p>(Kinderturnen|Erwachsenen-Kind-Turnen)</p>",card):
                continue
            m=re.search(r'<h2>([^<]+)</h2>.*?class="c-club-teaser__place">\s*(\d{4}\s+[^<]+)',card,re.S)
            if not m:
                continue
            links=card.partition('c-club-teaser__links')[2].partition('</ul>')[0]
            website=re.search(r'href="(https?://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,10}(?:/[\w./-]*)?)"',links)
            link=website[1] if website and (urlsplit(website[1]).hostname or "").endswith((".ch",".swiss",".org",".com")) else ""
            yield clean(m[1]),resolve(clean(m[2])),link
        more=re.search('href="([^"]*currentPage[^"]+)',page)
        if not more:
            break
        url="https://www.stv-fsg.ch"+html.unescape(more[1])
        if not url.startswith(STV+"?") or "currentPage%5D="+str(i+1)+"&" not in url:
            raise ValueError("Unexpected STV pagination")
    if abs(count-expected)>10:
        raise ValueError("Incomplete STV directory")

def snapshot(kind):
    target=ROOT/("leisureSport-"+kind+".json")
    previous=json.loads(target.read_text()) if target.exists() else []
    entries={}
    for name,loc,link in (gymnastics() if kind=="gym" else companies(CATEGORIES[kind])):
        if re.search(r"\b(hotel|management|holding)\b",name,re.I):
            continue
        if not loc or not name or len(name)>120 or re.search("[<>@]",name):
            continue
        town,canton=loc
        identity=(norm(name),town,canton) if kind=="gym" else link
        entries[identity]=[name,town,canton,link]
    rows=sorted(entries.values(),key=lambda r:(r[2],r[1],r[0]))
    if len(rows)<max(MINIMUM[kind],len(previous)*.85) or (previous and len(rows)>1.4*len(previous)):
        raise ValueError("Unexpected number of listings: "+str(len(rows)))
    if len(set(r[2] for r in rows)) < max(10,len(set(r[2] for r in previous))-1):
        raise ValueError("Insufficient regional coverage")
    target.write_text("[\n"+",\n".join(json.dumps(r,ensure_ascii=False,separators=(",",":")) for r in rows)+"\n]\n")
    print(kind,len(rows),sorted(set(r[2] for r in rows)),flush=True)

if __name__=="__main__":
    for kind in [*CATEGORIES,"gym"]:
        try:
            snapshot(kind)
        except Exception as error:
            print("::warning::Keeping previous "+kind+" snapshot: "+str(error))
            if not (ROOT/("leisureSport-"+kind+".json")).exists():
                sys.exit(1)
