"""Save the game's own icons as small lossless WebP files. Runs in the same container as dump.py.
Reads /out/raw.json and /out/names.json, writes /icons/<type>/<name>.webp. Pixel art keeps its size, larger art is shrunk."""
import sys,json,os,re
sys.path.insert(0,'/py'); import UnityPy
from PIL import Image
D='/game/Megabonk_Data/'
raw=json.load(open('/out/raw.json')); names=json.load(open('/out/names.json'))
pid=lambda l:int(l.rsplit('#',1)[1]) if l else None
en=lambda x:x['localizedName']['en']
want={}
char={c['eCharacter']:en(c) for c in raw['CharacterData']}; passive={f"@PassiveData:{p['name']}#{p['id']}":p for p in raw['PassiveData']}
for c in raw['CharacterData']: want['character/'+en(c)]=pid(c['icon']); want['passive/'+en(c)]=pid(passive[c['passive']]['icon'])
for h in raw['HatData']: want['hat/'+en(h)]=pid(h['icon'])
for s in raw['SkinData']: want[f"skin/{char[s['character']]} {en(s)}"]=pid(s['icon'])
for s in raw['ShopItemData']: want['shop/'+s['name']]=pid(s['icon'])
for m in raw['MapData']:
    if m['isEnabled']: want['map/'+en(m)]=pid(m['mapIconBig'])
for c in raw['ChallengeData']: want['challenge/'+c['name'][2:]]=pid(c['icon'])
for i in raw['ItemData']:
    if i['rarity']=='Quest': want['item/'+en(i)]=pid(i['icon'])
byname={v[1]:(f,int(k)) for f in('sharedassets2.assets','sharedassets1.assets') for k,v in names[f].items() if v[0]=='Texture2D'}
MISC=json.load(open('/x/misc_icons.json'))
other={k:byname[n] for k,n in MISC.items() if n in byname}; print('not found',[n for n in MISC.values() if n not in byname])
envs={f:{o.path_id:o for o in UnityPy.load(D+f).objects if o.assets_file.name==f} for f in('sharedassets1.assets','sharedassets2.assets')}
tot=0;big={}
for k,v in {**{k:('sharedassets1.assets',v) for k,v in want.items()},**other}.items():
    im=envs[v[0]][v[1]].read().image.convert('RGBA'); m=128 if k.startswith('map/') else 48
    if max(im.size)>m: big[k]=im.size; im.thumbnail((m,m),Image.NEAREST if max(im.size)%m==0 else Image.LANCZOS)
    p='/icons/'+k.replace('"','')+'.webp'; os.makedirs(os.path.dirname(p),exist_ok=True); im.save(p,lossless=True,quality=100,method=6); tot+=os.path.getsize(p)
print(len(want)+len(other),'icons',tot,'bytes; shrunk',big)
