"""Language packs: the words and voices that differ per language, as data.

One JSON file per language in this folder (see README.md). English always loads
first; the other packs follow in alphabetical order, so the regular expressions built
here put English phrases before the rest.

Ultron speaks Russian: ``DEFAULT_REPLY_LANGUAGE`` names the pack whose language it
answers in, and ``ULTRON_REPLY_LANGUAGE`` overrides it (see README.md).
"""

from __future__ import annotations

import json
import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

_DIR = Path(__file__).parent

# The language Ultron answers in unless ULTRON_REPLY_LANGUAGE names another one.
DEFAULT_REPLY_LANGUAGE = "ru"


@lru_cache(maxsize=1)
def packs() -> dict[str, dict[str, Any]]:
    """Every pack by language code, English first."""
    found = {}
    for path in sorted(_DIR.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        found[data["code"]] = data
    return {k: found[k] for k in sorted(found, key=lambda c: (c != "en", c))}


def get(code: str) -> dict[str, Any]:
    return packs()[code]


def phrases(kind: str) -> str:
    """The phrases of one kind from every pack, as one regular-expression fragment."""
    return "|".join(p[kind] for p in packs().values() if p.get(kind))


def reply_language() -> str:
    """The language Ultron answers in: the pack's name, or ULTRON_REPLY_LANGUAGE.

    A full name rather than a code, because the value is written into a prompt
    ("Always reply in Russian"), where "ru" would read like a code word.
    """
    override = os.environ.get("ULTRON_REPLY_LANGUAGE", "").strip()
    return override or get(DEFAULT_REPLY_LANGUAGE)["name"]


def reply_rule() -> str:
    """One prompt sentence pinning the answer language, whatever was asked in."""
    return f"Always reply in {reply_language()}, whatever language the request is in."


def script_voice(text: str) -> str:
    """The voice of the pack whose own letters dominate ``text``, or "".

    An English voice reads Cyrillic or Devanagari badly, so a reply written in
    another script is spoken by that pack's voice. Packs without a ``script``
    (English) never win: they are the fallback, not a detection.
    """
    best, voice = 0, ""
    for pack in packs().values():
        script = pack.get("script")
        if not script:
            continue
        hits = len(re.findall(script, text))
        if hits > best:
            best, voice = hits, pack["tts_voice"]
    return voice
