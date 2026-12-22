# Megabonk Stat Finder

Find which Megabonk weapons scale with a stat, and which stats a set of weapons share.

**Open it: https://twiplek.github.io/megabonk-stat-finder/**

- Pick stats or tomes to see every weapon that scales with them.
- Pick weapons to see their combined stats, shared ones first, with the matching tomes.
- Your selection is stored in the URL, so you can bookmark or share a build.

It covers all 30 weapons and 23 tomes as of Megabonk 1.0.69.

## Updating the data

Edit `src/data.json`, then rebuild the self-contained `index.html` (Python 3, no dependencies):

```bash
python3 build.py
```

## Sources

- The in-game "Useful stats" panel, read directly for 18 weapons.
- [bonk.wiki](https://bonk.wiki/) and its [data extracted from the game](https://github.com/dgros1995/megabonk_data), which matched all 18 and supplied the rest, plus the icons.
- Hero Sword is missing from that data. Its stats come from [Bloxodes](https://bloxodes.com/wiki/megabonk/weapons) and [Just Game Guides](https://justgameguides.com/game/megabonk/weapons), which agree.

Fan-made and not affiliated with the developers of Megabonk. Game art belongs to its developers.
