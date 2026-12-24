"""Read the English text tables and the names of all assets. Runs in the same container as dump.py."""
import sys,json
sys.path.insert(0,'/py'); import UnityPy
D='/game/Megabonk_Data/'; L=D+'StreamingAssets/aa/StandaloneWindows64/'
shared={};tables={}
for f in ('localization-assets-shared_assets_all','localization-string-tables-english(en)_assets_all'):
    for o in UnityPy.load(L+f+'.bundle').objects:
        if o.type.name!='MonoBehaviour': continue
        t=o.read_typetree(); n=t.get('m_Name','')
        if 'm_Entries' in t: shared[n.removesuffix(' Shared Data')]=(t['m_TableCollectionNameGuidString'],{e['m_Id']:e['m_Key'] for e in t['m_Entries']})
        elif 'm_TableData' in t: tables[n.rsplit('_',1)[0]]={e['m_Id']:e['m_Localized'] for e in t['m_TableData']}
# A string table can be named differently from its key table (Challenges / ChallengesForest), so match by ids
for n,(g,ks) in shared.items():
    if n not in tables:
        best=max(tables,key=lambda t:len(set(tables[t])&set(ks)))
        if set(tables[best])&set(ks): tables[n]=tables[best]
json.dump({g:dict(table=n,text={str(i):[k,tables.get(n,{}).get(i)] for i,k in ks.items()}) for n,(g,ks) in shared.items()},open('/out/text.json','w'))
names={}
for fn in ('sharedassets0.assets','sharedassets1.assets','sharedassets2.assets','sharedassets4.assets','level1','level2','globalgamemanagers.assets'):
    r=names[fn]={}
    for o in UnityPy.load(D+fn).objects:
        if o.assets_file.name!=fn: continue
        try: n=o.peek_name()
        except Exception: n=None
        if o.type.name in('MonoBehaviour','Transform','RectTransform'): continue
        r[o.path_id]=[o.type.name,n]
json.dump(names,open('/out/names.json','w'))
print(len(shared),'text tables',{k:len(v) for k,v in names.items()})
