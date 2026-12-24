"""Combine src/ (data, icons, fonts, page) into one self-contained index.html."""
import base64, json, pathlib, re
root = pathlib.Path(__file__).parent
src = root / "src"
read = lambda f: (src / f).read_text()
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
data = json.loads(read("data.json"))
# Icons in src/icons are named after the thing they show; the ones in subfolders get the folder as a prefix.
icons = {p.relative_to(src / "icons").with_suffix("").as_posix(): f"data:image/{p.suffix[1:]};base64," + b64(p)
         for p in sorted((src / "icons").rglob("*.*"))}
compact = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
html = read("template.html").replace("/*CSS*/", read("style.css")).replace("/*JS*/", read("app.js"))
html = re.sub(r"/\*ICON:(.+?)\*/", lambda m: icons[m[1]], html)
html = re.sub(r"/\*FONT:(.+?)\*/", lambda m: "data:font/woff2;base64," + b64(src / "fonts" / f"{m[1]}.woff2"), html)
html = html.replace("/*DATA*/", compact(data)).replace("/*ICONS*/", compact(icons))
(root / "index.html").write_text(html)
print(", ".join(f"{len(v)} {k}" for k, v in data.items() if isinstance(v, list)) + f", {len(icons)} icons, {len(html) // 1024} KB")
