"""Export enemy and map object models with textures for render_models.mjs. Runs in the same container as dump.py."""
import sys,json,io,base64
sys.path.insert(0,'/py'); import UnityPy
from UnityPy.helpers.MeshHelper import MeshHandler
D='/game/Megabonk_Data/'; A,B='sharedassets1.assets','sharedassets2.assets'
raw=json.load(open('/out/raw.json')); pid=lambda l:int(l.rsplit('#',1)[1]) if l else None
env=UnityPy.load(D+B,D+A); F={f.name:f for f in env.assets}
skip=('minimap','icon','quad','circle','particle','shadow','ring','range','glow','beam','outline','zone')
key=lambda k:k if isinstance(k,str) else k.name
def part(mesh,mat,mtx,only=None):
    h=MeshHandler(mesh); h.process(); tex=None; cols={}
    if mat:
        m=mat.read(); P=m.m_SavedProperties; cols={key(k):[c.r,c.g,c.b,c.a] for k,c in P.m_Colors}
        for k,t in P.m_TexEnvs:
            if t.m_Texture.m_PathID and key(k) in('_AlbedoMap','_MainTex','_BaseMap'): tex=t.m_Texture
    t64=None
    if tex:
        b=io.BytesIO(); im=tex.read().image.convert('RGBA'); im.thumbnail((512,512)); im.save(b,'PNG'); t64=base64.b64encode(b.getvalue()).decode()
    T=h.get_triangles(); T=T if only is None else T[only:only+1]
    return dict(pos=[round(c,4) for v in h.m_Vertices for c in v[:3]],uv=[round(c,4) for v in (h.m_UV0 or []) for c in v[:2]],idx=[i for t in T for f in t for i in f],tex=t64,col=cols.get('_AlbedoColor') or cols.get('_Color'),mtx=mtx)
out=[]
anim={f"#{a['id']}":a for a in raw['AnimatedMeshScriptableObject']}
O={o.path_id:o for o in F[A].objects.values()}
for e in raw['EnemyData']:
    a=anim['#'+e['animation'].rsplit('#',1)[1]]; ms=json.dumps(a).split('"@Mesh:')[1].split('"')[0]
    class R:  # same interface as a PPtr
        read=O[pid(e['material'])].read
    out.append(dict(name='enemy/'+e['name'],parts=[part(O[pid(ms)].read(),R,dict(p=[0,0,0],e=e['rendererRotationOffset']['x']))]))
def comps(go): return [c.component for c in go.m_Component]
def walk(go,chain,parts,root=False):
    tr=None;mf=None;mr=None
    for c in comps(go):
        try: n=c.deref().type.name
        except Exception: continue
        if n in('Transform','RectTransform'): tr=c.read()
        elif n=='MeshFilter': mf=c.read()
        elif n in('MeshRenderer','SkinnedMeshRenderer'): mr=c.read()
    if not go.m_IsActive and not root or any(s in go.m_Name.lower() for s in skip) and not root: return
    p,q,s=tr.m_LocalPosition,tr.m_LocalRotation,tr.m_LocalScale
    chain=chain+[[*( (0,0,0) if root else (p.x,p.y,p.z)),q.x,q.y,q.z,q.w,s.x,s.y,s.z]]
    if mr and mr.m_Enabled:
        mesh=mf.m_Mesh if mf else getattr(mr,'m_Mesh',None)
        if mesh and mesh.m_PathID:
            for i,m in enumerate(mr.m_Materials):
                if m.m_PathID and i<len(mesh.read().m_SubMeshes): parts.append(part(mesh.read(),m,dict(chain=chain),i))
    for c in tr.m_Children: walk(c.read().m_GameObject.read(),chain,parts)
OBJ=json.load(open('/x/objects.json'))
gos={(f,o.peek_name()):o for f in(B,A) for o in F[f].objects.values() if o.type.name=='GameObject' and o.peek_name() in OBJ.values()}
for name,go in OBJ.items():
    o=gos.get((A,go)) or gos.get((B,go)); parts=[]
    if not o: print('no prefab',go); continue
    try: walk(o.read(),[],parts,True)
    except Exception as x: print(go,repr(x)[:120])
    print(name,len(parts),end='; ')
    if parts: out.append(dict(name='object/'+name,parts=parts))
json.dump(out,open('/icons/meshes.json','w')); print(len(out))
