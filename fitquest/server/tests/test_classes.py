"""Totem classes — ranks, and migration of profiles saved before them."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from game import engine, quests  # noqa: E402


def test_every_class_is_complete():
    assert set(quests.CLASS_QUESTS) == set(engine.CLASSES)
    assert set(engine.LEGACY_CLASSES.values()) == set(engine.CLASSES)
    for cls in engine.CLASSES.values():
        assert len(cls["ranks"]) == len(engine.RANK_LEVELS)


def test_rank_thresholds():
    assert engine.class_rank("loup", 1)["name"] == "Louveteau"
    assert engine.class_rank("loup", 4)["nextLevel"] == 5
    assert engine.class_rank("loup", 5)["name"] == "Coureur de meute"
    last = engine.class_rank("loup", 60)
    assert last["name"] == "Loup blanc" and last["next"] is None


def test_legacy_profile_is_migrated_once():
    import main

    st = {
        "class": "rodeur",
        "guild": {"members": [{"name": "Kaela", "class": "assassin"}]},
        "claimedQuests": {"2026-W30": ["c_rodeur", "g_long60"]},
    }
    assert main._migrate_classes(st) is True
    assert st["class"] == "loup"
    assert st["guild"]["members"][0]["class"] == "faucon"
    assert st["claimedQuests"]["2026-W30"] == ["c_loup", "g_long60"]
    assert main._migrate_classes(st) is False
