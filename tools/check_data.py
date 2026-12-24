"""Check src/data.json for gaps and broken links. Exits with an error if anything is wrong.
usage: python3 tools/check_data.py"""
import collections, json, pathlib, re, sys
root = pathlib.Path(__file__).parent.parent
D = json.loads((root / "src/data.json").read_text())
icons = {p.relative_to(root / "src/icons").with_suffix("").as_posix() for p in (root / "src/icons").rglob("*.*")}
bad = []; bare = []; err = lambda *a: bad.append(" ".join(map(str, a)))
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "")).strip("-")
LISTS = dict(character="characters", weapon="weapons", tome="allTomes", item="items", quest="quests", challenge="challenges", map="maps", object="objects", enemy="enemies",
             stat="stats", status="status", powerup="powerups", rule="rules", shop="shop", hat="hats", skin="skins", music="music")
# How many of each the game (1.0.69) has
COUNT = dict(character=21, weapon=30, tome=23, item=87, quest=251, challenge=55, map=3, object=40, enemy=51, stat=44, status=15, powerup=11, rule=14, shop=8, hat=22, skin=133, music=24)
REQUIRED = dict(character="desc weapon price start passive fit skins", weapon="desc stats base upgrades facts", tome="stat perLevel", item="rarity effect facts stacking",
                quest="type difficulty silver", challenge="map tier difficulty silver mult win", map="desc stages facts music", object="kind maps effect facts", enemy="kind speed icon",
                stat="base facts", status="effect", powerup="effect", rule="facts", shop="desc prices gives icon", hat="desc", skin="character label quest", music="group")
MAY_BE_EMPTY = {("skin", "quest"), ("weapon", "facts"), ("item", "facts")}   # default skins need no quest
E = {}
for t, l in LISTS.items():
    E[t] = {}
    if t in COUNT and len(D[l]) != COUNT[t]: err(t, "count is", len(D[l]), "not", COUNT[t])
    for x in D[l]:
        s = x.get("slug") or slug(x["name"])
        if s in E[t]: err("two entries with the address", t + "/" + s)
        E[t][s] = x
        for k in REQUIRED[t].split():
            if x.get(k) in (None, "", [], {}) and (t, k) not in MAY_BE_EMPTY: err("empty:", t, x["name"], k)
def has(t, n, where):
    if n is not None and slug(n) not in E[t]: err("broken link in", where, "->", t, n)
def strings(x):
    if isinstance(x, str): yield x
    elif isinstance(x, dict):
        for v in x.values(): yield from strings(v)
    elif isinstance(x, list):
        for v in x: yield from strings(v)
quests = {q["id"]: q for q in D["quests"]}
for t in E:
    for s, x in E[t].items():
        w = f"{t}/{s}"
        for text in strings(x):
            for a, b in re.findall(r"\[\[([\w-]+)/([\w-]+)\|", text):
                if b not in E.get(a, {}): err("broken link in", w, "->", a, b)
            if re.search(r"\{\w*\}|^None$|: None|\bnan\b|—", text): err("odd text in", w, ":", text[:90])
            if re.search(r"\b[a-z]+[A-Z]\w+\.|@\w+:|a_[a-z]+[A-Z]", text): err("code name in", w, ":", text[:90])
        if t in ("character", "weapon", "tome", "item", "hat", "skin", "shop", "map") and x.get("quest"):
            if x["quest"] not in quests: err("unknown quest", w, x["quest"])
            elif [t, x["name"]] not in quests[x["quest"]]["unlocks"]: err("quest does not unlock back", w, x["quest"])
        if t not in ("stat", "rule", "music", "quest", "object"):
            i = x.get("icon") or (x["name"] if t in ("weapon", "tome", "item") else f"{t}/{x['name']}".replace('"', ""))
            if i not in icons and t == "status": bare.append(x["name"])
            elif i not in icons and w not in ("powerup/magnet", "powerup/gold", "powerup/silver", "powerup/xp"): err("no icon", w, i)
        elif x.get("icon") and x["icon"] not in icons: err("no icon", w, x["icon"])
for q in D["quests"]:
    for t, n in q["unlocks"]: has(t, n, "quest " + q["id"])
    if not q["unlocks"] and not re.search(r"Challenges$|hugging walls$", q["name"]): err("quest without reward", q["id"])
for c in D["characters"]:
    has("weapon", c["weapon"], c["name"])
    for k in ("name", "effect"):
        if not c["passive"].get(k): err("empty:", "character", c["name"], "passive", k)
    for n in c["fit"]["share"] + [n for l in c["fit"]["scale"].values() for n in l]: has("weapon", n, c["name"])
    for n in c["fit"]["passiveTomes"] + c["fit"]["weaponTomes"]: has("tome", n, c["name"])
    for n in c["skins"]: has("skin", n, c["name"])
    for s in c["start"]: has("stat", s[0], c["name"])
    for s in c["passive"]["stats"]: has("stat", s, c["name"])
    if not c["quest"] and c["price"]: pass
for s in D["skins"]: has("character", s["character"], "skin " + s["name"])
for w in D["weapons"]:
    if set(w["stats"]) - set(D["statOrder"]): err("unknown stat", w["name"])
    extra = {u[0] for u in w["upgrades"]} - set(w["stats"])
    if extra: err("upgrade not in stats", w["name"], extra)
    if set(w["stats"]) - {u[0] for u in w["upgrades"]} - {"Attack Speed"}: err("stat without upgrade", w["name"], set(w["stats"]) - {u[0] for u in w["upgrades"]})
for w in D["weapons"]:
    for k, v in w["base"]:
        if v in ("0", "0%", "0 s"): err("zero base value", w["name"], k)
for t, q in D["oldQuests"]:
    if q not in quests: err("old quest wording without a quest", t)
for m in D["maps"]:
    for s in m["stages"]:
        has("enemy", s["boss"], m["name"])
        for n in s["start"] + [n for e in s["events"] for n in e["enemies"]]: has("enemy", n, m["name"])
for x in D["objects"] + D["enemies"]:
    for n in x["maps"]: has("map", n, x["name"])
for x in D["challenges"]: has("map", x["map"], x["name"])
for x in D["items"]:
    for s in x["stats"]: has("stat", s, x["name"])
for t in D["allTomes"]:
    if t["name"] != "Chaos Tome": has("stat", t["stat"], t["name"])
# Names that old links and saved builds use must never disappear
old = json.loads((root / "tools/extract/base.json").read_text())
for l, k in (("weapon", "weapons"), ("tome", "allTomes"), ("item", "items")):
    for x in old[k]:
        if x["name"] not in {y["name"] for y in E[l].values()}: err("old name is gone", l, x["name"])
if old["statOrder"] != D["statOrder"]: err("statOrder changed, old links would break")
empty = collections.Counter(t for t in ("weapon", "quest", "enemy", "tome") for x in E[t].values() if not x.get("facts"))
print(sum(map(len, E.values())), "entries,", sum(len(re.findall(r"\[\[", s)) for s in strings(D)), "links in texts. Without extra facts:", dict(empty))
print("Status effects without a picture (the game has none):", len(bare))
print("\n".join(bad) or "No gaps, no broken links."); sys.exit(bool(bad))
