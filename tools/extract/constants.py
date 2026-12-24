"""Read the numbers a class sets in its constructor: field name -> value. usage: constants.py ISIL_DIR CS_DIR OUT.json"""
import json,pathlib,re,struct,sys
isil,cs,out=map(pathlib.Path,sys.argv[1:4])
res={}
for p in sorted(isil.rglob('*.txt')):
    t=p.read_text(errors='replace'); m=re.search(r'Method: System\.Void \.ctor\(.*?\n.*?ISIL:\n(.*?)(?:\n\n|\Z)',t,re.S)
    c=cs/p.relative_to(isil).with_suffix('.cs')
    if not m or not c.exists(): continue
    f={int(o,16):(ty,n) for ty,n,o in re.findall(r'^\s*(?:public|private|protected|internal)\s+(?:readonly )?([\w.<>\[\], ]+?)\s+(\w+); //Field offset: (0x[0-9A-F]+)',c.read_text(),re.M)}
    r={};regs={};this={'rcx'}
    for line in m[1].split('\n'):
        a=re.search(r'Move (.+?), (.+)$',line)
        if not a: continue
        dst,v=a[1],a[2].strip()
        if v in regs: v=regs[v]
        d=re.match(r'\[(r\w+)\+(\d+)\]$',dst); d=d if d and d[1] in this else None
        if not d:
            if re.match(r'\w+$',dst):
                regs[dst]=v
                if a[2].strip() in this: this.add(dst)
                else: this.discard(dst)
            continue
        off=int(d[2]); 
        if not re.match(r'^-?(0x[0-9A-Fa-f]+|\d+)$',v): 
            if off in f: r[f[off][1]]='?'+v
            continue
        n=int(v,0)
        def val(ty,n):
            if ty=='float': return round(struct.unpack('<f',struct.pack('<I',n&0xffffffff))[0],6)
            return bool(n) if ty=='bool' else n
        if off in f: r[f[off][1]]=val(f[off][0],n)
        if n>0xffffffff and off+4 in f and off in f: r[f[off][1]]=val(f[off][0],n&0xffffffff); r[f[off+4][1]]=val(f[off+4][0],n>>32)
    if r: res[p.stem]=r
out.write_text(json.dumps(res,indent=1)); print(len(res),'classes with constants')
