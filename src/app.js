const D=/*DATA*/,I=/*ICONS*/;
const $=i=>document.getElementById(i),W=D.weapons,by=Object.fromEntries(W.map(w=>[w.name,w])),T=Object.fromEntries(D.allTomes.map(t=>[t.name,t])),CH=Object.fromEntries(D.characters.map(c=>[c.name,c]));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=s=>s.toLowerCase().replace(/'/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// Texts can hold links to other entries: [[item/anvil|Anvil]]
const LK=/\[\[([\w-]+\/[\w-]+)\|([^\]]+)\]\]/g;
const plain=s=>String(s||'').replace(LK,'$2'),rich=s=>esc(s||'').replace(LK,'<a class="ln" href="#$1">$2</a>');

/* ---------- entries: every thing in the game that has its own detail page ---------- */
const TYPES={character:['Characters',D.characters],weapon:['Weapons',W],tome:['Tomes',D.allTomes],item:['Items',D.items],quest:['Quests',D.quests],challenge:['Challenges',D.challenges],map:['Maps',D.maps],object:['Shrines and objects',D.objects],enemy:['Enemies',D.enemies],stat:['Stats',D.stats],status:['Status effects',D.status],powerup:['Powerups and pickups',D.powerups],rule:['How it works',D.rules],shop:['Shop',D.shop],hat:['Hats',D.hats],skin:['Skins',D.skins],music:['Music',D.music]};
const HOME={character:'characters',weapon:'weapons',tome:'tomes',item:'items',quest:'quests',challenge:'challenges',map:'maps',object:'maps',enemy:'enemies',stat:'stats',status:'stats',powerup:'stats',rule:'stats',shop:'shop',hat:'skins',skin:'skins',music:'shop'};
const E={},all=[];
for(const [t,[,l]] of Object.entries(TYPES)){E[t]={};for(const e of l){e.t=t;e.slug??=slug(e.name);e.key=t+'/'+e.slug;E[t][e.slug]=e;all.push(e)}}
const get=(t,n)=>E[t]?.[slug(n)],quest=id=>id&&D.quests.find(q=>q.id==id);
// Two stats have no tome, so they get a drawn icon
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">${p}</svg>`;
const own={'Projectile Bounces':svg('<path d="M2 5l6 13 5-10 4 10 4-7M21 11h-4M21 11v4"/>'),'Crit Damage':svg('<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>')};
const STOME=Object.fromEntries(D.allTomes.map(t=>[t.stat,t.name]));
const img=(n,a='')=>`<img src="${I[n]}" alt="${esc(a)}">`,sic=s=>D.tomes[s]?img(D.tomes[s]):own[s];
const PK={Gold:'ui/Gold',Silver:'ui/Silver'};
function key(e){
 if(e.icon)return e.icon;
 if(['weapon','tome','item'].includes(e.t))return e.name;
 if(e.t=='quest'){const u=e.unlocks[0]&&get(...e.unlocks[0]);return u?key(u):'ui/Quests'}
 if(PK[e.name]&&e.t=='powerup')return PK[e.name];
 if(e.t=='stat')return STOME[e.name]||D.tomes[e.name];
 return `${e.t}/${e.name}`.replace(/"/g,'')}
const pic=e=>{const k=key(e);return I[k]?img(k):e.t=='stat'&&own[e.name]||''};
const title=e=>e.t=='quest'?plain(e.name):e.name,heading=e=>e.t=='quest'&&e.unlocks[0]?`${e.unlocks[0][1]} quest`:title(e);

/* ---------- weapon matcher and the build next to it ---------- */
const VIEWS=[['weapons','Weapons'],['characters','Characters'],['items','Items'],['tomes','Tomes'],['builds','Builds'],['quests','Quests'],['challenges','Challenges'],['maps','Maps'],['enemies','Enemies'],['stats','Stats'],['shop','Shop'],['skins','Skins']];
let S=new Set,B=new Set,C='',mode='all',seen=false,view='',found='',qtype='All',dirty=false,drawn='';
const tog=(s,x)=>s.has(x)?s.delete(x):s.add(x);
function readBuild(h){const p=new URLSearchParams(h),l=k=>(p.get(k)||'').split(',');
 S=new Set(l('s').filter(x=>D.statOrder.includes(x)));B=new Set(l('w').filter(x=>by[x]));C=CH[p.get('c')]?p.get('c'):'';mode=p.get('m')=='any'?'any':'all'}
function buildHash(){const p=new URLSearchParams;if(S.size)p.set('s',[...S]);if(B.size)p.set('w',[...B]);if(C)p.set('c',C);if(mode=='any')p.set('m','any');return p.size?'#'+p:''}
// Full match: has every stat that all picked weapons share
function fits(w){const b=[...B].map(n=>by[n].stats);return b.length>0&&!B.has(w.name)&&D.statOrder.every(s=>w.stats.includes(s)||!b.every(x=>x.includes(s)))}
function draw(){
 $('all').setAttribute('aria-pressed',mode=='all');$('any').setAttribute('aria-pressed',mode=='any');
 $('statpick').innerHTML=D.statOrder.map(s=>`<button class="stat" data-s="${s}" aria-pressed="${S.has(s)}" data-n="${D.tomes[s]||''}">${sic(s)}<span>${s}</span></button>`).join('');
 const sel=[...S],m=W.filter(w=>!sel.length||(mode=='all'?sel.every(s=>w.stats.includes(s)):sel.some(s=>w.stats.includes(s))));
 $('mode').classList.toggle('off',S.size<2);
 if(view=='weapons')say(`${m.length} weapons`);
 $('weps').innerHTML=m.map(w=>`<div class="wt"><button class="wep${fits(w)?' fit':''}" data-w="${w.name}" aria-pressed="${B.has(w.name)}" data-n="${w.name}" aria-description="${fits(w)?'Full match. ':''}${w.stats.join(', ')}">${img(w.name)}<span>${w.name}</span></button><a class="inf" href="#${w.key}" aria-label="About ${w.name}">i</a></div>`).join('')||'<p class="empty">No matches</p>';
 const b=[...B];let h=`<div class="bhead"><h2>Your build</h2>${b.length||C?'<span class="acts"><button class="link" id="save">Save</button><button class="link" id="clear">Clear</button></span>':''}</div>`;
 h+=`<button class="who1" id="who">${C?`${img('character/'+C)}<b>${C}</b>`:'<span class="slot">+</span>Character'}</button>`;
 if(!b.length)h+='<p class="empty">Pick weapons</p>';
 else{
  h+=`<div class="picked">${b.map(n=>`<button data-w="${n}" data-n="${n}" aria-label="Remove ${n}">${img(n)}</button>`).join('')}</div>`;
  h+=D.statOrder.map(s=>[s,b.filter(n=>by[n].stats.includes(s))]).filter(x=>x[1].length).sort((x,y)=>y[1].length-x[1].length)
   .map(([s,u])=>`<div class="row${u.length==b.length?' full':''}" title="${D.tomes[s]||'No tome'}">${sic(s)}<b>${s}</b><span class="who">${u.length<b.length&&u.length<4?u.map(n=>img(n,n)).join(''):''}</span><span class="n">${u.length}/${b.length}</span></div>`).join('')}
 $('build').innerHTML=h;jump();
 if(view=='weapons'&&!$('detail').open)setHash(buildHash())}
const say=t=>{if($('count').textContent!=t)$('count').textContent=t};
const jump=()=>{$('jump').hidden=seen||!B.size||view!='weapons';$('jump').textContent=`Your build (${B.size})`};

/* ---------- lists ---------- */
const chip=(t,n,l)=>{const e=get(t,n);return e?`<a class="chip" href="#${e.key}"${t=='weapon'||t=='tome'?` data-n="${esc(e.name)}"`:''}>${pic(e)}<span>${esc(l||title(e))}</span></a>`:''};
const chips=(t,l)=>`<div class="chips">${l.map(n=>chip(t,n)).join('')}</div>`;
const list=l=>l?.length?`<ul class="facts">${l.map(x=>`<li>${rich(x)}</li>`).join('')}</ul>`:'';
const mins=m=>`${Math.floor(m)}:${String(Math.round(m%1*60)).padStart(2,'0')}`,many=(n,w)=>`${n} ${w}${n==1?'':'s'}`;
const line={ // second line on a card
 character:e=>`${e.weapon}, ${e.passive.name}. ${plain(e.passive.effect)}`,weapon:e=>e.desc,tome:e=>e.name=='Chaos Tome'?'A random stat':`${e.stat} ${e.perLevel}`,item:e=>plain(e.effect),
 quest:e=>e.unlocks.length?'Unlocks '+e.unlocks.map(u=>u[1]).join(', '):'Gives silver only',challenge:e=>`${e.map} tier ${e.tier}. ${e.desc||e.rules.join(', ')}`,map:e=>e.desc,object:e=>plain(e.effect),
 enemy:e=>[e.kind=='Normal'?e.maps.join(', '):e.kind,e.hp?`${e.hp.toLocaleString('en')} HP`:'2,147,483,647 HP'].filter(Boolean).join(', '),
 stat:e=>`Starts at ${e.base}`,status:e=>plain(e.effect),powerup:e=>plain(e.effect),rule:e=>plain(e.facts[0]),shop:e=>e.desc,hat:e=>e.desc,skin:e=>plain(quest(e.quest)?.name)||'From the start',music:e=>`${e.group} music`};
const card=e=>`<a class="panel item${pic(e)?'':' bare'}" href="#${e.key}">${pic(e)}<div><b>${esc(title(e))}</b><span>${esc(line[e.t](e))}</span></div></a>`;
const cards=l=>`<div class="items">${l.map(card).join('')}</div>`;
const tile=(e,l,s='')=>`<a class="wep tl" href="#${e.key}">${pic(e)}<span>${esc(l||e.name)}</span>${s?`<em>${esc(s)}</em>`:''}</a>`;
const head=(h,x='')=>`<div class="head"><h1>${h}</h1>${x}</div>`,sec=(h,x,c='')=>`<section><h2 class="${c}">${h}</h2>${x}</section>`;
const groups=(l,k,f,c=()=>'')=>[...new Set(l.map(k))].map(g=>sec(g,f(l.filter(e=>k(e)==g)),c(g))).join('');
const table=(h,r)=>`<div class="scroll"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map((c,i)=>i?`<td>${c}</td>`:`<th>${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
// A stage as a line in time: minibosses above, swarms below
const stage=(m,s,i)=>`<div class="stage"><div class="shead"><h3>${m.stages.length>1?`${i+1}. `:''}${s.name}</h3><span>${mins(s.minutes)}</span></div><div class="time">
${s.events.map(v=>`<div class="ev ${v.type}" style="left:${v.min/s.minutes*100}%;width:${Math.max(1.2,v.sec/60/s.minutes*100)}%" title="${mins(v.min)} ${v.type}">${v.type=='Swarm'?`<small>${mins(v.min)}</small>`:''}<span>${v.enemies.map(n=>`<a href="#${get('enemy',n).key}" aria-label="${mins(v.min)} ${v.type}: ${esc(n)}">${pic(get('enemy',n))}</a>`).join('')}</span>${v.type=='Swarm'?'':`<small>${mins(v.min)}</small>`}</div>`).join('')}</div>
<div class="sfoot">${chip('enemy',s.boss,'Boss: '+s.boss)}</div></div>`;
const KO=['Normal','Miniboss','Boss'];
const PAGE={
 characters:()=>head('Characters')+cards(D.characters),
 items:()=>head('Items')+groups(D.items,e=>e.rarity=='Quest'?'Quest items':e.rarity,cards,g=>g),
 tomes:()=>head('Tomes')+`<div class="items">${D.allTomes.map(t=>`<a class="panel tome" href="#${t.key}">${img(t.name)}<b>${t.name}</b><span>${t.perLevel.replace(' per minute','/min')}</span></a>`).join('')}</div>`,
 quests:()=>{const ty=['All',...new Set(D.quests.map(q=>q.type))],l=D.quests.filter(q=>qtype=='All'||q.type==qtype);
  return head('Quests',`<div class="tray wrap" role="group" aria-label="Quest type">${ty.map(t=>`<button class="tab" data-qt="${t}" aria-pressed="${t==qtype}">${t}</button>`).join('')}</div>`)+groups(l,e=>e.type,cards)},
 challenges:()=>head('Challenges')+groups(D.challenges,e=>`${e.map}, tier ${e.tier}`,cards),
 maps:()=>head('Maps')+D.maps.map(m=>`<section class="map"><a class="mhead" href="#${m.key}">${pic(m)}<div><h2>${m.name}</h2><p>${esc(m.desc)}</p></div></a><div class="panel stages">${m.stages.map((s,i)=>stage(m,s,i)).join('')}</div></section>`).join('')
  +sec('Shrines',cards(D.objects.filter(o=>o.kind=='shrine')))+sec('Chests, pots and more',cards(D.objects.filter(o=>['chest','container','machine','merchant','portal'].includes(o.kind))))+sec('Secrets and quest finds',cards(D.objects.filter(o=>['quest','secret'].includes(o.kind))))+(D.objects.some(o=>o.kind=='event')?sec('Events and hazards',cards(D.objects.filter(o=>o.kind=='event'))):''),
 enemies:()=>head('Enemies')+['Forest','Desert','Graveyard'].map(m=>sec(m,`<div class="panel weps">${D.enemies.filter(e=>e.kind!='Special'&&e.maps.includes(m)).sort((a,b)=>KO.indexOf(a.kind)-KO.indexOf(b.kind)||(a.kind=='Boss'?a.when[0][1]-b.when[0][1]:a.hp-b.hp)).map(e=>tile(e,'',e.kind=='Normal'?`${e.hp} HP`:e.kind)).join('')}</div>`)).join('')+sec('Special',`<div class="panel weps">${D.enemies.filter(e=>e.kind=='Special').map(e=>tile(e,'',e.hp?`${e.hp.toLocaleString('en')} HP`:'2,147,483,647 HP')).join('')}</div>`),
 stats:()=>{const g=l=>`<div class="items stl">${l.map(card).join('')}</div>`,f=x=>/^Enemy|^Elite/.test(x.name)||['Difficulty','Chest price'].includes(x.name);
  return head('Stats')+g(D.stats.filter(x=>pic(x)&&!f(x)))+sec('More player stats',g(D.stats.filter(x=>!pic(x)&&!f(x))))+sec('Enemies and the map',g(D.stats.filter(f)))+sec('How it works',D.rules.map(r=>`<details class="panel rule" id="r-${r.slug}"><summary>${r.name}</summary>${list(r.facts)}${extra(r)}</details>`).join(''))+sec('Powerups and pickups',cards(D.powerups))+sec('Status effects',cards(D.status))},
 shop:()=>head('Shop')+cards(D.shop)+groups(D.music,e=>e.group=='Other'?'Other music':`${e.group} music`,l=>`<ul class="panel songs">${l.map(m=>`<li>${esc(m.name)}${m.boss?'<span>Boss</span>':''}</li>`).join('')}</ul>`),
 skins:()=>head('Hats and skins')+sec('Hats',`<div class="panel weps">${D.hats.map(e=>tile(e)).join('')}</div>`)+D.characters.map(c=>sec(c.name,`<div class="panel weps">${c.skins.map(s=>tile(get('skin',s),get('skin',s).label)).join('')}</div>`)).join('')};
const luckTable=()=>table(['Luck','Common','Uncommon','Rare','Epic','Legendary'],Object.entries(D.tables.luck).map(([l,v])=>[l,...Object.values(v).map(x=>x.toFixed(1)+'%')])),chestTable=()=>table(['Luck','Common','Rare','Epic','Legendary'],D.tables.chestLuck.map(([l,...v])=>[l,...v.map(x=>x.toFixed(1)+'%')]));
function extra(r){
 if(r.name=='Level-ups')return '<h3>Rarity by Luck</h3>'+luckTable();
 if(r.name=='Gold and chests')return '<h3>Chest price</h3>'+table(['Chests bought','Gold'],Object.entries(D.tables.chest).map(([n,g])=>[n,g.toLocaleString('en')]));
 return ''}

/* ---------- detail pages ---------- */
const REV={};// who mentions what
for(const e of all){const s=JSON.stringify([e.name,e.effect,e.facts,e.stacking,e.passive]);for(const m of s.matchAll(LK))if(m[1]!=e.key)(REV[m[1]]??=new Set).add(e)}
const refs=(e,f)=>[...REV[e.key]||[]].filter(f);
const block=(h,x)=>x?`<h3>${h}</h3>${x}`:'';
const grid=r=>`<dl class="grid">${r.filter(x=>x&&x[1]!=null&&x[1]!=='').map(([k,v,n])=>`<div><dt>${k}</dt><dd>${v}${n?`<small${/^-/.test(n)?' class="neg"':''}>${n}</small>`:''}</dd></div>`).join('')}</dl>`;
const howto=e=>{if(e.rarity=='Quest')return '';const q=quest(e.quest);return block('How to unlock',(q?`<a class="panel item" href="#${q.key}"><img src="${I['ui/Quests']}" alt=""><div><b>${esc(title(q))}</b><span>${q.difficulty} quest, gives ${q.silver} silver</span></div></a>`:'<p>Available from the start.</p>')+(e.price?`<p class="cost">${img('ui/Silver')}Costs ${e.price} silver${q?' once the quest is done':''}</p>`:''))};
const BODY={
 character:e=>`<p class="lead">${esc(e.desc)}</p>${block('Starts with',chips('weapon',[e.weapon]))}<h3>Passive: ${esc(e.passive.name)}</h3><div class="with">${img('passive/'+e.name)}<p>${rich(e.passive.effect)}</p></div>${list(e.passive.facts)}${block('Start stats',grid(e.start.map(([s,v,t])=>[`<a class="ln" href="#stat/${slug(s)}">${s}</a>`,t||v,t?v:'']))+'<p class="hint">Everything else starts at the normal value.</p>')}
  ${Object.entries(e.fit.scale).map(([s,l])=>block(`Weapons that use ${s}`,chips('weapon',l))).join('')}${block(`Weapons that scale like ${e.weapon}`,chips('weapon',e.fit.share))}${e.fit.passiveTomes.length?block('Tomes for the passive',chips('tome',e.fit.passiveTomes)):''}${block(`Tomes for ${e.weapon}`,chips('tome',e.fit.weaponTomes))}
  <p class="act"><button class="btn" data-plan="${esc(e.name)}">Start a build</button></p>${howto(e)}${e.visible?`<p>Shows up in the character list after ${e.visible} quests.</p>`:''}${block('Skins',chips('skin',e.skins))}`,
 weapon:e=>`<p class="lead">${esc(e.desc)}</p>${e.effect?`<p>${rich(e.effect)}</p>`:''}${list(e.facts)}<p><button class="btn" data-add="${esc(e.name)}">${B.has(e.name)?'Remove from build':'Add to build'}</button></p>${block('At level 1',grid(e.base))}${block('Upgrades',grid(e.upgrades.map(([s,v])=>[s,v]))+'<p class="hint">Values are for a Common upgrade. Legendary gives twice as much.</p>')}${block('Tomes that help',chips('tome',D.statOrder.filter(s=>e.stats.includes(s)&&D.tomes[s]).map(s=>D.tomes[s])))}${block('Characters',chips('character',D.characters.filter(c=>c.weapon==e.name||Object.values(c.fit.scale).flat().includes(e.name)).map(c=>c.name)))}${howto(e)}`,
 tome:e=>{const w=W.filter(w=>w.stats.includes(e.stat));return `${e.name=='Chaos Tome'?'<p class="lead">Raises a random stat each time.</p>'+block('What it can roll',table(['Stat','Base value'],D.tables.chaos)):grid([['Per level',e.perLevel],['Stat',get('stat',e.stat)?`<a class="ln" href="#stat/${slug(e.stat)}">${e.stat}</a>`:e.stat]])}${list(e.facts)}${w.length?block(w.length==W.length?'Weapons':'Weapons that scale with it',w.length==W.length?'<p>Every weapon scales with it.</p>':chips('weapon',w.map(x=>x.name))):''}${block('Characters',chips('character',D.characters.filter(c=>c.fit.passiveTomes.includes(e.name)||c.fit.weaponTomes.includes(e.name)&&w.length<W.length).map(c=>c.name)))}${howto(e)}`},
 item:e=>`<p class="lead">${rich(e.effect)}</p>${list(e.facts)}${block('More copies',e.stacking&&e.rarity!='Quest'?`<p>${rich(e.stacking)}</p>`:'')}${/\dn\b|\bn\b/.test(plain([e.stacking,...e.facts].join(' ')))?'<p class="hint">n is how many copies you have.</p>':''}${block('Text in the game',e.text?`<p class="quote">${esc(e.text)}</p>`:'')}${howto(e)}`,
 quest:e=>`${heading(e)!=title(e)||/\[\[/.test(e.name)?`<p class="lead">${rich(e.name)}</p>`:''}${list(e.facts)}${block('Unlocks',e.unlocks.length?`<div class="chips">${e.unlocks.map(u=>chip(...u)).join('')}</div>`:'<p>Only silver.</p>')}${grid([['Difficulty',e.difficulty],['Silver',e.silver]])}`,
 challenge:e=>`${e.desc?`<p class="lead">${esc(e.desc)}</p>`:''}${list(e.rules)}${grid([['Map',`<a class="ln" href="#map/${slug(e.map)}">${e.map}</a>`],['Tier',e.tier],['To win',e.win],['Difficulty',e.difficulty],['Silver for the first win',e.silver],['Silver in the run',e.mult+'×']])}${e.needs?`<p>Opens after ${many(e.needs,'challenge')} on this map and tier.</p>`:''}${e.by?`<p class="hint">Idea by ${esc(e.by)}</p>`:''}`,
 map:e=>`<p class="lead">${esc(e.desc)}</p>${list(e.facts)}${block('Stages',`<div class="stages">${e.stages.map((s,i)=>stage(e,s,i)).join('')}</div>`)}${block('Enemies',chips('enemy',D.enemies.filter(x=>x.maps.includes(e.name)).map(x=>x.name)))}${block('Shrines and objects',chips('object',D.objects.filter(x=>x.maps.includes(e.name)).map(x=>x.name)))}${block('Challenges',`<div class="chips">${D.challenges.filter(c=>c.map==e.name).map(c=>`<a class="chip" href="#${c.key}">${pic(c)}<span>${esc(c.name)} ${c.tier}</span></a>`).join('')}</div>`)}${howto(e)}${block('Music',`<p>${e.music.map(esc).join(', ')}</p>`)}`,
 object:e=>`<p class="lead">${rich(e.effect)}</p>${list(e.facts)}${e.name=='Charge Shrine'?block('Possible rewards',table(['Stat','Common','Uncommon','Rare','Epic','Legendary'],D.tables.charge))+block('Rarity by Luck',luckTable()):''}${e.name=='Chest'?block('Item rarity by Luck',chestTable())+block('Price',table(['Chests bought','Gold'],Object.entries(D.tables.chest).map(([n,g])=>[n,g.toLocaleString('en')]))):''}${e.name=='Shrine of Balance'?block('Possible trades',table(['Stat','Better','Worse'],D.tables.balance)):''}${grid([['Maps',e.maps.map(m=>`<a class="ln" href="#map/${slug(m)}">${m}</a>`).join(', ')],['How many',rich(e.count)]])}`,
 enemy:e=>`${grid([['HP',e.hp?e.hp.toLocaleString('en'):'2,147,483,647'],['Damage',e.damage??'Kills at once'],['Speed',e.speed],['First appears',e.first==null?null:e.first<1?'From the start':'After '+mins(e.first/60)],['Spawn cost',e.cost]])}<p class="hint">Base values. They grow with time, stage, tier and Difficulty.</p>${e.traits.length?list(e.traits):''}${list(e.facts)}${block('Special attacks',e.attacks.length?`<p>${e.attacks.map(esc).join(', ')}</p>`:'')}${block('Where',e.maps.length?`<div class="chips">${e.maps.map(m=>chip('map',m)).join('')}</div>`:'')}${list(where(e))}`,
 stat:e=>`${grid([['Starts at',e.base],['Limit',e.cap]])}${list(e.facts)}${e.name=='Luck'?block('Upgrades and shrines',luckTable())+block('Items from chests',chestTable()):''}${block('Tome',STOME[e.name]?chips('tome',[STOME[e.name]]):'')}${e.scale?block('Weapons',W.every(w=>w.stats.includes(e.name))?'<p>Every weapon scales with it.</p>':chips('weapon',W.filter(w=>w.stats.includes(e.name)).map(w=>w.name))):''}${block('Items',(l=>l.length?chips('item',l):'')(D.items.filter(i=>i.stats.includes(e.name)).map(i=>i.name)))}${block('Characters',(l=>l.length?chips('character',l):'')(D.characters.filter(c=>c.passive.stats.includes(e.name)||c.start.some(s=>s[0]==e.name&&!s[1].startsWith('-'))).map(c=>c.name)))}`,
 status:e=>`<p class="lead">${rich(e.effect)}</p>${list(e.facts)}`,powerup:e=>`<p class="lead">${rich(e.effect)}</p>${grid([['Lasts',e.duration]])}${list(e.facts)}`,rule:e=>list(e.facts)+extra(e),
 shop:e=>`<p class="lead">${esc(e.desc)}</p>${e.prices.length>1?`<p>${rich(e.gives)}</p>`:''}${list(e.facts)}${block('Price in silver',table(['Level','Price','Total'],e.prices.map((p,i)=>[i+1,p,e.prices.slice(0,i+1).reduce((a,b)=>a+b).toLocaleString('en')])))}${howto(e)}${e.name=='Tome Slots'||e.name=='Weapon Slots'?`<p class="act">The second slot needs its own quest: ${rich(quest(e.name=='Tome Slots'?'tomeSlots2':'weaponSlots2').name)}.</p>`:''}`,
 hat:e=>`<p class="lead">${esc(e.desc)}</p>${howto(e)}`,skin:e=>`<div class="chips">${chip('character',e.character)}</div>${howto(e)}`,music:e=>`<p>${e.group} music${e.boss?', boss fight':''}. You can pick it with the <a class="ln" href="#shop/boombox">Boombox</a>.</p>`};
const where=e=>Object.entries(e.when.reduce((o,[m,s,t])=>((o[`${t} on ${m}`]??=new Set).add(s),o),{})).map(([k,s])=>{const l=[...s].sort();return get('map',k.split(' on ')[1]).stages.length<2?k:`${k}, stage${l.length>1?'s':''} ${l.join(', ').replace(/, (\d)$/,' and $1')}`});
const SUB={character:()=>'Character',weapon:()=>'Weapon',tome:()=>'Tome',item:e=>`<span class="${e.rarity}">${e.rarity}</span> item`,quest:()=>'Quest',challenge:e=>`Challenge, ${e.map} tier ${e.tier}`,map:()=>'Map',object:e=>({shrine:'Shrine',quest:'Quest find',secret:'Secret',event:'Event'}[e.kind]||'Map object'),enemy:e=>e.kind=='Normal'?'Enemy':e.kind=='Special'?'Special enemy':e.kind,stat:()=>'Stat',status:()=>'Status effect',powerup:e=>e.duration?'Powerup':'Pickup',rule:()=>'How it works',shop:()=>'Shop',hat:()=>'Hat',skin:e=>`${e.character} skin`,music:()=>'Music'};
function detail(e){
 const q=e.t=='quest'?[]:refs(e,x=>x.t=='quest'),o=refs(e,x=>x.t!='quest'),skins=q.filter(x=>x.type=='Skins'&&e.t!='character'),rest=q.filter(x=>!skins.includes(x)&&x.id!=e.quest);
 $('dbody').innerHTML=`<div class="dhead"><div class="dt">${pic(e)}<div><h2 id="dname" tabindex="-1">${esc(heading(e))}</h2><span>${SUB[e.t](e)}</span></div></div><button class="x" id="dx" aria-label="Close">×</button></div><div class="dmain">${BODY[e.t](e)}
 ${block('Quests that need it',rest.length?cards(rest.slice(0,40)):'')}${skins.length?`<details class="more"><summary>${many(skins.length,'skin quest')}</summary>${cards(skins)}</details>`:''}${block('Also mentioned by',o.length?`<div class="chips">${o.map(x=>chip(x.t,x.slug)).join('')}</div>`:'')}</div>`;
 hide();const d=$('detail');if(!d.open){opener=spot(document.activeElement);d.showModal()}d.scrollTop=0;$('dname').focus({preventScroll:true});document.title=`${heading(e)} - Megabonk Compendium`}

/* ---------- search: every word must appear; names count more than texts ---------- */
const norm=s=>plain(s).toLowerCase().replace(/’/g,"'");
for(const e of all){e.nm=norm(e.name);e.hay=norm([e.name,TYPES[e.t][0],line[e.t](e),e.desc,e.text,e.rarity,e.stacking,e.kind,e.map,e.by,...(e.tags||[]),...(e.stats||[]),...(e.facts||[]),...(e.rules||[]),...(e.traits||[]),...(e.maps||[]),...(e.passive?[...e.passive.facts,e.passive.name]:[])].filter(Boolean).join(' '))}
function search(q){const w=norm(q).split(/\s+/).filter(Boolean),full=w.join(' ');
 return all.filter(e=>w.every(x=>e.hay.includes(x))).map(e=>[e.nm==full?0:e.nm.startsWith(full)?1:(' '+e.nm).includes(' '+full)?2:w.every(x=>e.nm.includes(x))?3:4,e]).sort((a,b)=>a[0]-b[0])}
const open=new Set;
function results(){const r=search(found),g={};for(const [s,e] of r)(g[e.t]??=[s,[]])[1].push(e);
 const n=r.length;return `<div class="head"><h1>${n?many(n,'result'):'Nothing found'}</h1></div>`+(n?Object.entries(g).sort((a,b)=>a[1][0]-b[1][0]).map(([t,[,l]])=>sec(TYPES[t][0],cards(open.has(t)?l:l.slice(0,6))+(l.length>6&&!open.has(t)?`<button class="link all" data-all="${t}">Show all ${l.length}</button>`:''))).join(''):'<p class="empty">Try fewer or shorter words.</p>')}

/* ---------- which page is open: the address decides, so Back and links work ---------- */
const setHash=h=>{try{history.replaceState(history.state,'',h||location.pathname+location.search)}catch{}};
let base='';
const spot=a=>{if(!a||a==document.body||a.closest('dialog'))return '';const k=['data-view','data-qt','data-s','data-w','data-pick','href'].find(k=>a.hasAttribute(k)),b=a.closest('[id]');return k&&b&&b!=a?`#${b.id} [${k}="${CSS.escape(a.getAttribute(k))}"]`:''};
function show(v){const f=spot(document.activeElement);view=v;
 $('v-weapons').hidden=v!='weapons';$('v-builds').hidden=v!='builds';$('page').hidden=v=='weapons'||v=='builds';
 $('links').innerHTML=VIEWS.map(([k,l])=>`<a href="${k=='weapons'?buildHash()||'#':'#'+k}" data-view="${k}"${k==v?' aria-current="page"':''}>${l}</a>`).join('');
 const a=$('links').querySelector('[aria-current]');if(a)$('links').scrollLeft=a.offsetLeft-$('links').clientWidth/2+a.offsetWidth/2;
 if(v=='weapons')draw();else if(v=='builds')plans();else{const k=[v,found,v=='quests'&&qtype,...open].join('|');if(k!=drawn){drawn=k;$('page').innerHTML=v=='search'?results():PAGE[v]()}}
 if(v!='weapons')say(v=='search'?$('page').querySelector('h1').textContent:'');
 if(f&&document.activeElement==document.body)document.querySelector(f)?.focus({preventScroll:true});
 jump()}
function route(first){
 const h=location.hash.slice(1),mine=history.state;if(first&&!mine)history.replaceState({},'');
 const e=E[h.split('/')[0]]?.[h.split('/')[1]];
 if(e){if(!view){base=HOME[e.t]=='weapons'?'':'#'+HOME[e.t];show(HOME[e.t])}detail(e);return}
 const from=$('detail').open&&opener;if($('detail').open)$('detail').close();document.title='Megabonk Compendium';base=location.hash;
 const v=h=='tomelist'?'tomes':h.startsWith('find=')?'search':VIEWS.some(x=>x[0]==h)?h:'weapons';
 // A build changed on a detail page wins over the older address, but not over a pasted link
 if(v=='weapons'){if((first||h||view!='weapons')&&!(dirty&&mine))readBuild(h);dirty=false}
 if(v=='search'){found=new URLSearchParams(h).get('find')||'';if($('q').value.trim()!=found)$('q').value=found}else{found='';$('q').value=''}
 const same=v==view;show(v);if(!same&&!first)scrollTo(0,history.state?.y||0);
 if(from&&(document.activeElement==document.body||$('detail').contains(document.activeElement)))document.querySelector(from)?.focus({preventScroll:true})}
const go=(h,s)=>{const y=scrollY;history.replaceState({...history.state,y},'');history.pushState(s||{},'',h||location.pathname+location.search);route()};
const leave=()=>{if(location.hash.includes('/')&&!location.hash.includes('='))setHash(base);route()};
const closeDetail=()=>{if(after)return;const n=history.state?.depth;if(n){after=leave;history.go(-n)}else leave()};
let after=null,opener='';// what to do once the browser has gone back
addEventListener('popstate',()=>{if($('pick').open)$('pick').close();else if(!after&&history.state?.pick)return history.back();if(after){const f=after;after=null;f()}else route()});
document.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return;
 const a=e.target.closest('a[href^="#"]');
 if(a){e.preventDefault();
  if(a.id=='jump'){$('build').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});return}
  const h=a.getAttribute('href');if(h.includes('/'))go(h,{depth:(history.state?.depth||0)+1});
  else{if(a.dataset.view&&a.dataset.view==view)scrollTo({top:0});else go(a.dataset.view=='weapons'?buildHash():h)}
  return}
 const t=e.target.closest('button');if(!t)return;const {s,w,qt,add,plan}=t.dataset,box=t.closest('#statpick,#weps');
 if(t.id=='dx')return closeDetail();
 if(qt){qtype=qt;show('quests');return}
 if(t.dataset.all){const n=t.parentNode.querySelectorAll('.item').length,k=t.dataset.all;open.add(k);show('search');document.querySelectorAll(`#page a[href^="#${k}/"]`)[n]?.focus({preventScroll:true});return}
 if(add){tog(B,add);t.textContent=B.has(add)?'Remove from build':'Add to build';dirty=true;draw();return}
 if(plan){addPlan([CH[plan].weapon],plan);return}
 if(t.id=='who'){choose({live:true},'c');return}
 if(s)tog(S,s);else if(w)tog(B,w);else if(t.id=='save'){addPlan([...B],C);return}else if(t.id=='clear'){B.clear();C=''}else if(t.id=='all'||t.id=='any')mode=t.id;else return;
 draw();if(!box&&(w||t.id=='clear'))(w&&document.querySelector('#build .picked button')||$('who')).focus({preventScroll:true});if(box)box.querySelector(s?`[data-s="${s}"]`:`[data-w="${CSS.escape(w)}"]`)?.focus({preventScroll:true})});
$('detail').addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
$('detail').addEventListener('click',e=>{if(e.target==$('detail'))closeDetail()});
new IntersectionObserver(([e])=>{seen=e.isIntersecting;jump()},{rootMargin:'0px 0px -80px'}).observe($('build'));
function find(){const q=$('q').value.trim();if(after)return;open.clear();
 if(!q){if(view=='search'){if(history.state?.find){after=()=>{const v=$('q').value;route();if(v){$('q').value=v;find()}};history.back()}else{setHash('');route()}}return}
 if(view!='search')go('#find='+encodeURIComponent(q),{find:true});else{setHash('#find='+encodeURIComponent(q));route()}scrollTo(0,0)}
$('q').addEventListener('input',find);
document.addEventListener('keydown',e=>{if(e.key=='/'&&!e.target.closest('input,textarea,dialog')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('q').focus()}else if(e.key=='Escape'&&document.activeElement==$('q')&&$('q').value){$('q').value='';$('q').dispatchEvent(new Event('input'))}else if(e.key=='Enter'&&e.target==$('q')&&view=='search')$('q').blur()});
$('note').innerHTML=`<p>Data: read from the files and code of the installed game, version ${D.gameVersion}, and compared with <a class="ln" href="https://bonk.wiki/">bonk.wiki</a> and its <a class="ln" href="https://github.com/dgros1995/megabonk_data">game data</a>, which also gave the weapon, tome and item icons.</p>Fan-made, not affiliated. Art belongs to the game's developers.`;

/* ---------- saved builds: in this browser only ---------- */
const KEY='megabonk-builds';
const load=()=>{try{const a=JSON.parse(localStorage.getItem(KEY));return Array.isArray(a)?a.filter(p=>p&&p.id).map(p=>({id:String(p.id),quest:String(p.quest||''),note:String(p.note||''),c:CH[p.c]?p.c:'',w:(p.w||[]).filter(n=>by[n]),t:(p.t||[]).filter(n=>T[n]),done:!!p.done})):[]}catch{return[]}};
let P=load(),pick=null,gone=null,timer;
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch{alert('Your browser blocked saving.')}};
const slots=(p,k,l)=>`<button class="slots" data-pick="${k}" aria-label="${l}: ${p[k].join(', ')||'none'}">${p[k].map(n=>`<span class="slot" data-n="${n}">${img(n)}</span>`).join('')}${p[k].length?'':`<span class="slot">+</span>${l}`}</button>`;
const qkey=s=>norm(s).trim().replace(/\.$/,''),QT=Object.fromEntries([...D.quests.map(q=>[qkey(q.name),q]),...D.oldQuests.map(([t,id])=>[qkey(t),quest(id)])]);
const goal=p=>{const q=QT[qkey(p.quest)];return q?.unlocks.length?`<div class="chips goal">${q.unlocks.map(u=>chip(...u)).join('')}</div>`:''};
function plans(){$('plans').innerHTML=[...P].sort((a,b)=>a.done-b.done).map(p=>`<div class="panel plan${p.done?' done':''}" data-id="${esc(p.id)}"><div class="ptop"><input type="checkbox" aria-label="Done" ${p.done?'checked':''}><input class="field" data-f="quest" list="questlist" placeholder="Quest" aria-label="Quest" value="${esc(p.quest)}"><button class="x" data-del aria-label="Delete build">×</button></div>${goal(p)}<button class="slots" data-pick="c" aria-label="Character: ${p.c||'none'}"><span class="slot">${p.c?img('character/'+p.c):'+'}</span>${p.c||'Character'}</button>${slots(p,'w','Weapons')}${slots(p,'t','Tomes')}<textarea class="field" data-f="note" rows="2" placeholder="Note" aria-label="Note">${esc(p.note)}</textarea></div>`).join('')||'<p class="empty">No builds yet</p>'}
function addPlan(w=[],c=''){const p={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),quest:'',note:'',c,w,t:[],done:false};P.unshift(p);store();if($('detail').open)$('detail').close();go('#builds');scrollTo(0,0);plans();document.querySelector(`[data-id="${p.id}"] [data-f=quest]`).focus()}
const LABEL={w:'Weapons',t:'Tomes',c:'Character'};
function choose(p,k){pick={id:p.id,live:p.live,k};$('ptitle').textContent=LABEL[k];grid2();history.pushState({...history.state,pick:true},'');$('pick').showModal()}
const cur=()=>pick.live?{c:C,w:[...B],t:[]}:P.find(x=>x.id==pick.id);
// Green marks: weapons and tomes that fit the build's character
function grid2(){const p=cur(),k=pick.k,f=CH[p.c]?.fit,good=f?k=='w'?[...Object.values(f.scale).flat(),...f.share,CH[p.c].weapon]:[...f.passiveTomes,...p.w.length?[]:f.weaponTomes]:[];
 $('pgrid').innerHTML=(k=='w'?W:k=='t'?D.allTomes:D.characters).map(o=>{const n=k=='t'?p.w.filter(x=>by[x].stats.includes(o.stat)).length:0,on=k=='c'?p.c==o.name:p[k].includes(o.name);return `<button class="wep${good.includes(o.name)&&!on?' fit':''}" data-o="${o.name}"${k=='c'?'':` data-n="${o.name}"`} aria-pressed="${on}"${good.includes(o.name)?` aria-description="Fits ${p.c}"`:''}>${n?`<small>${n}/${p.w.length}</small>`:''}${pic(o)}<span>${k=='t'?o.stat:o.name}</span></button>`}).join('')}
$('v-builds').addEventListener('click',e=>{
 if(e.target.id=='new')return addPlan();
 const c=e.target.closest('[data-id]');if(!c||e.target.closest('a'))return;const p=P.find(x=>x.id==c.dataset.id),k=e.target.closest('[data-pick]');
 if(k)choose(p,k.dataset.pick);
 else if(e.target.closest('[data-del]')){gone=[P.indexOf(p),p];P.splice(gone[0],1);store();plans();$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,8000)}});
$('v-builds').addEventListener('input',e=>{const c=e.target.closest('[data-id]');if(!c)return;const p=P.find(x=>x.id==c.dataset.id);
 if(e.target.type=='checkbox'){p.done=e.target.checked;store();plans()}else{p[e.target.dataset.f]=e.target.value;store()}});
$('v-builds').addEventListener('change',e=>{if(e.target.dataset.f!='quest')return;const c=e.target.closest('[data-id]'),p=P.find(x=>x.id==c.dataset.id);c.querySelector('.goal')?.remove();e.target.parentNode.insertAdjacentHTML('afterend',goal(p))});
$('undo').addEventListener('click',()=>{P.splice(gone[0],0,gone[1]);store();plans();$('toast').hidden=true});
$('pick').addEventListener('click',e=>{if(e.target==$('pick')||e.target.id=='pdone')return $('pick').close();
 const o=e.target.closest('[data-o]');if(!o)return;const n=o.dataset.o;
 if(pick.k=='c'){if(pick.live)C=C==n?'':n;else{const p=cur();p.c=p.c==n?'':n;store()}return $('pick').close()}
 const a=cur()[pick.k],i=a.indexOf(n);i<0?a.push(n):a.splice(i,1);store();grid2();$('pgrid').querySelector(`[data-o="${CSS.escape(n)}"]`).focus({preventScroll:true})});
$('pick').addEventListener('close',()=>{const end=()=>{hide();if(pick.live){draw();$('who').focus();return}plans();document.querySelector(`[data-id="${pick.id}"] [data-pick=${pick.k}]`)?.focus()};if(history.state?.pick){after=end;history.back()}else end()});
addEventListener('storage',e=>{if(e.key==KEY&&!$('pick').open){P=load();plans()}});
$('questlist').innerHTML=D.quests.map(q=>`<option value="${esc(title(q))}">${esc(q.unlocks.map(u=>u[1]).join(', '))}</option>`).join('');

/* ---------- hover card: a weapon's stats, or what a tome gives per level ---------- */
const SH={'Damage':'Dmg','Attack Speed':'Atk spd','Projectile Count':'Proj','Size':'Size','Duration':'Dur','Projectile Speed':'Proj spd','Projectile Bounces':'Bounce','Crit Chance':'Crit','Crit Damage':'Crit dmg','Knockback':'Knock'};
const tip=$('tip');function hide(){tip.hidden=true}
function hint(e){
 const el=e.target.closest?.('[data-n]'),n=el?.dataset.n;
 if(!n)return hide();
 tip.innerHTML=by[n]?D.statOrder.filter(s=>by[n].stats.includes(s)).map(s=>`<span>${sic(s)}${SH[s]}</span>`).join(''):`<span>${img(n)}${n}</span><em>${T[n].perLevel}</em>`;
 (el.closest('dialog')||document.body).append(tip);tip.hidden=false;
 const a=el.getBoundingClientRect(),t=tip.getBoundingClientRect();
 const x=Math.max(8,Math.min(a.left+a.width/2-t.width/2,document.documentElement.clientWidth-t.width-8)),up=a.top-t.height-8;
 tip.style.left=x+'px';tip.style.top=(up<64?a.bottom+8:up)+'px'}
document.addEventListener('pointerover',e=>{if(e.pointerType!='touch')hint(e)});
document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))hint(e)});
document.addEventListener('focusout',hide);document.documentElement.addEventListener('pointerleave',hide);addEventListener('scroll',hide,true);
route(true);if(history.state?.pick)history.back();
