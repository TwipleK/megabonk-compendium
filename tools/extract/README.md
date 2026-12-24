# Reading the game files

These scripts turn an installed copy of Megabonk into `src/data.json` and `src/icons/`. They only read the game. No game file belongs in this repository.

You need Docker (or Python 3.12), [Cpp2IL](https://github.com/SamboyCoding/Cpp2IL), the Python packages `UnityPy` and `TypeTreeGeneratorAPI`, and Node with `playwright-core` and `three` for the 3D pictures.

| Step | Script | Result |
| --- | --- | --- |
| 1 | Cpp2IL on `GameAssembly.dll` | dummy DLLs, class outlines (`cs`), readable machine code (`isil`) |
| 2 | `dump.py FILE AssetStudio` for each asset file | every game object with field names |
| 3 | `text.py`, then `resolve.py` | English text, joined with the objects: `raw.json` |
| 4 | `constants.py`, `readable.py` | numbers and code listings, to look up how something works |
| 5 | `icons.py`; `meshes.py` then `render_models.mjs` | icons; small pictures of enemies and objects from their 3D models |
| 6 | `make_data.py raw.json` | `src/data.json` |
| 7 | `../../build.py`, `../check_data.py`, `../check_site.mjs` | the page, and the checks |

`facts/` holds what the files alone do not say: how items, shrines and formulas work. It was read from the game's code, and a second reader compared it with the code and with bonk.wiki. Every entry has an `evidence` field with the class and method. Points that could not be settled are under `unsure` and are not shown on the site.

`base.json` has the names that old links and saved builds use. Names in it must stay.

## A new game version

Repeat steps 1 to 6. Then compare the new `raw.json` with the old one and read the code again for everything in `facts/` that changed. `check_data.py` has the expected number of entries per category at the top; update them on purpose, not to silence it.
