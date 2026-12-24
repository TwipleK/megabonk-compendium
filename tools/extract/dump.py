"""Dump every Assembly-CSharp MonoBehaviour/ScriptableObject in one asset file, with field names."""
import signal,sys,json,os,faulthandler; faulthandler.enable()
sys.path.insert(0,'/py')
import UnityPy
from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator
from UnityPy.helpers.TypeTreeNode import TypeTreeNode
from collections import Counter
fn=sys.argv[1]; backend=sys.argv[2]; D='/game/Megabonk_Data/'
gen=TypeTreeGenerator('2023.2.22f1',backend); gen.load_local_dll_folder('/cpp/dll')
env=UnityPy.load(D+fn,D+'globalgamemanagers.assets')
out=[];err=Counter();cnt=Counter();trees={}
PRIM={'int','SInt32','UInt32','unsigned int','SInt64','UInt64','float','double','bool','UInt8','SInt8','char','string','SInt16','UInt16','short','long long','FileSize','Type*'}
from collections import Counter as _C
empties=_C(); lefts=_C()
def N(l,t,n,m=0,ch=()):
    x=TypeTreeNode(l,t,n,0,0,m_MetaFlag=m); x.m_Children=list(ch); return x
def S(l,n): return N(l,'string',n,0x4000,[N(l+1,'Array','Array',0x4000,[N(l+2,'int','size'),N(l+2,'char','data')])])
def fix(n):
    l=n.m_Level+1
    if n.m_Type=='LocalizedString' and not n.m_Children:
        n.m_Children=[N(l,'TableReference','m_TableReference',0,[S(l+1,'m_TableCollectionName')]),
          N(l,'TableEntryReference','m_TableEntryReference',0,[N(l+1,'SInt64','m_KeyId'),S(l+1,'m_Key')]),
          N(l,'int','m_FallbackState'),N(l,'bool','m_WaitForCompletion',0x4000),
          N(l,'vector','m_LocalVariables',0,[N(l+1,'Array','Array',0,[N(l+2,'int','size'),N(l+2,'SInt64','data')])])]
    elif not n.m_Children and n.m_Type not in PRIM: empties[(n.m_Type,n.m_Name)]+=1
    for c in n.m_Children: fix(c)
    return n
def tree(full):
    if full not in trees:
        try: trees[full]=fix(gen.get_nodes_up('Assembly-CSharp',full))
        except Exception as e: trees[full]=None; err['tree '+full+repr(e)[:60]]+=1
    return trees[full]
for o in env.objects:
    if o.assets_file.name!=fn or o.type.name!='MonoBehaviour': continue
    try: h=o.parse_monobehaviour_head(); s=h.m_Script.read()
    except Exception as e: err['head '+repr(e)[:80]]+=1; continue
    if s.m_AssemblyName.replace('.dll','')!='Assembly-CSharp': continue
    c=s.m_ClassName; cnt[c]+=1
    t=tree((s.m_Namespace+'.' if s.m_Namespace else '')+c)
    if t is None: continue
    import time; T=time.time(); signal.alarm(8); print("..",c,h.m_Name,o.byte_size,file=sys.stderr,flush=True)
    try: out.append(dict(cls=c,id=o.path_id,name=h.m_Name,go=h.m_GameObject.m_PathID,data=o.read_typetree(t,check_read=False))); left=o.byte_size-(o.reader.Position-o.byte_start); lefts[(c,left)]+=1
    except Exception as e: err[c+' '+repr(e)[:80]]+=1
json.dump(out,open(f'/out/mb-{fn}.json','w'),default=str)
json.dump([e.path for e in next(iter(f for f in env.assets if f.name==fn)).externals],open(f'/out/ext-{fn}.json','w'))
print(fn,backend,sum(cnt.values()),'objects, read',len(out),'classes',len(cnt)); print(' empty',empties.most_common(40)); print(' unread',[x for x in lefts.items() if x[0][1] not in(0,8)][:30]); print(' err',err.most_common(8))
