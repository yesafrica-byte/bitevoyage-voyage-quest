(function(){
'use strict';
const D=window.VQ_DATA,E=window.VQ_ENGINE,C=window.VQ_CONFIG,$=id=>document.getElementById(id),K='bv.voyage.quest.v1';
const modeNames={daily:'오늘의 여행',tour:'세계 일주',region:'대륙 탐험',review:'오답 여행'};
let s,storageOK=true;try{s=E.load(localStorage.getItem(K))}catch{s=E.fresh();storageOK=false}
let date=E.dateKey(),mode=s.active,region=s.region,page=0,run;
const fmt=n=>Number(n).toLocaleString('ko-KR'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(action,label,cls='pill')=>'<button type="button" class="'+cls+'" data-action="'+action+'">'+label+'</button>';
function save(){try{localStorage.setItem(K,JSON.stringify(s));storageOK=true}catch{storageOK=false}$('storage-note').textContent=storageOK?'기록은 현재 브라우저에 저장됩니다.':'저장 공간이 제한되어 있어 페이지를 닫으면 기록을 잃을 수 있습니다.'}
function select(m,r=region){mode=m;region=r;s.active=m;s.region=r;run=E.ensure(s,m,date,r);if(m==='review'&&!run.deck.length&&Object.keys(s.missed).length){run.done=true;run=E.ensure(s,m,date,r,true)}save();render()}
function stats(){
 const n=E.stampCount(s);$('stamp-stat').textContent=n+' / '+D.countries.length;$('streak-stat').textContent=E.streak(s,date)+'일';$('xp-stat').textContent=fmt(s.xp);$('daily-stat').textContent=s.days[date]?s.days[date].correct+'/5 · '+fmt(s.days[date].score)+'점':'미완료';
 $('today-label').textContent=date+' · 오늘의 미스터리';$('rank').textContent=E.rank(s);$('passport-count').innerHTML=n+' <span>/ '+D.countries.length+'</span>';$('passport-progress').style.width=n/D.countries.length*100+'%';
 $('region-progress').innerHTML=Object.entries(D.regions).map(([id,name])=>{let cs=D.countries.filter(c=>c.region===id),k=cs.filter(c=>s.passport[c.id]).length;return '<div class="region-line"><span>'+name+'</span><div class="progress"><i style="width:'+k/cs.length*100+'%"></i></div><b>'+k+'/'+cs.length+'</b></div>'}).join('');
}
function render(){
 document.querySelectorAll('[data-mode]').forEach(b=>{let on=b.dataset.mode===mode;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
 $('mode-label').textContent=modeNames[mode];$('region-wrap').hidden=mode!=='region';$('region').value=region;
 $('start-link').textContent=s.days[date]?'오늘의 결과 보기 ↓':'오늘의 여행 시작 ↓';
 renderMission();stats();renderPassport();resize();
}
function renderMission(){
 const mount=$('mission');let h='';
 if(!run.deck.length){
 run.done=true;
 h='<div class="empty"><span class="symbol">✧</span><h3>놓친 여행지가 없어요</h3><p>다른 모드에서 새로운 국가를 발견해 보세요.</p>'+btn('go-tour','세계 일주 시작','pill gold')+'</div>';
 }else if(run.done){
 const n=E.correctCount(run),num=run.deck.length,score=E.total(run);let stamps=run.answers.filter(a=>a.first).length;
 h='<div class="complete"><div class="symbol">✧</div><h3>'+ (n===num?'멋진 세계여행!':'여행을 완료했어요!') +'</h3><p>'+esc(modeNames[run.mode])+' · 정답 '+n+' / '+num+'</p><div class="result-stats"><div><span>이번 점수</span><b>'+fmt(score)+'</b></div><div><span>새 스탬프</span><b>'+stamps+'</b></div><div><span>정답률</span><b>'+Math.round(n/num*100)+'%</b></div></div><div class="actions">'+(mode==='daily'?btn('go-tour','세계 일주 도전','pill gold'):btn('restart','새로운 여행 시작','pill gold'))+btn('share','결과 공유')+'</div><a class="sub-link" href="#passport">디지털 여권 확인 ↓</a>'+(mode==='daily'?'<p class="note">다음 일일 도전은 한국 시간 자정에 시작됩니다.</p>':'')+'<div id="share-feedback" aria-live="polite"></div></div>';
 }else{
 const c=E.current(run),answer=run.answers[run.index],resolved=E.answered(run);
 let dots=run.deck.map((_,i)=>{let a=run.answers[i];return '<i class="'+(a?(a.correct?'pass':'miss'):i===run.index?'now':'')+'"></i>'}).join('');
 h='<div class="quest-progress"><span>여행 '+(run.index+1)+' / '+run.deck.length+'</span><div class="dots">'+dots+'</div><b>'+fmt(E.total(run))+'점</b></div><div class="mystery"><div class="compass" aria-hidden="true">✧</div><div><span class="overline">MYSTERY DESTINATION</span><h3>이 나라를 맞혀 보세요</h3><p>첫 단서에서 맞히면 100점</p></div></div><div class="clues">';
 const names=['지리','문화 · 음식','대표 여행지'];
 for(let i=0;i<3;i++){
 if(i<run.hints||resolved)h+='<div class="clue"><span class="clue-n">'+(i+1)+'</span><div><small>'+names[i]+'</small><strong>'+esc(c.clues[i])+'</strong></div></div>';
 else h+='<div class="clue locked"><span class="clue-n">'+(i+1)+'</span><div><small>'+names[i]+'</small><strong>단서가 잠겨 있습니다</strong></div></div>';
 }
 h+='</div>';
 if(!resolved)h+='<div class="hintrow">'+(run.hints<3?btn('hint','다음 단서 보기 · '+[100,75,50][run.hints]+'점','pill hint-button'):'<span class="note">모든 단서를 열었습니다.</span>')+'<b>정답 시 '+[100,75,50][run.hints-1]+'점</b></div>';
 h+='<div class="answers" role="group" aria-label="국가 선택">';
 E.options(run).forEach((id,i)=>{let co=E.map.get(id),cl='answer';if(resolved){if(id===c.id)cl+=' right';else if(id===answer.choice)cl+=' wrong';else cl+=' dim'}h+='<button type="button" class="'+cl+'" data-choice="'+id+'" '+(resolved?'disabled':'')+'><span class="option-letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(co.name)+'</span>'+(resolved&&id===c.id?'<strong class="result-mark">✓</strong>':resolved&&id===answer.choice?'<strong class="result-mark">×</strong>':'')+'</button>'});
 h+='</div>';
 if(resolved){let a=answer;h+='<div class="reveal '+(a.correct?'success':'tryagain')+'"><div class="reveal-status">'+(a.correct?'정답! +'+a.points+'점':'다음 여행에서 다시 만나봐요')+'</div><div class="reveal-head"><span class="big-flag">'+c.flag+'</span><div><h3>'+esc(c.name)+'</h3><small>'+esc(D.regions[c.region])+' · '+esc(c.place)+'</small></div>'+(a.first?'<span class="new-stamp">새 스탬프</span>':'')+'</div><p>'+esc(c.travel)+'</p><div class="reveal-links"><a href="'+(c.id==='KR'?D.links.domestic:D.links.international)+'" target="_blank" rel="noopener noreferrer">여행지 추천 도구 ↗</a><a href="'+D.links.window+'#travel-window" target="_blank" rel="noopener noreferrer">여행 일정 찾기 ↗</a></div></div>'+btn('next',run.index===run.deck.length-1?'여행 결과 보기 →':'다음 여행지 →','pill gold wide');}
 }
 mount.innerHTML=h;
}
function renderPassport(){
 const filter=$('passport-filter').value||'all',list=D.countries.filter(c=>filter==='all'||c.region===filter),max=12,last=Math.max(0,Math.ceil(list.length/max)-1);page=Math.min(last,Math.max(0,page));
 $('achievements').innerHTML=[5,10,20,40,60].map((n,i)=>'<span class="achievement-item '+(E.stampCount(s)>=n?'earned':'')+'" title="'+(E.stampCount(s)>=n?'달성':'미달성')+'">'+(E.stampCount(s)>=n?'✓':'◇')+' '+n+'개국</span>').join('');
 $('stamp-grid').innerHTML=list.slice(page*max,(page+1)*max).map(c=>{const yes=!!s.passport[c.id];return '<div class="stamp '+(yes?'collected':'uncollected')+'"><span class="stamp-icon">'+(yes?c.flag:'✧')+'</span><strong>'+esc(c.name)+'</strong><small>'+ (yes?'발견 완료':'미발견')+'</small></div>'}).join('')+'<div class="pagination">'+btn('prev-page','‹ 이전','pill')+'<span>'+(page+1)+' / '+(last+1)+'</span>'+btn('next-page','다음 ›','pill')+'</div>';
 $('stamp-grid').querySelector('[data-action="prev-page"]').disabled=page===0;$('stamp-grid').querySelector('[data-action="next-page"]').disabled=page===last;
}
async function share(){
 const n=E.correctCount(run),url=C.postUrl?C.postUrl+C.anchor:C.repo+'index.html',txt='WORLD VOYAGE QUEST · '+(mode==='daily'?run.key+' 오늘의 여행':modeNames[mode])+'\n정답 '+n+'/'+run.deck.length+' · '+E.total(run)+'점 · 여권 '+E.stampCount(s)+'개국\n'+url;
 try{if(navigator.share){await navigator.share({title:'WORLD VOYAGE QUEST',text:txt});return}}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(txt);const f=$('share-feedback');if(f)f.textContent='결과와 링크를 복사했습니다.';resize();return}catch{}
 const f=$('share-feedback');if(f){f.innerHTML='<label for="share-text">아래 결과를 복사해 공유하세요.</label><textarea id="share-text" readonly rows="4"></textarea>';$('share-text').value=txt;$('share-text').focus();$('share-text').select();resize()}
}
function act(action){
 if(action==='share'){share();return}
 if(action==='hint'){E.reveal(run)}
 if(action==='next'){E.advance(run)}
 if(action==='restart'){run=E.ensure(s,mode,date,region,true)}
 if(action==='go-tour'){select('tour');return}
 if(action==='prev-page'||action==='next-page'){page+=action==='prev-page'?-1:1;renderPassport();resize();return}
 save();render();const focus=$('mission').querySelector(action==='next'?'[data-choice]:not([disabled]),[data-action="restart"],[data-action="go-tour"]':'[data-choice]:not([disabled]),[data-action="next"]');if(focus)focus.focus({preventScroll:true});
}
$('app').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.mode){select(b.dataset.mode);return}
 if(b.dataset.choice){if(E.answer(s,run,b.dataset.choice,date)){save();render();const next=$('mission').querySelector('[data-action="next"]');if(next)next.focus({preventScroll:true})}return}
 if(b.dataset.action)act(b.dataset.action)
});
$('region').addEventListener('change',e=>select('region',e.target.value));
$('passport-filter').addEventListener('change',()=>{page=0;renderPassport();resize()});
$('start-link').addEventListener('click',()=>select('daily'));
$('return-blog').href=C.postUrl||'https://www.bitevoyage.com/';
const embed=new URLSearchParams(location.search).get('embed')==='1',allowedHosts=['https://www.bitevoyage.com','https://bitevoyage.com'];let host=allowedHosts[0];try{const ref=new URL(document.referrer).origin;if(allowedHosts.includes(ref))host=ref}catch{}let pending=false,last=0;
function resize(){if(!embed||pending)return;pending=true;requestAnimationFrame(()=>{pending=false;let h=Math.ceil($('app').getBoundingClientRect().height+parseFloat(getComputedStyle(document.body).paddingTop||0)+parseFloat(getComputedStyle(document.body).paddingBottom||0));if(h>0&&Math.abs(h-last)>1){last=h;try{parent.postMessage({type:'bv-voyage-quest:resize',height:h},host)}catch{}}})}
if(embed){document.body.classList.add('embed');if('ResizeObserver'in window)new ResizeObserver(resize).observe($('app'));window.addEventListener('message',e=>{if(e.source===parent&&allowedHosts.includes(e.origin)&&e.data&&e.data.type==='bv-voyage-quest:request-height'){host=e.origin;last=0;resize()}})}else if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
window.addEventListener('resize',resize);window.addEventListener('load',resize);
function rollover(){let now=E.dateKey();if(now!==date){date=now;select(mode,region)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){rollover();resize()}});setInterval(rollover,30000);
select(mode,region);resize();
})();
