const fs=require('fs');
const {bal,evalExpr,resolve}=require('./lib.js');
const SL=fs.readFileSync((process.env.JS_DIR||'./js')+'/soul_linker.js','utf8');
const MN=fs.readFileSync((process.env.JS_DIR||'./js')+'/main.js','utf8');
const MAN=JSON.parse(fs.readFileSync((process.env.JS_DIR||'./js')+'/assets_manifest.json','utf8'));
const OUT=process.env.OUT_DIR||'./data';
fs.mkdirSync(OUT,{recursive:true});

// ---------- 1. helper -> stat 映射 ----------
const helperMap={};
{
  const re=/([A-Za-z_$][\w$]{0,3})=Ka\(\(t,e\)=>t\.(\w+)([+\-*/]?)=([^,]+),t=>([^)]*(?:\([^)]*\))?[^)]*)\)/g;
  let m;
  while((m=re.exec(SL))){
    helperMap[m[1]]={field:m[2],op:m[3]||'+',label:m[5].slice(0,120)};
  }
}
fs.writeFileSync(OUT+'/lib_stat_helpers.json',JSON.stringify(helperMap,null,1));
console.log('helpers',Object.keys(helperMap).length, Object.keys(helperMap).slice(0,20));

function bonusToText(b){
  if(!b||typeof b!=='object')return b;
  if(b.__fn){
    const h=helperMap[b.__fn];
    const arg=(b.__args||[])[0];
    return {fn:b.__fn,stat:h?h.field:null,value:arg,label:h?h.label:null};
  }
  return b;
}

// ---------- 2. 怪物 ----------
const monsters=[];
{
  const re=/(?<![\w$.])Q\(\{/g;let m;
  while((m=re.exec(SL))){
    const s=m.index+2,e=bal(SL,s);
    const v=evalExpr(SL.slice(s,e+1));
    if(v&&!v.__err){ monsters.push(resolve(v,SL)); }
  }
}
monsters.sort((a,b)=>a.level-b.level);
fs.writeFileSync(OUT+'/monsters.json',JSON.stringify(monsters,null,1));

// ---------- 3. 关卡 ----------
let stages={};
{
  const idx=SL.indexOf('vO={prontera:{map:"prt_fild08"');
  const start=SL.indexOf('{',idx);
  const end=bal(SL,start);
  stages=resolve(evalExpr(SL.slice(start,end+1)),SL);
}
fs.writeFileSync(OUT+'/stages.json',JSON.stringify(stages,null,1));

// ---------- 4. 装备 ----------
function splitArgs(s){const out=[];let d=0,inS=null,st=0;for(let i=0;i<s.length;i++){const c=s[i];if(inS){if(c==='\\'){i++;continue;}if(c===inS)inS=null;continue;}if(c==='"'||c==="'"||c==='`'){inS=c;continue;}if('([{'.includes(c))d++;else if(')]}'.includes(c))d--;else if(c===','&&d===0){out.push(s.slice(st,i));st=i+1;}}out.push(s.slice(st));return out.map(x=>x.trim());}
const items=new Map();
function upsert(id,slot,patch){
  const cur=items.get(id)||{id,slot:null,bonuses:[],stats:{},opts:{}};
  if(slot)cur.slot=slot;
  Object.assign(cur,patch);
  items.set(id,cur);
}
for(const fn of ['ae','se','Fo','Vr']){
  const re=new RegExp('(?<![\\w$.])'+fn+'\\(','g');let m;
  while((m=re.exec(SL))){
    const open=m.index+fn.length, close=bal(SL,open);
    const args=splitArgs(SL.slice(open+1,close));
    if(args[0]==='t')continue;
    const id=Number(evalExpr(args[0]));
    if(!id||Number.isNaN(id))continue;
    const slot=evalExpr(args[1]);
    const rec={};
    if(fn==='ae'){ rec.tier=evalExpr(args[2]); const b=evalExpr(args[3]); rec.bonuses=(Array.isArray(b)?b:[]).map(bonusToText); rec.opts=resolve(evalExpr(args[4]),SL)||{}; }
    if(fn==='se'){ rec.tier=evalExpr(args[2]); rec.stats=resolve(evalExpr(args[3]),SL)||{}; rec.opts=resolve(evalExpr(args[4]),SL)||{}; }
    if(fn==='Fo'){ rec.stats=resolve(evalExpr(args[2]),SL)||{}; rec.opts=resolve(evalExpr(args[3]),SL)||{}; rec.source='season'; }
    if(fn==='Vr'){ rec.opts=resolve(evalExpr(args[2]),SL)||{}; rec.starter=true; }
    upsert(id,slot,rec);
  }
}
// 合并清单里的名称/说明
const itemMeta=MAN.items||{};
for(const [id,v] of Object.entries(itemMeta)){
  const num=Number(id);
  const cur=items.get(num)||{id:num,slot:null,bonuses:[],stats:{},opts:{}};
  cur.name=v.name; cur.icon=v.icon; cur.description=v.description; cur.manifestSlots=v.slots;
  items.set(num,cur);
}
const itemsArr=[...items.values()].filter(x=>x.name||Object.keys(x.stats||{}).length||x.bonuses.length);
fs.writeFileSync(OUT+'/items.json',JSON.stringify(itemsArr,null,1));

// ---------- 5. 卡片 ----------
const cards=[];
{
  const re=/de\((\d+),"([a-z0-9_]+)","([a-z_]+)",(\d+),\[([^\]]*)\]\)/g;let m;
  while((m=re.exec(SL))){
    const bonuses=splitArgs(m[5]).filter(Boolean).map(a=>bonusToText(evalExpr(a)));
    const meta=(MAN.cards||{})[m[1]]||{};
    cards.push({id:Number(m[1]),monster:m[2],compound:m[3],tier:Number(m[4]),bonuses,name:meta.name,description:meta.description,image:meta.image});
  }
}
fs.writeFileSync(OUT+'/cards.json',JSON.stringify(cards,null,1));

console.log('monsters',monsters.length,'stages',Object.keys(stages).length,'items',itemsArr.length,'cards',cards.length);
