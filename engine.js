(function(root,factory){const v=factory(typeof module==='object'&&module.exports?require('./data.js'):root.VQ_DATA);if(typeof module==='object'&&module.exports)module.exports=v;else root.VQ_ENGINE=v})(typeof globalThis==='undefined'?this:globalThis,function(D){
'use strict';
const ids=D.countries.map(c=>c.id), map=new Map(D.countries.map(c=>[c.id,c])), day=864e5, offset=9*36e5;
const dateKey=(ms=Date.now())=>new Date(ms+offset).toISOString().slice(0,10);
const ordinal=key=>Math.floor(Date.parse(key+'T00:00:00Z')/day);
const keyFrom=n=>new Date(n*day).toISOString().slice(0,10);
function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0}
function rng(seed){let a=hash(seed);return ()=>{a=(a+0x6D2B79F5)|0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,seed){const r=rng(seed),b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function dailyDeck(key){const n=ordinal(key),size=ids.length/5,block=Math.floor(n/size),slot=((n%size)+size)%size;return shuffle(ids,'daily-block-v1/'+block).slice(slot*5,slot*5+5)}
function newRun(mode,key,region='all',misses=[],salt='0'){
 let deck,seed=mode+'/'+key+'/'+region+'/'+salt;
 if(mode==='daily'){deck=dailyDeck(key);seed='daily/'+key}
 else if(mode==='tour')deck=shuffle(ids,seed).slice(0,10);
 else if(mode==='region')deck=shuffle(D.countries.filter(c=>c.region===region).map(c=>c.id),seed).slice(0,5);
 else if(mode==='review')deck=shuffle([...new Set(misses)].filter(x=>map.has(x)),seed).slice(0,5);
 else throw Error('mode');
 return {mode,key,region,seed,deck,index:0,hints:1,answers:[],done:false};
}
function options(run,i=run.index){
 const id=run.deck[i],c=map.get(id);if(!c)return [];
 let others=ids.filter(x=>x!==id),same=others.filter(x=>map.get(x).region===c.region);
 const order=shuffle(same,run.seed+'/'+i+'/same').concat(shuffle(others.filter(x=>!same.includes(x)),run.seed+'/'+i+'/rest'));
 return shuffle([id,...order.slice(0,3)],run.seed+'/'+i+'/choice');
}
const current=run=>map.get(run.deck[run.index]);
const answered=run=>run.answers.length>run.index;
const total=run=>run.answers.reduce((n,a)=>n+a.points,0);
const correctCount=run=>run.answers.filter(a=>a.correct).length;
function reveal(run){if(run.done||answered(run)||!current(run)||run.hints>=3)return false;run.hints++;return true}
function fresh(){return {v:1,xp:0,correct:0,questions:0,missions:0,passport:{},missed:{},days:{},runs:{},active:'daily',region:'asia',serial:0}}
function load(raw){try{let s=JSON.parse(raw);if(!s||s.v!==1)return fresh();for(const k of ['passport','missed','days','runs'])if(!s[k]||typeof s[k]!=='object'||Array.isArray(s[k]))return fresh();for(const k of ['xp','correct','questions','missions','serial'])if(!Number.isInteger(s[k])||s[k]<0)return fresh();
 for(const [k,r] of Object.entries(s.runs)){if(!r||!['daily','tour','region','review'].includes(r.mode)||!Array.isArray(r.deck)||r.deck.some(x=>!map.has(x))||!Array.isArray(r.answers)||r.answers.length>r.deck.length||!Number.isInteger(r.index)||r.index<0||r.index>Math.max(0,r.deck.length-1)||![1,2,3].includes(r.hints)||r.answers.some(a=>!a||!map.has(a.id)||typeof a.points!=='number'||typeof a.correct!=='boolean'))delete s.runs[k]}
 if(!D.regions[s.region])s.region='asia';if(!['daily','tour','region','review'].includes(s.active))s.active='daily';return s}catch{return fresh()}}
function runKey(mode,date,region){return mode==='daily'?'daily/'+date:mode==='region'?'region/'+region:mode}
function ensure(s,mode,date,region=s.region,restart=false){
 const k=runKey(mode,date,region);
 let r=s.runs[k];if(!r||(restart&&r.done)){
   r=newRun(mode,date,region,Object.keys(s.missed),String(++s.serial));s.runs[k]=r
 }
 // keep completed days separately; remove old run objects more than 14 days back
 for(const k of Object.keys(s.runs))if(k.startsWith('daily/')&&ordinal(date)-ordinal(k.slice(6))>14)delete s.runs[k]
 return r;
}
function answer(s,r,id,date){
 if(r.done||answered(r)||!current(r)||!options(r).includes(id))return null;
 const c=current(r),correct=id===c.id,points=correct?[100,75,50][r.hints-1]:0;
 const first=correct&&!s.passport[c.id];
 const a={id:c.id,choice:id,correct,points,hints:r.hints,first};
 r.answers.push(a);s.questions++;s.xp+=points;
 if(correct){s.correct++;if(first)s.passport[c.id]=date;delete s.missed[c.id]}else s.missed[c.id]=true;
 if(r.answers.length===r.deck.length){s.missions++;if(r.mode==='daily'&&!s.days[r.key])s.days[r.key]={score:total(r),correct:correctCount(r)}}
 return a
}
function advance(r){if(!answered(r)||r.done)return false;if(r.index===r.deck.length-1)r.done=true;else{r.index++;r.hints=1}return true}
function streak(s,date){let n=ordinal(date),x=0;if(!s.days[date])n--;while(s.days[keyFrom(n)]){x++;n--}return x}
function stampCount(s){return ids.filter(x=>s.passport[x]).length}
function rank(s){const n=stampCount(s);return n===60?'세계 일주 마스터':n>=40?'대륙 탐험가':n>=20?'세계 여행자':n>=10?'여행 수집가':n>=5?'여권 탐험가':'첫 여행자'}
return {dateKey,ordinal,keyFrom,shuffle,dailyDeck,newRun,options,current,answered,total,correctCount,reveal,fresh,load,runKey,ensure,answer,advance,streak,stampCount,rank,map};
});
