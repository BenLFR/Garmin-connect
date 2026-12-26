"""Cosmetic loot — visual identity rewards (SDT competence display).

SCIENCE.md ruling: no reward may be indexed on raw training volume or
load (that would re-create the grinding incentive the XP engine was
rebuilt to avoid). Unlock conditions are LEVEL, BOSS KILLS, WORLD-BOSS
TIER and QUESTS CLAIMED only — all of them process/consistency proxies.

Slots:
- title: shown under the player's name
- halo:  colour of the light on the class artwork (overrides the class one)
- gear:  patch worn on the player card, cut from a painting
"""

from __future__ import annotations

from typing import Any, Dict, List

VALID_UNLOCKS = {"level", "bossKills", "worldBossTier", "questsClaimed"}
SLOTS = ("title", "halo", "gear")

ITEMS: List[Dict[str, Any]] = [
    # -- titles (level & quest milestones) -----------------------------------
    {"id": "t_novice", "slot": "title", "name": "Pensionnaire du refuge",
     "unlock": {"type": "level", "value": 2}},
    {"id": "t_eveille", "slot": "title", "name": "Lève-tôt",
     "unlock": {"type": "level", "value": 5}},
    {"id": "t_vaillant", "slot": "title", "name": "Tient la distance",
     "unlock": {"type": "level", "value": 10}},
    {"id": "t_legende", "slot": "title", "name": "Légende locale",
     "unlock": {"type": "level", "value": 16}},
    {"id": "t_queteur", "slot": "title", "name": "Tenu parole",
     "unlock": {"type": "questsClaimed", "value": 10}},
    # -- halos (light) ----------------------------------------------------------------
    {"id": "h_teal", "slot": "halo", "name": "Lumière d'aube", "color": "#ffb3a0",
     "unlock": {"type": "level", "value": 6}},
    {"id": "h_gold", "slot": "halo", "name": "Heure dorée", "color": "#ffcf6b",
     "unlock": {"type": "level", "value": 12}},
    {"id": "h_crimson", "slot": "halo", "name": "Embrasement", "color": "#ff6b4a",
     "unlock": {"type": "bossKills", "value": 5}},
    # -- gear (patches, webapp/public/art/ecussons) ---------------------------
    {"id": "g_bandeau", "slot": "gear", "name": "Sentier",
     "unlock": {"type": "level", "value": 4}},
    {"id": "g_epee", "slot": "gear", "name": "Première victoire",
     "unlock": {"type": "bossKills", "value": 1}},
    {"id": "g_bouclier", "slot": "gear", "name": "Trois victoires",
     "unlock": {"type": "bossKills", "value": 3}},
    {"id": "g_couronne", "slot": "gear", "name": "Sommet",
     "unlock": {"type": "level", "value": 18}},
    {"id": "g_aile", "slot": "gear", "name": "Cordée",
     "unlock": {"type": "worldBossTier", "value": 2}},
]

_BY_ID = {item["id"]: item for item in ITEMS}

UNLOCK_LABELS = {
    "level": "Niveau {value}",
    "bossKills": "{value} boss",
    "worldBossTier": "Expédition {value}",
    "questsClaimed": "{value} défis tenus",
}


def player_counters(st: Dict[str, Any], level: int) -> Dict[str, int]:
    return {
        "level": level,
        "bossKills": int(st.get("bossKills", 0)),
        "worldBossTier": int((st.get("worldBoss") or {}).get("tier", 1)),
        "questsClaimed": sum(len(v) for v in st.get("claimedQuests", {}).values()),
    }


def is_unlocked(item: Dict[str, Any], counters: Dict[str, int]) -> bool:
    unlock = item["unlock"]
    return counters.get(unlock["type"], 0) >= unlock["value"]


def unlocked_ids(counters: Dict[str, int]) -> List[str]:
    return [item["id"] for item in ITEMS if is_unlocked(item, counters)]


def get_item(item_id: str) -> Dict[str, Any] | None:
    return _BY_ID.get(item_id)


def payload(st: Dict[str, Any], level: int) -> Dict[str, Any]:
    counters = player_counters(st, level)
    items = []
    for item in ITEMS:
        unlock = item["unlock"]
        items.append({
            **item,
            "unlocked": is_unlocked(item, counters),
            "unlockLabel": UNLOCK_LABELS[unlock["type"]].format(value=unlock["value"]),
        })
    return {
        "items": items,
        "equipped": st.get("equipped", {slot: None for slot in SLOTS}),
        "counters": counters,
    }
