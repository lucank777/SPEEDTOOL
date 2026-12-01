const fs=require('fs');
const {bal,evalExpr,resolve,capName,isCap}=require('./lib.js');
const SRC=fs.readFileSync((process.env.JS_DIR||'./js')+'/soul_linker.js','utf8');
// 找 vO={...} 关卡总表
const idx=SRC.indexOf('vO={prontera:{map:"prt_fild08"');
console.log('idx',idx);
const start=SRC.indexOf('{',idx);
const end=bal(SRC,start);
const body=SRC.slice(start,end+1);
const raw=evalExpr(body);
const st=resolve(raw,SRC);
console.log(Object.keys(st));
fs.writeFileSync('stages_raw.json',JSON.stringify(st,null,1));
console.log(JSON.stringify(st.prontera,null,1).slice(0,1200));
