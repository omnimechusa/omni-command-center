import re

SLIPS = {"imili": "imli", "lynwood": "lynnwood"}

LEADING_DATE = re.compile(r"^\s*\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?\s+")

def core(name):
    """Job name core: no leading date, no punctuation, folded slips. City and GC stay in:
    they help the match and dropping them is unsafe (names like 'Co-op' carry a hyphen)."""
    s = LEADING_DATE.sub("", name or "").strip().lower()
    s = s.replace("&", " and ")
    s = re.sub(r"['\u2019]s\b", "", s)       # Rev 2: "Lam's" == "Lam"
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return " ".join(SLIPS.get(w, w) for w in s.split())
