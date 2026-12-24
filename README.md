# Megabonk Compendium

Everything in Megabonk 1.0.69 on one page, linked together.

**Open it: https://twiplek.github.io/megabonk-compendium/**

- **Weapons:** pick stats to see every weapon that scales with them, or pick weapons to see what they share.
- **Characters:** all 21 with passive, starting weapon, start stats, how to unlock them, and the weapons and tomes that match.
- **Items, tomes, quests, challenges, maps, enemies, stats, shop, hats and skins:** each entry has its own page with exact numbers and links to what it needs and what it unlocks.
- **Search** covers everything. Press `/` to start.
- **Builds:** save a character, weapons, tomes, a quest and a note. They stay in your browser.
- Every page has its own address, so you can bookmark or share it.

| | | | |
| --- | --- | --- | --- |
| 21 characters | 30 weapons | 23 tomes | 85 items and 2 keys |
| 251 quests | 55 challenges | 3 maps, 7 stages | 51 enemies |
| 22 hats | 133 skins | 8 shop upgrades | 24 songs |

Shrines, chests, secrets, events, powerups, status effects and the formulas behind stats, damage, gold, XP and silver are covered too.

## Build it

`index.html` is one self-contained file. Python 3 is enough, there are no dependencies:

```bash
python3 build.py             # src/ -> index.html
python3 tools/check_data.py  # looks for gaps and broken links
node tools/check_site.mjs    # tests the page in a browser (needs playwright-core and Chromium)
```

`src/data.json` is generated. See [tools/extract](tools/extract/README.md) for how it is read from the game and how to update it for a new version.

## Sources

- The data files and code of the installed game, version 1.0.69: names, numbers, texts, icons, and how things work.
- [bonk.wiki](https://bonk.wiki/) and its [game data](https://github.com/dgros1995/megabonk_data) to compare against, and for the weapon, tome and item icons.

Where the game's own text and its code disagree, the site shows what the code does and quotes the text.

Fonts: Mona Sans and Hubot Sans, under the SIL Open Font License (see `src/fonts`).

Fan-made and not affiliated with the developers of Megabonk. Game art belongs to its developers.
