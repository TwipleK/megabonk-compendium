// Render the exported models to small transparent portraits.
// usage: node render_models.mjs meshes.json three.module.js OUT_DIR size   (needs playwright-core and Chromium)
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {dirname,extname,basename} from 'node:path'
import {createRequire} from 'node:module'
const {chromium}=createRequire(process.cwd()+'/')('playwright-core')
const [,,meshes,three,out,size='64']=process.argv
const srv=createServer((q,r)=>{const n=basename(q.url);if(q.url=='/')return r.setHeader('content-type','text/html').end('<body></body>');if(q.url=='/m.json')return r.end(readFileSync(meshes));r.setHeader('content-type',extname(n)=='.js'?'text/javascript':'text/plain');try{r.end(readFileSync(dirname(three)+'/'+n))}catch{r.statusCode=404;r.end()}}).listen(0)
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto(`http://localhost:${srv.address().port}/`)
const res=await p.evaluate(async size=>{
 const T=await import('/three.module.js'),M=await(await fetch('/m.json')).json(),R=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});R.setSize(size,size,false);const o={}
 for(const m of M){
  const q=new T.Group,s=new T.Scene
  for(const a of m.parts){
   const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(a.pos),3));if(a.uv.length)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(a.uv),2));g.setIndex(a.idx);g.computeVertexNormals()
   const t=a.tex&&await new T.TextureLoader().loadAsync('data:image/png;base64,'+a.tex);if(t){t.colorSpace=T.SRGBColorSpace;t.magFilter=t.minFilter=T.NearestFilter;t.wrapS=t.wrapT=T.RepeatWrapping}
   const mat=new T.MeshLambertMaterial({map:t,alphaTest:.3,side:T.DoubleSide});if(a.col)mat.color.setRGB(...a.col.slice(0,3),T.SRGBColorSpace)
   const mesh=new T.Mesh(g,mat),w=new T.Matrix4
   if(a.mtx.chain)for(const c of a.mtx.chain)w.multiply(new T.Matrix4().compose(new T.Vector3(...c.slice(0,3)),new T.Quaternion(...c.slice(3,7)),new T.Vector3(...c.slice(7))));else w.makeRotationX(a.mtx.e*Math.PI/180)
   mesh.matrixAutoUpdate=false;mesh.matrix.copy(new T.Matrix4().makeScale(-1,1,1).multiply(w)) // Unity is left-handed
   if(a.mtx.e!==undefined)mesh.matrix.copy(new T.Matrix4().makeRotationX(a.mtx.e*Math.PI/180).multiply(new T.Matrix4().makeScale(-1,1,1)))
   q.add(mesh)}
  q.rotation.y=m.name.startsWith('object')?.55+(({Moai:Math.PI,'Shady Guy':Math.PI,'Greed Shrine':0})[m.name.slice(7)]??0):-.45;if(m.name.startsWith('object'))q.rotation.x=.25
  s.add(q,new T.AmbientLight(0xffffff,2.1));const l=new T.DirectionalLight(0xffffff,2.2);l.position.set(-1,2,3);s.add(l)
  q.updateMatrixWorld(true);const bx=new T.Box3().setFromObject(q,true)
  const c=bx.getCenter(new T.Vector3),d=bx.getSize(new T.Vector3),h=Math.max(d.x,d.y)/2*1.04,k=new T.OrthographicCamera(-h,h,h,-h,.01,d.z*10+50);k.position.set(c.x,c.y,c.z+d.z*3+10);k.lookAt(c);R.render(s,k)
  o[m.name]=R.domElement.toDataURL('image/webp',1).split(',')[1]
 }return o},+size)
mkdirSync(out,{recursive:true});for(const[n,d]of Object.entries(res))(mkdirSync(dirname(`${out}/${n}`),{recursive:true}),writeFileSync(`${out}/${n}.webp`,Buffer.from(d,'base64')))
const sheet=await b.newPage({viewport:{width:1100,height:700}});await sheet.setContent('<body style="background:#151515;color:#ccc;font:11px sans-serif;display:flex;flex-wrap:wrap;gap:6px">'+Object.entries(res).map(([n,d])=>`<div style="width:100px;text-align:center"><img style="image-rendering:pixelated;width:96px" src="data:image/webp;base64,${d}"><br>${n}</div>`).join(''));await sheet.screenshot({path:out+'/../sheet.png',fullPage:true})
console.log(Object.keys(res).length,'portraits');await b.close();srv.close()
