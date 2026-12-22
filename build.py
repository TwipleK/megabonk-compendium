"""Combine src/ (data, icons, template) into one self-contained index.html."""
import base64, json, pathlib
root = pathlib.Path(__file__).parent
src = root / "src"
data = json.loads((src / "data.json").read_text())
for w in data["weapons"]:
    unknown = set(w["stats"]) - set(data["statOrder"])
    assert not unknown, (w["name"], unknown)
icons = {p.stem: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()
         for p in sorted((src / "icons").glob("*.png"))}
html = (src / "template.html").read_text()
html = html.replace("/*DATA*/", json.dumps(data)).replace("/*ICONS*/", json.dumps(icons))
(root / "index.html").write_text(html)
print(len(data["weapons"]), "weapons,", len(icons), "icons,", len(html) // 1024, "KB")
