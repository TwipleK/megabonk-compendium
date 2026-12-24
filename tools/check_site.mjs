// Open the built page in a real browser and test it at phone and desktop width.
// usage: node tools/check_site.mjs   (needs playwright-core; CHROME = path to Chromium)
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
const {chromium}=createRequire(process.cwd()+'/')('playwright-core')
const page0=pathToFileURL(fileURLToPath(new URL('../index.html',import.meta.url))).href
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
let bad=0,n=0;const ok=(name,x,info='')=>{n++;if(!x){bad++;console.log('FAIL',name,info)}}
async function run(size,phone){
 const c=await b.newContext({viewport:size,isMobile:phone,hasTouch:phone}),p=await c.newPage(),L=phone?'phone: ':'desktop: ',$=(f,...a)=>p.evaluate(f,...a)
 p.on('pageerror',e=>ok(L+'script error',false,e.message));p.on('console',m=>m.type()=='error'&&ok(L+'console',false,m.text()))
 const open=async h=>{await p.goto('about:blank');await p.goto(page0+h)}
 const picked=()=>$(()=>[...document.querySelectorAll('#weps [aria-pressed=true]')].map(x=>x.dataset.w))
 // links people saved before this version
 await open('#s=Damage%2CSize&w=Sword%2CAxe&m=any');ok(L+'old link weapons',(await picked()).join()=='Sword,Axe',await picked());ok(L+'old link stats',await $(()=>[...document.querySelectorAll('#statpick [aria-pressed=true]')].map(x=>x.dataset.s).join())=='Damage,Size');ok(L+'old link mode',await $(()=>document.getElementById('any').getAttribute('aria-pressed'))=='true')
 await open("#w=Dragon%27s+Breath");ok(L+'old link with apostrophe',(await picked()).join()=="Dragon's Breath")
 await open('#w=Sword,Nonsense&s=Nope');ok(L+'unknown names ignored',(await picked()).join()=='Sword')
 for(const [h,t] of [['#items','Items'],['#builds','Builds'],['#tomelist','Tomes']]){await open(h);ok(L+'old page '+h,await $(()=>[...document.querySelectorAll('h1')].find(x=>x.offsetParent)?.textContent)==t)}
 // builds saved before this version
 await $(()=>localStorage.setItem('megabonk-builds',JSON.stringify([{id:'a1',quest:'Kill 7,500 enemies',note:'old',w:['Sword','Gone'],t:['Damage Tome'],done:false},{id:'a2',quest:'Complete 100 Quests',note:'',w:[],t:[],done:true}])))
 await open('#builds');ok(L+'old builds shown',await p.locator('.plan').count()==2);ok(L+'old build weapon',await p.locator('.plan').first().locator('[data-n=Sword]').count()==1);ok(L+'quest shows its unlock',await p.locator('.plan').first().locator('a[href="#weapon/revolver"]').count()==1)
 await p.locator('.plan [data-pick=c]').first().click();await p.locator('#pgrid [data-o=Fox]').click();ok(L+'character saved',await $(()=>{const a=JSON.parse(localStorage.getItem('megabonk-builds'));return a[0].c=='Fox'&&a[0].w.join()=='Sword'&&a[0].note=='old'}))
 await p.locator('.plan [data-pick=w]').first().click();ok(L+'fitting weapons marked',await p.locator('#pgrid .fit').count()>3);await p.locator('#pdone').click()
 await p.locator('.plan [data-del]').first().click();ok(L+'delete',await p.locator('.plan').count()==1);await p.locator('#undo').click();ok(L+'undo',await p.locator('.plan').count()==2)
 // new links and Back
 await open('#w=Bow&c=Robinette');ok(L+'character in link',await $(()=>document.getElementById('who').textContent)=='Robinette')
 await p.locator('#links [data-view=characters]').click();await p.locator('a.item[href="#character/vlad"]').click();ok(L+'detail opens',await $(()=>document.getElementById('dname').textContent)=='Vlad')
 await p.locator('#dbody a[href="#weapon/blood-magic"]').first().click();ok(L+'link inside detail',await $(()=>document.getElementById('dname').textContent)=='Blood Magic')
 await p.goBack();ok(L+'back to first detail',await $(()=>document.getElementById('dname').textContent)=='Vlad')
 await p.locator('#dbody a[href="#weapon/blood-magic"]').first().click();await p.locator('#dx').click();await p.waitForTimeout(150);ok(L+'close returns to list',await $(()=>location.hash+document.getElementById('detail').open)=='#charactersfalse',await $(()=>location.hash))
 await p.goBack();await p.waitForTimeout(80);ok(L+'back to weapons keeps the build',(await picked()).join()=='Bow')
 await open('#item/anvil');await p.keyboard.press('Escape');await p.waitForTimeout(100);ok(L+'Escape on a direct link',await $(()=>location.hash+document.getElementById('detail').open)=='#itemsfalse',await $(()=>location.hash))
 await open('');await p.locator('.wt .inf').first().click({force:true});await p.locator('#dbody [data-add]').click();await p.locator('#dx').click();await p.waitForTimeout(150);ok(L+'add from detail',(await picked()).join()=='Flamewalker',await $(()=>location.hash))
 // a weapon added on a detail page must stay, also when the build was in the address or found by search
 const shut=async()=>{await p.locator('#dx').click();await p.waitForTimeout(120)}
 await open('#w=Bow');await p.locator('.wt .inf[href="#weapon/sword"]').click({force:true});await p.locator('#dbody [data-add]').click();await shut();ok(L+'add keeps the old picks',(await picked()).sort().join()=='Bow,Sword',await $(()=>location.hash))
 await open('#w=Bow');await p.locator('#q').fill('katana');await p.locator('#page a[href="#weapon/katana"]').click();await p.locator('#dbody [data-add]').click();await shut();await p.locator('#q').fill('');await p.waitForTimeout(120);ok(L+'add after a search',(await picked()).sort().join()=='Bow,Katana',await $(()=>location.hash))
 ok(L+'cleared search leaves no extra step',await $(()=>document.getElementById('q').value+view)=='weapons');ok(L+'search keeps the focus',await $(()=>document.activeElement.id)=='q')
 await open('#item/anvil');await p.locator('#dbody a[href="#quest/anvil"]').first().click();await shut();ok(L+'one click closes a shared link',await $(()=>location.hash+document.getElementById('detail').open)=='#itemsfalse',await $(()=>location.hash))
 for(const h of ['#w=100%','#find=100%'])await open(h);ok(L+'stray % in the address',await p.locator('#links a').count()==12)
 // the picker is one step for Back
 await open('#builds');await p.locator('.plan [data-pick=t]').first().click();await p.goBack();await p.waitForTimeout(120);ok(L+'Back closes only the picker',await $(()=>location.hash+document.getElementById('pick').open)=='#buildsfalse');ok(L+'focus returns to the build',await $(()=>document.activeElement.dataset.pick)=='t')
 await open('#w=Bow');await p.locator('#who').click();await p.locator('#pgrid [data-o=Fox]').click();await p.waitForTimeout(120);ok(L+'character picked next to the weapons',await $(()=>location.hash)=='#w=Bow&c=Fox',await $(()=>location.hash))
 await p.goForward();await p.waitForTimeout(150);ok(L+'Forward does not lose the character',await $(()=>location.hash)=='#w=Bow&c=Fox',await $(()=>location.hash))
 await open('#characters');await p.locator('a.item[href="#character/fox"]').click();await p.locator('#dx').dblclick({force:true}).catch(()=>{});await p.waitForTimeout(200);ok(L+'double click on close stays here',p.url().endsWith('#characters'),p.url())
 await open('#s=Damage,Size');await p.locator('#any').focus();await p.keyboard.press('Enter');ok(L+'All/Any keeps the focus',await $(()=>document.activeElement.id)=='any')
 await open('#w=Bow');await p.locator('.wt .inf[href="#weapon/axe"]').focus();await p.keyboard.press('Enter');await p.locator('#dbody [data-add]').click();await p.keyboard.press('Escape');await p.waitForTimeout(150);ok(L+'focus returns after adding',await $(()=>document.activeElement.getAttribute('href'))=='#weapon/axe')
 await p.locator('#q').fill('anvil');await p.goBack();await p.waitForTimeout(80);await p.goForward();await p.waitForTimeout(80);ok(L+'result count is read out',/result/.test(await $(()=>document.getElementById('count').textContent)))
 // drawing again keeps focus and open sections
 await open('#stats');await p.locator('#page details summary').first().click();await p.locator('#page a[href="#status/burn"]').click();await shut();ok(L+'sections stay open',await p.locator('#page details[open]').count()==1);ok(L+'focus returns to the list',await $(()=>document.activeElement.getAttribute('href'))=='#status/burn')
 await open('#quests');await p.locator('[data-qt=Items]').click();ok(L+'filter keeps the focus',await $(()=>document.activeElement.dataset.qt)=='Items')
 ok(L+'quest suggestions name the reward',await $(()=>[...document.querySelectorAll('#questlist option')].find(o=>o.value=='Kill 1,000 skeletons')?.textContent)=='Calcium')
 await $(()=>localStorage.setItem('megabonk-builds',JSON.stringify([{id:'a1',quest:'Obtain 40% Difficulty',note:'<b>x</b>',w:[],t:[]}])));await open('#builds');ok(L+'old quest wording still known',await p.locator('.goal a[href="#item/skuleg"]').count()==1)
 await open('#w=Flamewalker')
 // search
 await p.locator('#q').fill('anvil');ok(L+'search finds item first',await $(()=>document.querySelector('#page a.item')?.getAttribute('href'))=='#item/anvil');await p.locator('#q').fill('');await p.waitForTimeout(120);ok(L+'clearing search returns',(await picked()).join()=='Flamewalker')
 const miss=await $(()=>all.filter(e=>!search(title(e)).some(r=>r[1]==e)).map(e=>e.key));ok(L+'search finds every entry by name',!miss.length,miss.slice(0,5))
 for(const h of ['#find=%25','#find=%3Cb%3E','#nothing','#item/none'])await open(h)
 // every list and every detail page
 for(const v of await $(()=>VIEWS.map(v=>v[0]))){await open('#'+v);await p.waitForTimeout(60);const w=await $(()=>document.documentElement.scrollWidth-innerWidth);ok(L+'no sideways scrolling '+v,w<=0,w)}
 await open('#items');const wrong=await $(()=>{const out=[];for(const e of all){detail(e);const d=document.getElementById('detail');if(d.scrollWidth>d.clientWidth+1)out.push('too wide '+e.key);const t=d.innerText;if(/undefined|\bnull\b|NaN|\[\[|\[object/.test(t))out.push('bad text '+e.key);for(const a of d.querySelectorAll('a[href^="#"]')){const [x,y]=a.getAttribute('href').slice(1).split('/');if(!E[x]?.[y])out.push('dead link '+e.key+' '+a.getAttribute('href'))}for(const i of d.querySelectorAll('img'))if(!i.getAttribute('src').startsWith('data:'))out.push('no picture '+e.key)}return out});ok(L+'all detail pages',!wrong.length,wrong.slice(0,8).join('; '))
 const lists=await $(()=>VIEWS.filter(v=>PAGE[v[0]]).flatMap(([v])=>{show(v);return [...document.querySelectorAll('#page img')].filter(i=>!i.getAttribute('src').startsWith('data:')).map(()=>v)}));ok(L+'all list pictures',!lists.length,lists.slice(0,3))
 await open('#w=Bow,Axe,Katana&c=Fox');ok(L+'sources on the page',await p.locator('footer a[href="https://bonk.wiki/"]').isVisible())
 if(phone){const small=await $(()=>{const o=new Set;for(const [v] of VIEWS){show(v);for(const a of document.querySelectorAll('main a,main button,.nav a')){if(!a.offsetParent||a.matches('.ln'))continue;const r=a.getBoundingClientRect();if(r.height<30||r.width<24)o.add(v+' '+a.className+' '+Math.round(r.width)+'x'+Math.round(r.height))}}return [...o]});ok(L+'tap targets',!small.length,small.slice(0,6).join('; '))}
 await c.close()}
await Promise.all([run({width:390,height:844},true),run({width:1360,height:900},false),run({width:320,height:640},true)])
await b.close();console.log(`${n-bad} of ${n} checks passed`);process.exit(bad?1:0)
