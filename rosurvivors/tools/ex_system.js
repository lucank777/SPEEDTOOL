const fs=require('fs');
const {bal,evalExpr,resolve}=require('./lib.js');
const SL=fs.readFileSync((process.env.JS_DIR||'./js')+'/soul_linker.js','utf8');
const MN=fs.readFileSync((process.env.JS_DIR||'./js')+'/main.js','utf8');
const OUT=process.env.OUT_DIR||'./data';
function arr(src,marker){
  const i=src.indexOf(marker); if(i<0)return null;
  const s=src.lastIndexOf('[',i); const e=bal(src,s);
  return resolve(evalExpr(src.slice(s,e+1)),src);
}
const sys={};
sys.stats=arr(SL,'{id:"str",name:"STR"');
sys.rarities=arr(SL,'{name:"Común",nameF:"Común"');
sys.jobSlots=arr(SL,'{id:"head_top",name:"Cabeza (arriba)",gear:"head_top"');
sys.metaShop=arr(MN,'{id:"reroll",name:"Reroll deck"');
sys.difficulty=arr(MN,'{key:"count",name:"Número de enemigos"');
sys.mutators=arr(MN,'{key:"bossUp",name:"Jefes más fuertes"');
sys.routeTypes=arr(MN,'{id:"damage",group:"dmg",name:"Daño"');
fs.writeFileSync(OUT+'/system.json',JSON.stringify(sys,null,1));
console.log(Object.entries(sys).map(([k,v])=>k+':'+(Array.isArray(v)?v.length:'null')).join(' '));
// 经验曲线线索
const idx=MN.indexOf('experience')>=0?0:0;
const re=/Math\.pow\(([^)]{0,60})\)/g;let m,cnt=0;
while((m=re.exec(MN))&&cnt<12){ if(/exp|lvl|level/i.test(MN.slice(m.index-120,m.index+60))){console.log('EXP?',MN.slice(m.index-150,m.index+120).replace(/\n/g,' '));cnt++;} }
