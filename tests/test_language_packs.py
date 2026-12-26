"""Language packs hold the words and voices: moving them out changed no behaviour."""

import re

import pytest

from ultron import languages, ultron_voice
from ultron.server import assistant_tools, ultron_brain


def test_english_loads_first_and_the_other_packs_in_alphabetical_order():
    assert list(languages.packs()) == ["en", "hi", "ru"]
    assert all(p["checked_by"] for p in languages.packs().values())


def test_the_confirmation_pattern_is_exactly_what_it_was_before_the_packs():
    old = (
        r"^\s*(yes|yeah|yep|yup|ok(ay)?|sure|send( it| now)?|go ahead|"
        r"confirm(ed)?|do it|"
        r"haan?|ha|ji|bhej( do|o)?|haan bhej( do)?|"
        r"да|ага|угу|конечно|хорошо|ок(ей)?|ладно|отправ(ь|ьте)|подтверждаю|делай|давай)"
        r"\b[\s.!,]*"
        r"((please|sir|ultron|пожалуйста|сэр|ультрон)[\s.!,]*){0,2}$"
    )
    assert ultron_brain._YES.pattern == old
    assert (
        ultron_brain._NO.pattern
        == r"^\s*(no|nope|nah|cancel|stop|don'?t|mat|nahi|rehne do|"
        r"нет|не надо|не нужно|не стоит|не отправляй|отмена|отмени|отменяй|стоп)\b"
    )
    assert (
        ultron_brain._YES_AND.pattern
        == r"^\s*(yes|yeah|yep|ok(ay)?|sure|go ahead|haan?|"
        r"да|ага|конечно|хорошо|ок(ей)?|ладно)\b[\s,.!]*(?P<rest>.*)$"
    )


@pytest.mark.parametrize(
    "said",
    [
        "yes",
        "Yes, please, Ultron",
        "haan bhej do",
        "ji",
        "go ahead sir",
        "да",
        "да, пожалуйста, сэр",
        "отправь",
    ],
)
def test_yes_phrases_still_approve(said):
    assert ultron_brain._YES.match(said)


@pytest.mark.parametrize(
    "said", ["ok what will that do", "open notepad", "nahi", "да что там", "не надо"]
)
def test_other_phrases_do_not_approve(said):
    assert not ultron_brain._YES.match(said)


def test_remember_forget_remind_words_are_unchanged():
    for kind, said in [
        ("remember", "please remember my plate"),
        ("remember", "yaad rakh lo"),
        ("forget", "forget the code"),
        ("forget", "bhool jao"),
        ("remind", "remind me at five"),
        ("remind", "yaad dila dena"),
        ("remember", "запомни мой код"),
        ("forget", "забудь мой код"),
        ("remind", "напомни мне в пять"),
    ]:
        assert re.search(rf"\b({languages.phrases(kind)})\b", said, re.I), said
    assert not re.search(rf"\b({languages.phrases('forget')})\b", "open my mail")
    assert assistant_tools.languages is languages


def test_the_hindi_voice_and_detection_come_from_the_pack():
    assert ultron_voice.HINDI_VOICE == "hi-IN-MadhurNeural"
    assert ultron_voice.RUSSIAN_VOICE == "ru-RU-DmitryNeural"
    assert ultron_voice.is_hindi("नमस्ते सर")
    assert ultron_voice.is_hindi("Haan, sir, Vishal sir ne kiya hai. Koi aur baat?")
    assert not ultron_voice.is_hindi("Open my email and read the latest message.")
    assert ultron_voice.is_russian("Привет, сэр")
    assert not ultron_voice.is_russian("Open my email and read the latest message.")
    assert ultron_voice.voice_for("Привет, сэр!") == ultron_voice.RUSSIAN_VOICE
    assert ultron_voice.voice_for("Hello, sir.") == ultron_voice.VOICE


@pytest.mark.parametrize(
    "tool, args, refusal",
    [
        ("forget", {"fact": "x"}, "Only forget things when the user asks."),
        ("set_reminder", {"text": "x"}, "Only set reminders the user asked for."),
    ],
)
def test_the_tools_check_the_words_from_the_packs(tool, args, refusal):
    assert assistant_tools.run(tool, args, said="open my mail") == refusal
