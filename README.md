# Megabonk Compendium

Find which Megabonk weapons scale with a stat, and which stats a set of weapons share.

**Open it: https://twiplek.github.io/megabonk-compendium/**

- Pick stats or tomes to see every weapon that scales with them.
- Pick weapons to see their combined stats, shared ones first, with the matching tomes.
- Hover a weapon or tome for its stats.
- Search all items by name, effect or rarity in the Items tab.
- Your selection is stored in the URL, so you can bookmark or share it.
- Save builds with a quest, weapons, tomes and a note. They stay in your browser.

It covers all 30 weapons, 23 tomes and 85 items as of Megabonk 1.0.69.

## Updating the data

Edit `src/data.json`, then rebuild the self-contained `index.html` (Python 3, no dependencies):

```bash
python3 build.py
```

## Sources

- The upgrade list of all 30 weapons, read from the installed game's own data files (1.0.69).
- The in-game "Useful stats" panel, which matches those files for the 18 weapons compared. It also lists Attack Speed for every weapon, so that is included for all of them.
- Item names and rarities, read from the same files. Item effects are for one copy, shortened from bonk.wiki.
- [bonk.wiki](https://bonk.wiki/) and its [game data](https://github.com/dgros1995/megabonk_data) for the tome values, quests and icons.

Fonts: Mona Sans and Hubot Sans, under the SIL Open Font License (see `src/fonts`).

Fan-made and not affiliated with the developers of Megabonk. Game art belongs to its developers.
