#!/usr/bin/env python3
"""Fail if any content uses health-claim or religious-framing words.

Exempt: docs/content-rules.md and this script, which must name the words.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXEMPT = {ROOT / "docs" / "content-rules.md", pathlib.Path(__file__).resolve()}
SUFFIXES = {".md", ".txt", ".html", ".js", ".jsx", ".ts", ".tsx", ".json", ".py", ".yml", ".yaml"}

BANNED = [
    r"\bcur(e|es|ed|ing|ative)\b",
    r"\bremed(y|ies|ial)\b",
    r"\btreat(s|ed|ing|ment|ments)?\b",
    r"\bheals?\b",
    r"\bspells?\b",
    r"\bmagic(al)?\b",
    r"\bhex(es|ed)?\b",
    r"\broad[- ]opening\b",
]
PATTERN = re.compile("|".join(BANNED), re.IGNORECASE)


def main() -> int:
    problems = []
    for path in ROOT.rglob("*"):
        if not path.is_file() or path.suffix not in SUFFIXES or path in EXEMPT:
            continue
        if path.name == "package-lock.json" or any(part in {".git", "node_modules", "dist", "build"} for part in path.parts):
            continue
        for n, line in enumerate(path.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
            for m in PATTERN.finditer(line):
                problems.append(f"{path.relative_to(ROOT)}:{n}: '{m.group(0)}'")
    if problems:
        print("Banned wording found (see docs/content-rules.md):")
        print("\n".join(problems))
        return 1
    print("No banned wording found.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
