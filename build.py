"""Combine src/ (data, icons, template) into one self-contained index.html."""
import base64, json, pathlib, re
root = pathlib.Path(__file__).parent
src = root / "src"
data = json.loads((src / "data.json").read_text())
for w in data["weapons"]:
    unknown = set(w["stats"]) - set(data["statOrder"])
    assert not unknown, (w["name"], unknown)
icons = {p.stem: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()
         for p in sorted((src / "icons").glob("*.png"))}
missing = {x["name"] for x in data["weapons"] + data["allTomes"] + data["items"]} - set(icons)
assert not missing, missing
html = (src / "template.html").read_text()
html = re.sub(r"/\*ICON:(.+?)\*/", lambda m: icons[m[1]], html)
html = re.sub(r"/\*FONT:(.+?)\*/", lambda m: "data:font/woff2;base64,"
              + base64.b64encode((src / "fonts" / f"{m[1]}.woff2").read_bytes()).decode(), html)
html = html.replace("/*DATA*/", json.dumps(data)).replace("/*ICONS*/", json.dumps(icons))
(root / "index.html").write_text(html)
print(len(data["weapons"]), "weapons,", len(data["items"]), "items,", len(icons), "icons,", len(html) // 1024, "KB")
