"""Make the Cpp2IL ISIL listing readable: field names instead of offsets, real numbers, no boilerplate.
usage: readable.py ISIL_DIR CS_DIR GameAssembly.dll OUT_DIR"""
import pathlib,re,struct,sys
isil,cs,ga,out=map(pathlib.Path,sys.argv[1:5])
b=ga.read_bytes(); pe=struct.unpack_from('<I',b,0x3c)[0]; ns=struct.unpack_from('<H',b,pe+6)[0]; oh=struct.unpack_from('<H',b,pe+20)[0]; base=struct.unpack_from('<Q',b,pe+24+24)[0]
sec=[struct.unpack_from('<IIII',b,pe+24+oh+40*i+8) for i in range(ns)]
def mem(a):
    r=a-base
    for vs,va,rs,rp in sec:
        if va<=r<va+min(vs,rs): return b[rp+r-va:rp+r-va+8]
def num(h):
    n=int(h,16)
    if 0x3a000000<=n<0x4a000000 or 0xba000000<=n<0xca000000: return f"{struct.unpack('<f',struct.pack('<I',n))[0]:.6g}f"
    return h
def cmem(m):
    d=mem(int(m[1],16))
    if not d: return m[0]
    f=struct.unpack_from('<f',d)[0]; q=struct.unpack_from('<d',d)[0]
    if f==f and 1e-6<abs(f)<1e10: return f'{f:.6g}f'
    if q==q and 1e-6<abs(q)<1e10: return f'{q:.6g}d'
    return m[0]
info={}
for p in cs.rglob('*.cs'):
    s=p.read_text(errors='replace'); m=re.search(r'(?:class|struct) (\w+)(?:<[^>]*>)?(?: : ([\w.]+))?',s)
    f={}
    for st,ty,n,o in re.findall(r'^\s*(?:public|private|protected|internal)(?: private| protected| internal)?\s+(static |const )?(?:readonly )?([\w.<>\[\], ]+?)\s+([\w<>]+); //Field offset: (0x[0-9A-F]+)',s,re.M):
        if not st: f[int(o,16)]=n
    if m: info.setdefault(m[1],(f,(m[2] or '').split('.')[-1]))
def fields(c,k=0):
    if c not in info or k>6: return {}
    f=dict(fields(info[c][1],k+1)); f.update(info[c][0]); return f
n=0
for p in isil.rglob('*.txt'):
    t=p.read_text(errors='replace'); F=fields(p.stem); L=[f'// {p.stem}  '+' '.join(f'{v}@{k}' for k,v in sorted(F.items()))]
    for name,body in re.findall(r'Method: (.*?)\n.*?ISIL:\n(.*?)(?=\n\nMethod: |\Z)',t,re.S):
        this={'rcx'}; o=[]
        targets=set(re.findall(r'\{(\d+)\}',body))
        for l in body.split('\n'):
            m=re.match(r'\s*(\d+) (.*)',l)
            if not m: continue
            i,s=m[1].lstrip('0'),m[2]
            if re.search(r'initialize_runtime_metadata|class_init_export|ShiftStack|^Move stack:0x\w+, (r|xmm)\w+$|^Move \w+, stack:0x\w+$',s) and i not in targets: continue
            a=re.match(r'Move (\w+), (\w+)$',s)
            s2=re.sub(r'\[(\w+)\+(\d+)\]',lambda x:'this.'+F[int(x[2])] if x[1] in this and int(x[2]) in F else x[0],s)
            s2=re.sub(r'\[0x(18[0-9A-F]{7})\]',cmem,s2); s2=re.sub(r'0x[0-9A-F]{8}\b',lambda x:num(x[0]),s2)
            if a: (this.add if a[2] in this else this.discard)(a[1])
            elif (d:=re.match(r'\w+ (\w+),',s)) and not s.startswith(('Compare','Call','Jump')): this.discard(d[1])
            if s.startswith('Call'): this-={'rcx','rax','rdx'}
            if re.match(r'Move (\w+), \1$',s2) and i not in targets: continue
            o.append((f'{i}: ' if i in targets else '   ')+s2)
        if len(o)>1: L.append(f'\n## {name}\n'+'\n'.join(o))
    q=out/p.relative_to(isil); q.parent.mkdir(parents=True,exist_ok=True); q.write_text('\n'.join(L)); n+=1
print(n,'files')
