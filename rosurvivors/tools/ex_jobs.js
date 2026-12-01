const fs=require('fs');
const {bal,evalExpr,resolve}=require('./lib.js');
const SRC=fs.readFileSync((process.env.JS_DIR||'./js')+'/soul_linker.js','utf8');
const OUT=process.env.OUT_DIR||'./data';
function grab(startMarker){
  const i=SRC.indexOf(startMarker);
  if(i<0)return null;
  const s=SRC.indexOf('[',i);
  const e=bal(SRC,s);
  return SRC.slice(s,e+1);
}
const base=grab('[{id:"swordsman",name:"Swordsman"');
const adv=grab('[{id:"knight",base:"swordsman"');
const baseArr=resolve(evalExpr(base),SRC);
const advArr=resolve(evalExpr(adv),SRC);
// 职业树：形如 [{name:"Armas",icon:"sm_bash",desc:"...",talents:[...]}]
const trees=[];
const re=/\[\{name:"[^"]+",icon:"[a-z0-9_]+",desc:"/g;let m;
while((m=re.exec(SRC))){
  const s=m.index, e=bal(SRC,s);
  const body=SRC.slice(s,e+1);
  if(body.length>20000)continue;
  const header=/^\[\{name:"([^"]+)",icon:"([a-z0-9_]+)",desc:"((?:[^"\\]|\\.)*)"/.exec(body);
  if(!header)continue;
  const talents=[];
  const tre=/\bP\((\d+),(\d+),"(?:[^"\\]|\\.)*"/g;let tm;
  while((tm=tre.exec(body))){
    // 取出该 P(...) 的整段
    const ps=tm.index+2;
    const pe=bal(SRC,s+ps);
    const seg=SRC.slice(s+ps,pe+1);
    const strs=[...seg.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>x[1]);
    const names=strs.filter(x=>/^[A-ZÁÉÍÓÚÑ]/.test(x)&&x.length>2&&!/^[a-z0-9_]+$/.test(x));
    const icons=strs.filter(x=>/^[a-z]{1,3}_[a-z0-9_]+$/i.test(x));
    const key=(/^P\(\d+,\d+,"([^"]+)"/.exec(seg)||[])[1];
    const maxRank=(/maxRank:(\d+)/.exec(seg)||[])[1];
    talents.push({key,row:+tm[1],col:+tm[2],name:names[0]||null,icon:icons[0]||null,maxRank:maxRank?+maxRank:null,strings:strs.slice(0,6)});
  }
  trees.push({name:header[1],icon:header[2],desc:header[3],talents});
}
fs.writeFileSync(OUT+'/jobs.json',JSON.stringify({base:baseArr,advanced:advArr,trees},null,1));
console.log('base',baseArr.length,'adv',advArr.length,'trees',trees.length,'talents',trees.reduce((a,t)=>a+t.talents.length,0));
console.log(trees.map(t=>t.name+':'+t.talents.length).join(' | '));
