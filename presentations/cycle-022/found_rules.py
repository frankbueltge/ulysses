"""Whose Call: the normalisation found.py uses, shared with found2.py (state 2). Standard library and pdftotext."""
import html, re, subprocess


def norm(s):
    s = html.unescape(s)
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("–", "-").replace("—", "-").replace("\u00a0", " ").replace("\u2026", "...")
    return re.sub(r"\s+", " ", s).strip()


def text_of(path, kind):
    if kind in ("pdf", "scan"):
        out = subprocess.run(["pdftotext", str(path), "-"], capture_output=True, text=True).stdout
        return [norm(p) for p in out.split("\f")]
    t = path.read_text(encoding="utf-8", errors="replace")
    if kind == "html":
        t = re.sub(r"(?s)<script.*?</script>|<style.*?</style>", " ", t)
        t = re.sub(r"<[^>]+>", " ", t)
    return [norm(t)]
