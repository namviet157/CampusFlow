"""Extract literal dates and classify explicit deadline phrases conservatively."""
import re
import unicodedata
from datetime import date

DATE = re.compile(r"(?<![\d/])(?:\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{4})(?![\d/])")
LIMIT = re.compile(
    r"(?:đến\s+hết|hạn(?:\s+(?:cuối|chót|nộp|hoàn thành|phản hồi|khảo sát))?"
    r"(?:\s+(?:là|đến|tới|đến hết|đến ngày))?|trước|chậm nhất(?:\s+là|\s+đến)?)"
    r"[\s:–-]*(?:ngày\s+)?$", re.I,
)
EXTENSION = re.compile(r"gia\s+hạn|kéo\s+dài|hạn\s+mới|hạn\s+(?:được\s+)?(?:điều chỉnh|thay đổi)", re.I)


def literals(text):
    for match in DATE.finditer(text):
        raw = match.group()
        try:
            if "/" in raw:
                day, month, year = map(int, raw.split("/"))
                value = date(year, month, day)
            else:
                value = date.fromisoformat(raw)
        except ValueError:
            continue
        yield match, value.isoformat()


def deadline_evidence(text, subject=""):
    text = unicodedata.normalize("NFC", text)
    subject = unicodedata.normalize("NFC", subject)
    evidence = []
    current = []
    for match, value in literals(text):
        prefix = text[max(0, match.start() - 180):match.start()]
        searchable = prefix.replace("*", " ").replace("_", " ")
        limit = LIMIT.search(searchable)
        extension = EXTENSION.search(searchable.split("\n")[-1]) or EXTENSION.search(subject)
        # A direct extension phrase such as “gia hạn đến ngày …” also anchors a date.
        direct = re.search(r"(?:gia\s+hạn|kéo\s+dài)[^.!?\n]{0,80}?(?:đến|tới)\s*(?:hết\s+)?(?:ngày\s*)?$", searchable, re.I)
        if limit or direct:
            start = match.start() - len(prefix) + (limit or direct).start()
            item = {"date": value, "literal": match.group(), "offset": start,
                    "kind": "extension" if direct or (extension and limit and
                        re.search(r"đến|mới", limit.group(), re.I)) else "deadline"}
            evidence.append(item)
            line_start = text.rfind("\n", 0, match.start()) + 1
            if not text[line_start:match.start()].lstrip().startswith(">"):
                current.append(item)
    extensions = {item["date"] for item in current if item["kind"] == "extension"}
    candidates = extensions or {item["date"] for item in current}
    return {"proposed": next(iter(candidates)) if len(candidates) == 1 else None,
            "needs_review": len(candidates) > 1 or bool(evidence and not current), "evidence": evidence}
