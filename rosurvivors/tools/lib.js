const fs=require('fs');
const META=new WeakMap();
let CTX='';
function build(name,args){
  const meta={fn:name,args:args||[]};
  const f=function(...a){return build(name, a.map(short));};
  f.toJSON=function(){return {__fn:meta.fn,__args:meta.args};};
  const p=new Proxy(f,{get(t,k){if(k in t)return t[k];if(typeof k==='symbol')return undefined;if(k==='then')return undefined;if(k==='toString')return ()=>name;return build(name+'.'+String(k));}});
  META.set(p,meta);META.set(f,meta);
  return p;
}
function short(v){if(typeof v==='function')return '[fn]';if(v&&typeof v==='object'){try{return JSON.parse(JSON.stringify(v));}catch(e){return '[obj]';}}return v;}
const real={Math,JSON,Object,Array,String,Number,Boolean,Date,isNaN,parseInt,parseFloat,Map,Set,Promise};
function makeEnv(){return new Proxy(real,{has(){return true;},get(t,k){if(k in t)return t[k];if(typeof k==='symbol')return undefined;if(k==='globalThis')return t;return build(String(k));}});}
function bal(t,i){let d=0,inS=null;for(let j=i;j<t.length;j++){const c=t[j];if(inS){if(c==='\\'){j++;continue;}if(c===inS)inS=null;continue;}if(c==='"'||c==="'"||c==='`'){inS=c;continue;}if(c==='{'||c==='['||c==='(')d++;else if(c==='}'||c===']'||c===')' ){d--;if(d===0)return j;}}return -1;}
function evalExpr(body){try{return new Function('env','with(env){return ('+body+');}')(makeEnv());}catch(e){return {__err:e.message};}}
function isCap(v){return typeof v==='function'&&META.has(v);}
function capName(v){return META.get(v).fn;}
function resolveIdent(name,src){ // 在源码中找 const NAME=字面量
  const re=new RegExp('(?:const|let|var)\\s+'+name.replace(/[$]/g,'\\$')+'\\s*=\\s*','g');
  let m;
  while((m=re.exec(src))){
    const s=re.lastIndex, ch=src[s];
    if(ch!=='['&&ch!=='{'&&ch!=='(')continue;
    const e=bal(src,s);
    if(e<0)continue;
    return evalExpr(src.slice(s,e+1));
  }
  return undefined;
}
function resolve(v,src,depth=0){
  if(depth>8)return v;
  if(isCap(v)){
    const n=capName(v);
    if(/^[A-Za-z_$][\w$]*$/.test(n)){
      const r=resolveIdent(n,src);
      if(r!==undefined)return resolve(r,src,depth+1);
    }
    return {__ref:n};
  }
  if(Array.isArray(v))return v.map(x=>resolve(x,src,depth+1));
  if(v&&typeof v==='object'){
    const o={};
    for(const[k,x]of Object.entries(v))o[k]=resolve(x,src,depth+1);
    return o;
  }
  return v;
}
module.exports={build,bal,evalExpr,resolve,isCap,capName,META,short};
