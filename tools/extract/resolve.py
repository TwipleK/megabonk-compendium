"""Join the dumps: text ids -> English, object links -> names, enum numbers -> enum names. Writes raw.json.

usage: resolve.py OUT_DIR CS_DIR   (OUT_DIR holds the results of dump.py and text.py, CS_DIR the Cpp2IL C# listing)
"""
import json,pathlib,re,sys
out,cs=pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2])
FILES=['sharedassets1.assets','sharedassets2.assets','sharedassets4.assets','level1','level2']
text=json.loads((out/'text.json').read_text()); names=json.loads((out/'names.json').read_text())
dump={f:json.loads((out/f'mb-{f}.json').read_text()) for f in FILES}
ext={f:[pathlib.PurePath(p).name for p in json.loads((out/f'ext-{f}.json').read_text())] for f in FILES}
obj={(f,x['id']):x for f in FILES for x in dump[f]}
src={p.stem:p.read_text() for p in cs.rglob('*.cs')}
enums={}
for n,s in src.items():
    m=re.search(r'public enum '+re.escape(n)+r'\b',s)
    if m: enums[n]={int(v):k for k,v in re.findall(r'(\w+) = (-?\d+)[,;]?',s)}
# field name -> type, per class including base classes
def fields(c,seen=()):
    s=src.get(c)
    if not s or c in seen: return {}
    m=re.search(r'(?:class|struct) '+re.escape(c)+r'(?: : ([\w.]+))?',s)
    f=fields(m[1].split('.')[-1],seen+(c,)) if m and m[1] else {}
    f.update({n:t for t,n in re.findall(r'^\s*(?:public|private|protected)\s+(?:readonly )?([\w.<>\[\], ]+?)\s+(\w+);',s,re.M)})
    return f
FC={}
def flds(c): return FC.setdefault(c,fields(c))
def inner(t): 
    m=re.match(r'(?:List<([\w.]+)>|([\w.]+)\[\])$',t or ''); return (m[1] or m[2]).split('.')[-1] if m else (t or '').split('.')[-1]
def link(f,p):
    if not p['m_PathID']: return None
    g=f if not p['m_FileID'] else ext[f][p['m_FileID']-1]
    if (g,p['m_PathID']) in obj: x=obj[g,p['m_PathID']]; go=names.get(g,{}).get(str(x['go'])); return f"@{x['cls']}:{x['name'] or (go and go[1])}#{x['id']}"
    n=names.get(g,{}).get(str(p['m_PathID'])); return f"@{n[0]}:{n[1]}#{p['m_PathID']}" if n else f"@{g}#{p['m_PathID']}"
def loc(d):
    g=d['m_TableReference']['m_TableCollectionName'].removeprefix('GUID:'); k=str(d['m_TableEntryReference']['m_KeyId'])
    if not g: return None
    t=text.get(g); e=t and t['text'].get(k); return dict(key=f"{t['table']}/{e[0]}",en=e[1]) if e else dict(missing=[g,k])
def conv(f,v,t):
    if isinstance(v,dict):
        if set(v)=={'m_FileID','m_PathID'}: return link(f,v)
        if 'm_TableReference' in v and 'm_TableEntryReference' in v: return loc(v)
        ft=flds(inner(t)); return {k:conv(f,x,ft.get(k)) for k,x in v.items()}
    if isinstance(v,list): return [conv(f,x,inner(t)) for x in v]
    if isinstance(v,int) and not isinstance(v,bool) and inner(t) in enums:
        e=enums[inner(t)]; return e.get(v) or ('|'.join(n for b,n in e.items() if b>0 and v&b) or v)
    return round(v,5) if isinstance(v,float) else v
res={}
for f in FILES:
    for x in dump[f]:
        go=names[f].get(str(x['go'])); ft=flds(x['cls'])
        res.setdefault(x['cls'],[]).append(dict(id=x['id'],file=f,name=x['name'] or (go and go[1]),**{k:conv(f,v,ft.get(k)) for k,v in x['data'].items() if k not in('m_GameObject','m_Enabled','m_Script','m_Name')}))
(out/'raw.json').write_text(json.dumps(res,indent=1,ensure_ascii=False))
print(len(res),'classes',sum(map(len,res.values())),'objects',len(enums),'enums')
