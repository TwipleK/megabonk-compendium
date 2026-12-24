"""Build src/data.json from the game files (raw.json, made by dump/text/resolve) and the checked facts in facts/.
usage: python3 make_data.py RAW_JSON
Names of weapons, tomes and items never change here, because old links and saved builds use them."""
import json, pathlib, re, sys
here = pathlib.Path(__file__).parent; root = here.parent.parent
raw = json.load(open(sys.argv[1])); text = json.loads((here / "enemy_names.json").read_text())
F = {f.stem: json.loads(f.read_text()) for f in (here / "facts").glob("*.json")}
old = json.loads((here / "base.json").read_text())   # hand-checked weapon stats, short item effects, tome values
en = lambda v: (v or {}).get("en") if isinstance(v, dict) else v
name = lambda x: en(x["localizedName"])
ref = lambda s: s.split(":", 1)[1].rsplit("#", 1)[0] if s else None
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "")).strip("-")
num = lambda v: f"{round(v, 4):g}"
pct = lambda v: num(v * 100) + "%"
sign = lambda s: s if s.startswith("-") else "+" + s

# ---------- stats
for s in F["mechanics"]["stats"]: s["name"] = s["name"].replace("Enemy hp", "Enemy HP")
STAT = {s["stat"]: s["name"] for s in F["mechanics"]["stats"]}
STAT.update({"ChestIncreaseMultiplier": "Chests on the map", "Luck": STAT.get("Luck", "Luck")})
FLAT = {"MaxHealth", "Shield", "Thorns", "HealthRegen", "JumpHeight", "PickupRange", "Projectiles", "ProjectileBounces", "ExtraJumps"}
def mod(m):
    s, t, v = m["stat"], m["modifyType"], m["modification"]
    if t == "Flat" and s in FLAT: return sign(num(v))
    return sign(pct(v))
BASE = {"MaxHealth": 100, "JumpHeight": 7, "PickupRange": 5}

# ---------- quests: text, what they unlock
def fill(a):
    keys = {k["key"]: en(k["localizedValue"]) for k in a.get("serializedLocalizationKeys") or []}
    def r(m):
        if keys.get(m[1]): return keys[m[1]]
        assert m[1] == "value", (a["name"], m[1])
        return a.get("targetValueString") or f"{int(a['targetValue']):,}"
    return re.sub(r"\{(\w+)\}", r, en(a["localizedDescription"]) or "").strip().rstrip(".")
def modfill(x, t):
    keys = {k["key"]: en(k["localizedValue"]) for k in x.get("serializedLocalizationKeys") or []}
    return re.sub(r"\{(\w+)\}", lambda m: keys.get(m[1]) or m[0], t or "")
FIXTEXT = {"a_gasMask": "Kill 5,000 enemies as Amog", "a_luckTome": "0.01% chance to drop when killing an enemy",
           "a_oldMask": "Find it on Graveyard", "a_snek": "Find it in the crypt on Graveyard",
           "a_katana": "5% chance to find it when breaking a Tumbleweed on Desert Stage 1",
           "a_shotgun": "5% chance to find it when breaking a Tumbleweed on Desert Stage 2",
           "a_skuleg": "Reach 40% Difficulty", "a_leechingCrystal": "Upgrade Regen Tome to level 8",
           "a_hatShadyPink": "Buy 60 items from an Epic Shady Guy", "a_chaosTome": "Charge all Charge Shrines on a Tier 3 run across all 3 stages without leaving the charge zone",
           "a_speedBoi": "Complete a stage with at least 2 Boss Curses activated", "a_dragonsBreath": "Kill 1,000 Wisps as Fox on Desert",
           "a_kevin": "Get 3 Leeching Crystals in one run", "a_suckyMagnet": "Complete every single Charge Shrine on the map",
           "a_bloodyCleaver": "Reach level 50 as Vlad"}
SHOPNAME = {"WeaponSlots": "Weapon Slots", "TomeSlots": "Tome Slots"}
shopname = lambda s: re.sub(r"\{(\w+)\}", lambda m: m[1].title(), name(s))
char = {c["eCharacter"]: name(c) for c in raw["CharacterData"]}
unlocks = {}
def reg(kind, x, label):
    for k in ("achievementRequirement", "AchievementRequirement", "unlockRequirement"):
        if x.get(k): unlocks.setdefault(ref(x[k]), []).append([kind, label])
for c in raw["CharacterData"]: reg("character", c, name(c))
for w in raw["WeaponData"]: reg("weapon", w, name(w))
for t in raw["TomeData"]:
    if t["isEnabled"]: reg("tome", t, name(t))
for i in raw["ItemData"]: reg("item", i, name(i))
for h in raw["HatData"]: reg("hat", h, name(h))
for s in raw["SkinData"]: reg("skin", s, f"{char[s['character']]} {name(s)}")
for s in raw["ShopItemData"]: reg("shop", s, shopname(s))
for m in raw["MapData"]:
    if m["isEnabled"]: reg("map", m, name(m))
for a, k in (("a_tomeSlots2", "Tome Slots"), ("a_weaponSlots2", "Weapon Slots")): unlocks[a] = [["shop", k]]
SILVER = {"Easy": 1, "Medium": 2, "Hard": 4, "Cooked": 8}   # MoneyUtility, by difficulty
quests, qname = [], {}
order = ["Characters", "Weapons", "Tomes", "Items", "General", "Hats", "Skins"]
for a in sorted((a for a in raw["MyAchievement"] if a["isEnabled"]), key=lambda a: order.index(a["achievementType"])):
    t = FIXTEXT.get(a["name"]) or fill(a); qname[a["name"]] = t
    quests.append(dict(id=a["name"][2:], slug=slug(a["name"][2:]), name=t, type=a["achievementType"], difficulty=a["difficulty"], silver=SILVER[a["difficulty"]],
                       unlocks=unlocks.get(a["name"], []), **({"facts": []})))
qid = lambda x: next((ref(x[k])[2:] for k in ("achievementRequirement", "AchievementRequirement", "unlockRequirement") if x.get(k)), None)
QF = F["progression"]["quests"]; sname = {a["name"][2:]: a.get("statName") for a in raw["MyAchievement"]}
for q in quests: q["facts"] = [QF[k]["text"] for k in ("a_" + q["id"], sname[q["id"]]) if k in QF]

# ---------- weapons, tomes, items
UP = {u["name"]: u["upgradeModifiers"] for u in raw["UpgradeData"]}
ROLLED = {"Dice": "1 to 6"}   # rolls its damage, the data field is empty
def upgrade(m):
    s, t, v = m["stat"], m["modifyType"], m["modification"]
    if t == "Flat" and s in ("DamageMultiplier", "ProjectileSpeedMultiplier"): return [STAT[s], sign(num(v))]
    if t == "Flat" and s == "DurationMultiplier": return ["Duration", sign(num(v)) + " s"]
    return [STAT[s], mod(m)]
wnote = F["progression"]["weapons"]; wbase = {w["name"]: w for w in old["weapons"]}; weapons = []
for w in sorted(raw["WeaponData"], key=lambda w: list(wbase).index(name(w))):
    n = name(w); f = wnote[n]; b = []
    b.append(["Damage", num(w["damage"]) if w["damage"] else ROLLED[n]])
    if w.get("projectiles"): b.append(["Projectiles", num(w["projectiles"])])
    cd = w.get("cooldown") or w.get("endCooldown")
    if cd: b.append(["Cooldown", num(cd) + " s"])
    for k, l in (("critChance", "Crit Chance"),):
        if w.get(k): b.append([l, pct(w[k])])
    for k, l in ((("projectileBounces", "Bounces"),) if "Projectile Bounces" in wbase[n]["stats"] else ()) + (("knockback", "Knockback"), ("procCoefficient", "Item trigger rate")):
        if w.get(k): b.append([l, pct(w[k]) if k == "procCoefficient" else num(w[k])])
    if w.get("projectileSpeed") and "Projectile Speed" in wbase[n]["stats"]: b.append(["Projectile Speed", num(w["projectileSpeed"])])
    if w.get("attackDuration") and "Duration" in wbase[n]["stats"]: b.append(["Duration", num(w["attackDuration"]) + " s"])
    weapons.append(dict(name=n, stats=wbase[n]["stats"], desc=en(w["localizedDescription"]), price=w.get("price") or 0, quest=qid(w), base=b,
        upgrades=[upgrade(m) for m in UP[ref(w["upgradeData"])]], effect=f.get("note") or "", facts=f.get("details") or []))
stat10 = {s: s for s in old["statOrder"]}
tomes = []
TR = {name(t): t for t in raw["TomeData"] if t["isEnabled"]}
for t in old["allTomes"]:
    r = TR[t["name"]]; tomes.append(dict(t | ({"perLevel": "Random"} if t["name"] == "Chaos Tome" else {}), price=r.get("price") or 0, quest=qid(r), facts=[x for x in [F["progression"]["tomes"][t["name"]].get("note")] if x]))
IT = {**F["items_a"]["items"], **F["items_b"]["items"]}; items = []
RI = {name(i): i for i in raw["ItemData"]}
for i in old["items"] + [dict(name=n, rarity="Quest", icon="item/" + n) for n in ("Golden key", "Crypt key")]:
    r = RI[i["name"]]; f = IT[i["name"]]
    items.append(dict(**({"icon": i["icon"]} if "icon" in i else {}), name=i["name"], rarity=i["rarity"], effect=f["effect"], text=f["text"], facts=f["details"], stacking=f["stacking"], tags=f["tags"],
        price=r.get("price") or 0, quest=qid(r), stats=[STAT[s] for s in f["stats"]]))

# ---------- characters
passives = {f"@PassiveData:{p['name']}#{p['id']}": p for p in raw["PassiveData"]}; W = {w["name"]: w for w in weapons}
wref = {w["name"]: name(w) for w in raw["WeaponData"]}
TOMESTAT = {}
for t in raw["TomeData"]:
    if t["isEnabled"] and name(t) != "Chaos Tome": TOMESTAT[STAT.get(t["statModifier"]["stat"])] = name(t)
PASSIVE_STATS = {"Birdo": ["Damage"]}
characters = []
for c in sorted(raw["CharacterData"], key=lambda c: (c.get("sortingPriority") or 0, c["price"])):
    n = name(c); f = F["progression"]["passives"][n]; w = wref[ref(c["weapon"])]
    acc = {}
    for m in c["statModifiers"]: acc.setdefault((m["stat"], m["modifyType"] if m["stat"] in FLAT else ""), []).append(m)
    start = []
    for (s, _), ms in acc.items():
        tot = dict(ms[0], modification=sum(m["modification"] for m in ms))
        start.append([STAT[s], mod(tot), num(BASE[s] + tot["modification"]) if s in BASE else None])
    ps = [STAT.get(p["stat"]) for p in f["perLevel"] if p["stat"] in STAT] or PASSIVE_STATS.get(n, [])
    sw = set(W[w]["stats"])
    scale = {s: [x["name"] for x in weapons if s in x["stats"]] for s in ps if s in old["statOrder"]}
    scale = {s: v for s, v in scale.items() if len(v) < len(weapons)}
    # weapons that use upgrades most like the starting weapon: shared stats / all stats of both
    alike = lambda x: len(sw & set(x["stats"])) / len(sw | set(x["stats"]))
    share = [x["name"] for x in sorted((x for x in weapons if x["name"] != w), key=lambda x: -alike(x))[:6]]
    characters.append(dict(name=n, desc=en(c["localizedDescription"]), weapon=w, price=c["price"], quest=qid(c),
        visible=c.get("numQuestsRequiredForVisibilityInCharacterSelection") or 0, start=start,
        passive=dict(name=en(passives[c["passive"]]["localizedName"]), effect=f["effect"], facts=f["details"], stats=ps),
        fit=dict(passiveTomes=[TOMESTAT[s] for s in ps if s in TOMESTAT], weaponTomes=[old["tomes"][s] for s in W[w]["stats"] if s in old["tomes"]],
                 scale=scale, share=share),
        skins=[f"{n} {name(s)}" for s in raw["SkinData"] if char[s["character"]] == n]))

# ---------- challenges
MODS = {}
for k, v in raw.items():
    if k.startswith("ChallengeModifier"):
        for x in v: MODS[f"@{k}:{x['name']}#{x['id']}"] = (k, x)
WIN = {f"@{k}:{x['name']}#{x['id']}": en(x.get("localizedString")) for k, v in raw.items() if k.startswith("ChallengeWin") for x in v}
def modtext(l):
    k, x = MODS[l]; out = []
    if x.get("timeLimitMinutes"): m = x["timeLimitMinutes"]; out.append(f"Time limit {int(m)}:{round(m % 1 * 60):02d}")
    for m in x.get("statModifiers") or []:
        out.append(f"{STAT[m['stat']]} " + ("×" + num(m["modification"]) if m["modifyType"] == "Multiplication" else mod(m)))
    return out
RANK = {"Easy": 0, "Medium": 1, "Hard": 2, "Cooked": 3}
CH = {c["name"]: c for c in raw["ChallengeData"]}; challenges = []
for c in sorted(raw["ChallengeData"], key=lambda c: (["Forest", "Desert", "Graveyard"].index(c["map"]), c.get("tier") or 0, c.get("sortingOrder") or 0)):
    d = modfill(c, en(c["localizedDescription"])).replace("{value}", c.get("targetValueString") or num(c.get("targetValue") or 0))
    challenges.append(dict(name=name(c), slug=slug(c['name'][2:]), icon='challenge/' + c['name'][2:], map=c["map"], tier=(c.get("tier") or 0) + 1, desc=d, difficulty=c["difficulty"], silver=SILVER[c["difficulty"]], mult=c["silverMultiplier"],
        rules=[t for l in c["challengeModifiers"] for t in modtext(l)], win=WIN[c["winCondition"]], needs=c.get("requiresNumChallengesCompleted") or 0, by=c.get("suggestionAuthor") or ""))

# ---------- enemies, maps
BOSS = {"Ent1", "Ent2", "Ent3", "Pharaoh1", "Pharaoh2", "Pharaoh3", "GhostKing"}
def kind(e):
    n = e["enemyName"]
    if n in BOSS: return "Boss"
    if e["name"].startswith("Miniboss_"): return "Miniboss"
    if n.startswith("GhostGrave") or n in ("Bandit", "Bush") or n.startswith("Frog") or n == "GhostInvincible": return "Special"
    return "Special" if e.get("isRunningFromPlayer") else "Normal"
ename = {}
for e in raw["EnemyData"]:
    if e["name"].startswith("_"): continue
    n = text.get(e["enemyName"]); assert n, e["enemyName"]; ename[e["enemyName"]] = n
stages = {s["name"]: s for s in raw["StageData"]}; enemies = []
where = {k: [] for k in ename}
maps = []
for m in sorted((m for m in raw["MapData"] if m["isEnabled"]), key=lambda m: m.get("unlockOrder") or 0):
    st = []
    for i, l in enumerate(m["stages"]):
        s = stages[ref(l)]; t = s["stageTimeline"]; ev = []
        for x in t["events"]:
            ns = t["minibosses"] if x["eTimelineEvent"] == "EMiniBoss" else x["enemies"]; ev.append(dict(min=x["timeMinutes"], sec=x["duration"], type="Miniboss" if x["eTimelineEvent"] == "EMiniBoss" else "Swarm", enemies=[ename[e] for e in ns]))
            for e in ns: where[e].append((name(m), i + 1, ev[-1]["type"]))
        boss = {f"@EnemyData:{e['name']}#{e['id']}": e["enemyName"] for e in raw["EnemyData"]}[t["boss"]] if name(m) != "Graveyard" else "GhostKing"
        where[boss].append((name(m), i + 1, "Boss"))
        st.append(dict(name=name(s), desc=en(s["localizedDescription"]), minutes=t["stageTime"] / 60, start=[ename[e] for e in t["startEnemies"]], events=ev, boss=ename[boss]))
    maps.append(dict(name=name(m), desc=en(m["localizedDescription"]).strip(), quest=qid(m), stages=st, facts=F["interactables"]["maps"][name(m)]["facts"],
        tiers=sorted({c["tier"] for c in challenges if c["map"] == name(m)}),
        music=[x["trackName"] for x in raw["MusicTrack"] if x["category"] == name(m)]))
efacts = {}
for s in F["mechanics"]["enemies"]["special"]:
    for k in s["enemy"].split(", "): efacts.setdefault(k, []).extend(s["facts"])
first = {s["enemy"]: s["earliest_seconds"] for s in F["mechanics"]["enemies"]["table"]}
# The game names attacks only in code. Bandit and Bush have no describing name, so they are left out.
ATTACK = {"BonePillars": "Bone pillars", "CactusProjectile": "Shoots cactus spikes", "Darkness": "Darkness", "DesertPillars": "Stone pillars", "GhostRoot": "Ghost roots", "GhostSpikes": "Ghost spikes",
    "LaserDisco": "Spinning lasers", "LaserTarget": "Aimed laser", "PigMudSplash": "Mud splash", "Root": "Roots", "ScorpionSpikes": "Spikes", "SphereSlam": "Ground slam", "Stone": "Throws stones", "Bandit": None, "Bush": None}
def attack(n):
    return ATTACK[re.sub(r"Contin\w+|Multiple|Pre\w+ive|Hitscan|Circles|Lines?\d?|Single|Close|Attack", "", n)]
for e in raw["EnemyData"]:
    k = e["enemyName"]
    if k not in ename: continue
    inv = e["hp"] >= 2**31 - 1
    enemies.append(dict(name=ename[k], kind=kind(e), icon="enemy/" + e["name"], maps=sorted({w[0] for w in where[k]} | set(re.findall(r"Forest|Desert|Graveyard", e["maps"])), key=["Forest", "Desert", "Graveyard"].index),
        hp=None if inv else e["hp"], damage=None if inv else e["damage"], speed=e["speed"], cost=e["creditCost"] if kind(e) == "Normal" else None, first=round(first[k] if k in first else first[e["name"]]) if kind(e) == "Normal" else None,
        traits=[t for t, v in (("Flies", e.get("isFlying")), ("Poisons you", e.get("isPoison")), ("Runs from you", e.get("isRunningFromPlayer")), ("Cannot be executed", not e["canBeExecuted"]), ("Never elite", not e["canBeElite"] and kind(e) == "Special")) if v],
        attacks=sorted({attack(a["attackName"]) for a in e.get("specialAttacks") or [] if a["attackName"] and attack(a["attackName"])}), when=[list(x) for x in dict.fromkeys(where[k])], facts=efacts.get(k, [])))

# ---------- the rest
I = F["interactables"]; M = F["mechanics"]; P = F["progression"]
OBJICON = json.loads((here / "object_icons.json").read_text())
objects = [dict(name=o["name"], kind=o["kind"], maps=o["maps"], count=o.get("count") or "", effect=o["effect"], facts=o["details"], quests=[]) for o in I["interactables"]]
objects += [dict(name=o["name"], kind="event", maps=o["maps"], count=o.get("count") or "", effect=o.get("effect") or o["details"][0], facts=o["details"][0 if o.get("effect") else 1:], quests=[]) for o in I["map_events"]]
for o in objects: i = OBJICON.get(o["name"], o["name"]); o["icon"] = i[1:] if i[:1] == "@" else i and "object/" + i
stats = [dict(name=s["name"], base=s["base"], cap=s["cap"], facts=s["how"], scale=s["name"] in old["statOrder"]) for s in M["stats"]]
T = lambda l: [x["text"] if isinstance(x, dict) else x for x in l]
E = P["economy"]
shopF = E["shop"]
shop = []
for s in raw["ShopItemData"]:
    n = shopname(s); f = shopF.get(n) or shopF[{"Silver Multiplier": "Silver"}.get(n, n)]
    shop.append(dict(name=n, desc=modfill(s, en(s["localizedDescription"])), prices=f["prices"], gives=f["gives"], facts=T(E["toggler"]) if n == "Toggler" else [], quest=qid(s), icon="shop/" + s["name"]))
skins = [dict(name=f"{char[s['character']]} {name(s)}", label=name(s), character=char[s["character"]], price=s.get("price") or 0, quest=qid(s)) for s in raw["SkinData"]]
hats = [dict(name=name(h), desc=en(h["localizedDescription"]), price=h.get("price") or 0, quest=qid(h)) for h in sorted(raw["HatData"], key=lambda h: h.get("sortingPriority") or 0)]
music = [dict(name=t["trackName"], group={"1": "Forest", "2": "Desert", "3": "Other", "4": "Graveyard"}.get(t["name"][0], "Other"), boss="Boss" in t["name"]) for t in raw["MusicTrack"] if t["isInJukebox"]]
rules = [
    dict(name="How stats add up", facts=T(M["stat_formula"])), dict(name="Your damage", facts=T(M["damage"])), dict(name="Weapons", facts=T(P["weapon_rules"])),
    dict(name="Level-ups", facts=T(E["xp"]) + T(P["offers"])), dict(name="Gold and chests", facts=T(E["gold"]) + T(x for x in E["chests"] if "prices" not in x)),
    dict(name="Silver", facts=T(E["silver"])), dict(name="Shop and unlocks", facts=T(E["shop_rules"]) + T(E["unlocking"])), dict(name="Character ranks", facts=T(E["ranks"])), dict(name="Tiers", facts=T(E["tiers"])),
    dict(name="Enemy strength", facts=T(M["enemies"]["scaling"])), dict(name="Elites", facts=T(M["enemies"]["elites"])), dict(name="Enemy spawns", facts=T(M["enemies"]["spawning"])), dict(name="Final swarm", facts=T(M["enemies"]["ghosts"])),
    dict(name="Powerup drops", facts=T(M["powerup_drops"]))]
status = [dict(name=s["name"], effect=s["effect"], facts=s["details"]) for s in M["status_effects"] if s["name"] != "Charm"]   # Charm is unfinished code, not in the game
powerups = [dict(name=s["name"], effect=s["effect"], duration=s.get("duration"), facts=s["details"]) for s in M["powerups"] + M["pickups"]]
CHAOS = dict(EliteDamage="Damage to Elites", MoveSpeed="Movement Speed", Gold="Gold Gain", XP="XP Gain", PowerupBoost="Powerup Multiplier", Damage="Damage", Size="Size")
tables = dict(luck=P["rarity_table"]["percentByLuck"], chest=next(x["prices"] for x in E["chests"] if "prices" in x),
    chestLuck=[["0%", 75.7, 16.2, 6.5, 1.6], ["50%", 68.5, 18.8, 9.6, 3.1], ["100%", 62.4, 20.4, 12.4, 4.7], ["200%", 52.5, 22.0, 17.1, 8.4]],
    charge=[[STAT[r["stat"]]] + [("+" if r["stat"] in FLAT and r["modifyType"] == "Flat" else "") and "+" + num(float(r[k])) or "+" + pct(float(r[k])) for k in ("common", "uncommon", "rare", "epic", "legendary")] for r in I["charge_shrine_rewards"]],
    chaos=[[CHAOS.get(k) or STAT.get(k) or STAT[k + "Multiplier"], ("+" + num(v)) if k in FLAT - {"JumpHeight", "PickupRange"} else "+" + pct(v)] for k, v in P["chaos_base_values"].items()],
    balance=[[STAT.get(r["stat"], r["stat"]), r["up"].replace("x", "×"), r["down"].replace("x", "×")] for r in I["balance_offers"]])

# ---------- links inside texts: [[type/slug|shown text]]
LINK = {}
def add(kind, names, ok=lambda n: True):
    for n in names:
        if ok(n): LINK.setdefault(n, (kind, slug(n)))
LOOSE = set(json.loads((here / "no_link.json").read_text()))
add("weapon", [w["name"] for w in weapons]); add("tome", [t["name"] for t in tomes]); add("item", [i["name"] for i in items]); add("character", char.values())
add("map", [m["name"] for m in maps]); add("enemy", ename.values()); add("object", [o["name"] for o in objects])
for a, k in json.loads((here / "aliases.json").read_text()).items(): LINK[a] = tuple(k)
def linker(names):
    rx = re.compile(r"(?<![\w'])(" + "|".join(re.escape(n) for n in sorted(names, key=len, reverse=True)) + r")(?!\w)")
    return lambda t, me=None: rx.sub(lambda m: m[0] if LINK[m[1]] == me else f"[[{'/'.join(LINK[m[1]])}|{m[1]}]]", t)
lq = linker(LINK); lf = linker([n for n in LINK if n not in LOOSE])
for q in quests: q["name"] = lq(q["name"]); q["facts"] = [lf(x) for x in q["facts"]]
for q in quests:
    if q["id"] == "calcium": q["facts"] = [x.replace("[[enemy/calciums-dad|Calcium's Dad]]", "Calcium's Dad") for x in q["facts"]]   # it says he does not count
def walk(kind, xs, keys=("effect", "facts", "stacking", "count", "gives")):
    for x in xs:
        me = (kind, slug(x["name"]))
        for k in keys:
            if isinstance(x.get(k), str): x[k] = lf(x[k], me)
            elif x.get(k): x[k] = [lf(t, me) for t in x[k]]
walk("weapon", weapons); walk("tome", tomes); walk("item", items); walk("object", objects); walk("enemy", enemies); walk("map", maps); walk("stat", stats); walk("rule", rules); walk("status", status); walk("powerup", powerups); walk("shop", shop)
walk("character", [dict(c["passive"]) for c in []])
for c in characters:
    p = c["passive"]; me = ("character", slug(c["name"])); p["effect"] = lf(p["effect"], me); p["facts"] = [lf(t, me) for t in p["facts"]]

# Wordings of the first version that changed since: saved builds may still hold them
bare = lambda s: re.sub(r"\[\[[^|\]]+\|([^\]]+)\]\]", r"\1", s)
now = {bare(q["name"]).lower().rstrip(".") for q in quests}; oldquests = []
for label, t in old["quests"]:
    if t.lower().rstrip(".") in now: continue
    hit = [q["id"] for q in quests if label in [n for _, n in q["unlocks"]] and q["type"] not in ("Skins", "Hats")]
    assert len(hit) == 1, (label, t, hit); oldquests.append([t, hit[0]])

data = dict(gameVersion=old["gameVersion"], statOrder=old["statOrder"], tomes=old["tomes"], weapons=weapons, allTomes=tomes, items=items, characters=characters,
    quests=quests, challenges=challenges, maps=maps, objects=objects, enemies=enemies, stats=stats, status=status, powerups=powerups, rules=rules, tables=tables,
    shop=shop, skins=skins, hats=hats, music=music, oldQuests=oldquests)
(root / "src/data.json").write_text(json.dumps(data, ensure_ascii=False, indent=0) + "\n")
print({k: len(v) for k, v in data.items() if isinstance(v, list)}, (root / "src/data.json").stat().st_size)
