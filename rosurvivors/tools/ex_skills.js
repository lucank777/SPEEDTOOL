const fs=require('fs');
const {bal,evalExpr}=require('./lib.js');
const SRC=fs.readFileSync((process.env.JS_DIR||'./js')+'/soul_linker.js','utf8');
const OUT=process.env.OUT_DIR||'./data';
function splitArgs(s){const out=[];let d=0,inS=null,st=0;for(let i=0;i<s.length;i++){const c=s[i];if(inS){if(c==='\\'){i++;continue;}if(c===inS)inS=null;continue;}if(c==='"'||c==="'"||c==='`'){inS=c;continue;}if('([{'.includes(c))d++;else if(')]}'.includes(c))d--;else if(c===','&&d===0){out.push(s.slice(st,i));st=i+1;}}out.push(s.slice(st));return out.map(x=>x.trim());}
function strings(txt){const out=[];const re=/"((?:[^"\\]|\\.)*)"/g;let m;while((m=re.exec(txt))){const s=m[1];if(/[a-zA-ZáéíóúñÁÉÍÓÚÑ]/.test(s)&&s.length>3)out.push(s);}return out;}
function pickObj(body){ // 从 fn 体里抓技能参数
  const res={};
  const re=/(?:^|[{,])([a-zA-Z_$][\w$]*):/g;let m;
  while((m=re.exec(body))){
    const key=m[1];const s=m.index+m[0].length;
    let d=0,inS=null,e=s,j=s;
    for(;j<body.length;j++){const c=body[j];if(inS){if(c==='\\'){j++;continue;}if(c===inS)inS=null;continue;}if(c==='"'||c==="'"||c==='`'){inS=c;continue;}if('([{'.includes(c))d++;else if(')]}'.includes(c)){if(d===0)break;d--;}else if(c===','&&d===0)break;}
    const val=body.slice(s,j).trim();
    if(/^(cd|dmg|range|area|radius|hits|cost|cast|delay|duration|secs|mult|count|pierce)$/.test(key)&&val.length<90)res[key]=val;
  }
  return res;
}
const skills=[];
for(const fn of ['Ye','Ct']){
  const re=new RegExp('(?<![\\w$.])'+fn+'\\("','g');let m;
  while((m=re.exec(SRC))){
    const open=m.index+fn.length;
    const close=bal(SRC,open);
    const args=splitArgs(SRC.slice(open+1,close));
    const id=evalExpr(args[0]), name=evalExpr(args[1]);
    if(typeof id!=='string')continue;
    const rec={id,name,kind:fn==='Ye'?'active':'passive'};
    if(fn==='Ye'){rec.icon=evalExpr(args[2]); const descTxt=args[3]||''; rec.desc=strings(descTxt); const body=args[4]||''; rec.params=pickObj(body); rec.bodyLen=body.length;}
    else {rec.icon=evalExpr(args[2]); rec.maxLevel=evalExpr(args[3]); rec.desc=strings(args[4]||'');}
    skills.push(rec);
  }
}
fs.writeFileSync(OUT+'/skills.json',JSON.stringify(skills,null,1));
console.log('skills',skills.length, skills.slice(0,3));
