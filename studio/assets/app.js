'use strict';
const $=id=>document.getElementById(id), view=$('view');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const guestStore=(k,v)=>localStorage.setItem('ssbstudio-v3-'+k,JSON.stringify(v));
const guestRead=(k,d)=>{try{return JSON.parse(localStorage.getItem('ssbstudio-v3-'+k))??d}catch{return d}};
const isAccount=()=>Boolean(window.AccountWorkspace?.active());
const store=async(k,v)=>{if(isAccount())return window.AccountWorkspace.saveState(k,v);guestStore(k,v)};
const read=(k,d)=>isAccount()?window.AccountWorkspace.readState(k,d):guestRead(k,d);
const size=n=>n==null?'':n<1048576?Math.round(n/1024)+' KB':(n/1048576).toFixed(1)+' MB';
const pictureSrc=p=>window.PICTURE_DATA?.[p]||p;
const clockFmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const moduleFor=id=>MODULES.find(m=>m.id===id);
let viewStamp=0,startPending=false;
let current='home',exam=null,lastReport=null,timer=null,toastTimer,filterText='',filterCategory='All resources',localDocuments=[],dbPromise,objectUrl;
let imported=read('papers',[]);
const counts=()=>MODULES.reduce((n,m)=>n+papers(m.id).length,0);
const ownerMediaMode=()=>Boolean(window.AccountWorkspace?.ownerLibraryMode?.());
const generatedQuestion=q=>!q.photo&&(/(?:^|\/)assets\/pictures\/[pt]\d+\.jpg$/i.test(q.image||'')||/^Original (PPDT|TAT) prompt [pt]\d+/i.test(q.stem||''));
const legacyPicturePaper=p=>/^(Personal collection · Picture (14|15|16)|Personal collection · TAT Picture Set 02 · Short practice \(3 pictures\))$/.test(p.name)&&!p.questions.some(q=>q.photo);
const papers=id=>{
 const custom=imported.filter(p=>p.module===id).map(p=>p.paper);
 if(ownerMediaMode()&&['ppdt','tat'].includes(id))return custom.filter(p=>!legacyPicturePaper(p)&&!p.questions.some(generatedQuestion)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
 if(ownerMediaMode()&&['oir','gpe'].includes(id))return [...custom.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})),...paperSets[id]];
 return [...paperSets[id],...custom];
};
const history=()=>read('history',[]);
const resourceInfo=()=>({count:window.RESOURCE_CATALOG.length,available:localDocuments.length});
const testDuration=p=>p.mode==='per'?p.seconds*p.questions.length:p.mode==='ppdt'?390*p.questions.length:p.mode==='tat'?270*p.questions.length:p.mode==='speech'?360:p.seconds;
const timeLabel=n=>Math.floor(n/60)+' min'+(n%60?' '+n%60+' sec':'');
const testItems=p=>p.mode==='speech'?'Choose 1 of '+p.questions.length:p.questions.length+' item'+(p.questions.length!==1?'s':'');
function toast(msg){$('toast').textContent=msg;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',4500)}
function heading(title,desc){return '<div class="view-head"><h1>'+esc(title)+'</h1><p class="sub">'+esc(desc)+'</p></div>'}
function btn(label,action,cls=''){return '<button class="'+cls+'" data-action="'+esc(action)+'">'+esc(label)+'</button>'}
function openView(v,render){
 ++viewStamp;current=v;$('crumb').textContent=v.replace(/-/g,' ').toUpperCase();document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===v));$('sidebar').classList.remove('open'); if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null} view.innerHTML='';render();window.scrollTo(0,0);
}
function ask(title,desc,cb){const d=$('confirmDialog');$('dialogTitle').textContent=title;$('dialogText').textContent=desc;$('dialogYes').onclick=()=>{d.close();cb()};$('dialogCancel').onclick=()=>d.close();d.showModal()}
function navigate(v){if(window.AccountWorkspace?.restoring())return toast('Opening your account. Please wait.');if(exam?.active){ask('Leave this practice?','Your current progress will be saved as an unfinished attempt.',()=>{finishReport(true);route(v)});return}route(v)}
function route(v){if(v==='home')home();else if(v==='combined')combined();else if(v==='library'){filterCategory='All resources';library()}else if(v==='history')historyPage();else if(v==='import')importPage();else if(v==='pdf-builder')window.PDFStudio.open();else if(v==='account')window.AccountWorkspace.open();else stagePage(v)}
function stat(val,label){return '<div class="stat"><strong>'+esc(val)+'</strong><span>'+esc(label)+'</span></div>'}
function moduleCard(m){const n=papers(m.id).length;return '<button class="card card-button" data-action="module:'+m.id+'"><div class="tile-top"><span class="circle">'+esc(m.icon)+'</span><span class="tag">'+esc(m.short)+'</span></div><h3>'+esc(m.title)+'</h3><p>'+esc(m.desc)+'</p><div class="indicator">'+n+' practice '+(n===1?'paper':'papers')+' &nbsp;›</div></button>'}
const journey=[
 ['Screening','01','Stage I · Screening','OIR and timed PPDT practice.'],
 ['Psychology','02','Stage II · Psychology','TAT, WAT, SRT and Self-description.'],
 ['GTO','03','Group testing','GD, lecturette, planning and cooperative exercises.'],
 ['Interview','04','Personal interview','CIQ sets and honest self-reflection.'],
 ['Knowledge','05','General awareness','Civics, science, geography and public affairs.']
];
function home(){openView('home',()=>{
 const h=history(),done=h.filter(a=>!a.unfinished).length;
 view.innerHTML='<div class="hero"><div><h1>Your complete SSB practice workspace.</h1><p>Follow the selection sequence, take timed practice papers and review your responses — online from any device. All built-in tests are ready to start without uploading a file.</p><div class="actions">'+btn('Start screening','go:Screening','solid')+btn('Combined mock','go:combined')+btn('Study library','go:library')+'</div></div><div class="hero-right"><div class="hero-ring"><strong>'+done+'</strong></div><small>Completed sessions</small></div></div>'+
 '<div class="stats">'+stat(counts(),'Practice papers')+stat(window.WORD_POOL.length,'Unique WAT cues')+stat(MODULES.length,'Study modules')+stat(h.length,'Saved attempts')+'</div>'+
 '<div class="section-head"><h2>Selection journey</h2></div><div class="grid">'+journey.map(([id,num,title,desc])=>'<button class="card card-button" data-action="go:'+id+'"><div class="tile-top"><span class="circle">'+num+'</span><span class="tag">'+MODULES.filter(m=>m.stage===id).length+' modules</span></div><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p><div class="indicator">Open section &nbsp;›</div></button>').join('')+
 '<button class="card card-button" data-action="go:library"><div class="tile-top"><span class="circle">▧</span><span class="tag">'+MODULES.length+' study modules</span></div><h3>Study library</h3><p>Read all built-in questions, picture prompts and study guides without uploading a PDF.</p><div class="indicator">Browse resources &nbsp;›</div></button></div>'+
 '<div class="section-head"><h2>Practice tools</h2></div><div class="grid two"><div class="card"><h3>Combined test series</h3><p>Two OIR papers; WAT + SRT; or the full psychology practice sequence with automatic transitions.</p>'+btn('Configure mock','go:combined','secondary')+'</div><div class="card"><h3>Review and export</h3><p>Question-by-question review, objective scoring, self-reflection and printable reports.</p>'+btn('View history','go:history','secondary')+'</div></div>';
 })}
function stagePage(stage){let j=journey.find(x=>x[0]===stage);if(!j){home();return}openView(stage,()=>{view.innerHTML=heading(j[2],j[3])+'<div class="grid">'+MODULES.filter(m=>m.stage===stage).map(moduleCard).join('')+'</div><div class="section-head"><h2>Online study material</h2>'+btn('Open library','filter:'+stage)+'</div>'})}
function seriesCards(id,pp,query){let key=String(query).trim().toLowerCase();let rows=pp.map((p,i)=>({p,i})).filter(({p})=>p.name.toLowerCase().includes(key)||(['lecturette','gd','gpe','teamwork','ciq','gk'].includes(id)&&p.questions.some(q=>(q.stem||'').toLowerCase().includes(key))));return rows.length?rows.map(({p,i})=>'<div class="set-button"><strong>'+esc(p.name)+'</strong><small>'+esc(testItems(p))+' · '+timeLabel(testDuration(p))+'</small>'+(id==='lecturette'?'<small class="paper-topics">'+esc(p.questions.map(q=>q.stem).join(' · '))+'</small>':'')+'<div class="actions">'+btn('Start test','quick:'+id+':'+i,'solid')+btn('Options','prep:'+id+':'+i,'secondary')+'</div></div>').join(''):'<div class="notice">No matching papers. Try a different search.</div>'}
function moduleReferences(id){
 const patterns={oir:/\boir\b|dde practice/i,ppdt:/ppdt|\.webp$|\.jpe?g$/i,tat:/tat|psycholog/i,wat:/\bwat\b|psycholog/i,srt:/\bsrt\b|psycholog/i,sd:/psycholog|answer sheet/i,gpe:/group planning|\bgpe\b/i,gd:/\bgd\b|group discussion/i,lecturette:/lecturette|lacturate|\blec\b/i,teamwork:/\bgto\b|\bpgt\b/i,ciq:/ciq|interview/i,gk:/defence knowledge|indian army/i};
 const links=(window.AccountWorkspace?.references?.()||[]).filter(l=>patterns[id]?.test(l.title));
 if(!links.length)return '';
 return '<details class="card private-source-panel"><summary>My original source files ('+links.length+')</summary><p class="sub">Open your existing private PDF or reference. No re-upload required. The original access permissions still apply.</p><div class="list">'+links.map(l=>'<div class="list-row"><a href="'+esc(l.url)+'" target="_blank" rel="noopener noreferrer">'+esc(l.title)+'</a></div>').join('')+'</div></details>';
}
function modulePage(id){let m=moduleFor(id);if(!m)return home();openView(m.stage,()=>{
 const pp=papers(id);
 view.innerHTML=btn('‹ Back to '+m.stage,'go:'+m.stage,'back')+heading(m.title,m.desc)+'<div class="notice">'+esc(lessonFor[id])+'</div>'+moduleReferences(id)+
 '<div class="section-head"><h2>Practice series</h2><div class="actions">'+btn('Read question bank','bank:'+id,'secondary')+btn('Start random paper','random:'+id,'solid')+'</div></div>'+
 '<div class="filters paper-search"><input class="input" id="paperSearch" aria-label="Search practice papers" placeholder="Search '+(id==='gd'||id==='lecturette'||id==='gpe'?'topics or paper names':'paper names')+'"><span class="muted" id="paperCount">'+pp.length+' papers</span></div><div id="paperGrid" class="set-grid">'+seriesCards(id,pp,'')+'</div>'+
 (id==='oir'?'<div class="notice">Format reference: <a href="https://www.upsc.gov.in/uploads/2026/05/National-Defence-Academy-and-Naval-Academy-Examination-I-2026-Notice-E.pdf#page=23" target="_blank" rel="noopener noreferrer">UPSC examination notice (Stage I)</a>. The papers on this site are practice material, not official SSB papers.</div>':'')+'<div class="section-head"><h2>Online study material</h2>'+btn('Browse library','filter:'+m.stage)+'</div>';
 $('paperSearch').oninput=()=>{let query=$('paperSearch').value;$('paperGrid').innerHTML=seriesCards(id,pp,query);let key=query.trim().toLowerCase();$('paperCount').textContent=pp.filter(p=>p.name.toLowerCase().includes(key)||(['lecturette','gd','gpe','teamwork','ciq','gk'].includes(id)&&p.questions.some(q=>(q.stem||'').toLowerCase().includes(key)))).length+' papers'};
 if(id==='ppdt'||id==='tat')view.insertAdjacentHTML('beforeend','<div class="notice">'+(ownerMediaMode()?'Your personal picture series uses real, reuse-permitted photographs. Sources are listed in the study bank and practice review.':'These are real, reuse-permitted photographs. Sign in for your personal test bank and source references.')+'</div>');
 })}
function prep(id,num){let m=moduleFor(id),p=papers(id)[num];if(!p)return modulePage(id);openView(m.stage,()=>{view.innerHTML=btn('‹ All papers','module:'+id,'back')+heading(p.name,m.title)+'<div class="card config"><div class="stats">'+stat(p.mode==='speech'?1:p.questions.length,'Prompts')+stat(timeLabel(testDuration(p)),'Practice time')+'</div><p>'+esc(lessonFor[id])+'</p><div class="notice">'+(p.mode==='per'?'Words advance automatically with a separate 15-second timer.':p.mode==='ppdt'?'Observe 30 sec, note details 1 min, write 4 min, narrate 1 min.':p.mode==='tat'?'Observe each picture 30 sec, then write for 4 min.':p.mode==='speech'?'Select one topic, prepare for 3 minutes, then speak for 3 minutes.':'The section timer runs continuously. You can navigate between questions.')+'</div><label>Response method</label><label class="inline"><input id="paperMethod" type="checkbox" '+(id==='oir'?'disabled':'checked')+'> Write on paper / speak aloud</label><p class="sub">For objective tests, select responses on screen. For written tests, choose digital entry if you want responses included in the export.</p>'+
 (p.mode==='speech'?'<div class="field" style="margin-top:16px"><label for="topicPick">Select a topic</label><select id="topicPick">'+p.questions.map((q,i)=>'<option value="'+i+'">'+esc(q.stem)+'</option>').join('')+'</select></div>':'')+
 '<div class="actions" style="margin-top:20px">'+btn('Start test','start:'+id+':'+num,'solid')+'</div></div>'})}
const COMBOS=[{name:'Screening · two OIR papers',ids:['oir','oir']},{name:'Psychology · WAT + SRT',ids:['wat','srt']},{name:'Psychology · full sequence',ids:['tat','wat','srt','sd']}];
function combined(){openView('combined',()=>{view.innerHTML=heading('Combined mocks','Choose papers once. Practice sections advance automatically when their timers finish.')+'<div class="card config"><div class="fields"><div class="field"><label>Mock format</label><select id="comboType">'+COMBOS.map((c,i)=>'<option value="'+i+'">'+esc(c.name)+'</option>').join('')+'</select></div><div id="comboPicks" class="fields"></div><label class="inline"><input id="comboPaper" type="checkbox" checked> Paper / spoken responses for written sections</label><div id="comboSummary" class="notice"></div>'+btn('Start combined mock','begin-combo','solid')+'</div></div>';refreshCombo();$('comboType').onchange=refreshCombo})}
function refreshCombo(){const c=COMBOS[+$('comboType').value];$('comboPicks').innerHTML=c.ids.map((id,i)=>'<div class="field"><label>Section '+(i+1)+' · '+moduleFor(id).short+'</label><select class="combo-pick" data-module="'+id+'">'+papers(id).map((p,j)=>'<option value="'+j+'" '+(i===1&&c.ids[0]===id&&j===1?'selected':'')+'>'+esc(p.name)+' · '+esc(timeLabel(testDuration(p)))+'</option>').join('')+'</select></div>').join('');document.querySelectorAll('.combo-pick').forEach(s=>s.onchange=comboSummary);comboSummary()}
function comboSummary(){let picks=[...document.querySelectorAll('.combo-pick')];let total=picks.reduce((n,p)=>n+testDuration(papers(p.dataset.module)[+p.value]),0);$('comboSummary').textContent=picks.length+' sections · '+timeLabel(total)+' · Automatic transitions.'}
function makeSection(id,i,topic){let p=papers(id)[i];if(p.mode==='speech')p={...p,questions:[p.questions[topic??0]]};return {id,paper:p,answers:p.questions.map(()=>null),notes:p.questions.map(()=>({})),start:0}}
async function beginReady(seq,paperMode,button){
 if(startPending||exam?.active)return;
 const urls=[...new Set(seq.flatMap(s=>s.paper.questions.filter(q=>q.photo&&q.image).map(q=>q.image)))];
 if(!urls.length){begin(seq,paperMode);return}
 const stamp=viewStamp,identity=window.AccountWorkspace?.identity(),label=button.textContent;
 startPending=true;button.disabled=true;button.textContent='Loading pictures…';
 try{
   await Promise.all(urls.map(url=>new Promise((resolve,reject)=>{
     const img=new Image();img.referrerPolicy='no-referrer';
     const timeout=setTimeout(()=>reject(Error('Picture loading timed out')),25000);
     img.onload=()=>{clearTimeout(timeout);resolve()};img.onerror=()=>{clearTimeout(timeout);reject(Error('Picture unavailable'))};img.src=url;
   })));
   if(stamp===viewStamp&&identity===window.AccountWorkspace?.identity()&&!exam?.active)begin(seq,paperMode);
 }catch(e){if(stamp===viewStamp)toast('A source picture could not load. Try again or choose another paper. Your timer has not started.')}
 finally{startPending=false;if(button.isConnected){button.disabled=false;button.textContent=label}}
}
function begin(seq,paperMode){exam={sections:seq,section:0,index:0,phase:0,active:true,completed:[],paperMode,startedAt:new Date().toISOString(),deadline:0};openView('exam',()=>{});beginSection(Date.now());timer=setInterval(tick,200);tick()}
function activeSection(){return exam.sections[exam.section]}
function phases(p){return p.mode==='ppdt'?[['Observe picture',30],['Character details',60],['Write story',240],['Narrate',60]]:p.mode==='tat'?[['Observe picture',30],['Write story',240]]:p.mode==='speech'?[['Prepare',180],['Speak',180]]:p.mode==='per'?[['Respond',p.seconds]]:[['Respond',p.seconds]]}
function beginSection(anchor){exam.index=0;exam.phase=0;activeSection().start=anchor;exam.deadline=anchor+phases(activeSection().paper)[0][1]*1000;renderExam()}
function currentQuestion(){return activeSection().paper.questions[exam.index]}
function mediaHTML(q,credit=false,hazy=false){
 if(!q.image||ownerMediaMode()&&generatedQuestion(q))return '';
 const creditURL=(()=>{try{const u=new URL(q.photo?.source);return u.protocol==='https:'&&u.hostname==='commons.wikimedia.org'&&!u.username&&!u.password&&u.pathname.startsWith('/wiki/File:')?u.href:''}catch{return ''}})();
 return '<figure class="practice-media"><img class="pic '+(hazy?'hazy':'')+'" referrerpolicy="no-referrer" src="'+esc(pictureSrc(q.image))+'" alt="'+(q.photo?.kind==='map'?'Published location map':'Practice photograph')+'">'+(credit&&creditURL?'<figcaption><a href="'+esc(creditURL)+'" target="_blank" rel="noopener noreferrer">'+esc(q.photo.title)+'</a> · '+esc(q.photo.author)+' · '+esc(q.photo.license)+'</figcaption>':'')+'</figure>';
}
function mapHTML(places){
 if(ownerMediaMode())return '<div class="location-data"><p class="sub">Illustrative location data (not a navigation map)</p><table><thead><tr><th>Location</th><th>Grid X</th><th>Grid Y</th></tr></thead><tbody>'+places.map(([label,x,y])=>'<tr><td>'+esc(label)+'</td><td>'+esc(x)+'</td><td>'+esc(y)+'</td></tr>').join('')+'</tbody></table></div>';
let w=440,h=290;let coords=(x,y)=>[35+x*39,15+y*33],points=places.map(([label,x,y])=>{let [px,py]=coords(x,y);return '<g><circle cx="'+px+'" cy="'+py+'" r="7" fill="#17634d"/><text x="'+px+'" y="'+(py-13)+'" text-anchor="middle" fill="#253b31" font-size="11">'+esc(label)+'</text></g>'}).join('');let lines=places.slice(1).map((p,i)=>{let a=coords(places[i][1],places[i][2]),b=coords(p[1],p[2]);return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#94ae98" stroke-width="2" stroke-dasharray="4 4"/>'}).join('');return '<svg class="map" viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustrative planning map">'+lines+points+'<text x="20" y="278" fill="#657371" font-size="10">Schematic only · not to scale</text></svg>'}
function formattedStem(stem,tag='h2',extra=''){const lines=String(stem).split('\n');return '<'+tag+' class="'+extra+'">'+esc(lines[0])+'</'+tag+'>'+(lines.length>1?'<pre class="reasoning-diagram">'+esc(lines.slice(1).join('\n'))+'</pre>':'')}
function renderExam(){let s=activeSection(),p=s.paper,q=currentQuestion(),ph=phases(p)[exam.phase][0],pic=['ppdt','tat'].includes(p.mode),isObserve=pic&&exam.phase===0,objective=Array.isArray(q.options),timed=p.mode!=='total',response=s.answers[exam.index],notes=s.notes[exam.index]||{};
 let content='<span class="tag">'+esc(ph)+'</span>';
 if(pic){if(isObserve){content+='<h2>Observe the picture</h2>'+(q.blank?'<div class="blankpic"></div>':mediaHTML(q,false,p.mode==='ppdt'))}else{content+='<h2>'+esc(ph)+'</h2>';if(ph==='Character details'){content+='<p>Note perceived age, mood, gender and central action. Only infer what is reasonably supported by the picture.</p>';if(!exam.paperMode){content+='<div class="fields">'+['Characters','Age / mood / gender','Central action'].map(k=>'<div class="field"><label>'+k+'</label><input class="note" data-note="'+k+'" value="'+esc(notes[k]||'')+'"></div>').join('')+'</div>'}}}}
 else{content+=formattedStem(q.stem,'h2',s.id==='wat'?'word':'');if(q.detail)content+='<p>'+esc(q.detail)+'</p>';if(q.image)content+=mediaHTML(q,false);if(q.map)content+=mapHTML(q.map)}
 if(objective){content+='<div class="opts">'+q.options.map((o,i)=>'<button class="opt '+(response===i?'selected':'')+'" data-action="answer:'+i+'"><i>'+String.fromCharCode(65+i)+'</i><span>'+esc(o)+'</span></button>').join('')+'</div>'}
 else if(!isObserve&&ph!=='Character details'&&ph!=='Narrate'&&ph!=='Speak'){content+=exam.paperMode?'<div class="notice">Respond on your answer sheet or aloud. The timer will continue.</div>':'<label for="response">Your response</label><textarea id="response" placeholder="Enter your response…">'+esc(response??'')+'</textarea>'}
 if(ph==='Narrate'||ph==='Speak')content+='<div class="notice">Speak aloud until the timer ends.</div>';
 content+='<div class="question-nav">'+(timed?'':btn('Previous','prev','secondary'))+'<span class="spacer"></span>'+(!timed?btn(exam.index===p.questions.length-1?'Finish section':'Next','next','solid'):btn('Next phase / prompt','advance','secondary'))+'</div>';
 view.innerHTML='<div class="timerbar"><div><small>SECTION '+(exam.section+1)+' / '+exam.sections.length+'</small><h3>'+esc(p.name)+'</h3><small>'+esc(ph)+' · '+(exam.index+1)+' / '+p.questions.length+'</small></div><strong class="timer" id="timer">--:--</strong></div><div class="exam-layout"><div class="card question">'+content+'</div><aside class="card exam-side"><h3>Progress</h3><p class="statusline">'+(exam.index+1)+' of '+p.questions.length+'</p><div class="progress"><span style="width:'+((exam.index+1)/p.questions.length*100)+'%"></span></div>'+
 (!timed?'<div class="palette">'+p.questions.map((_,i)=>'<button class="'+(i===exam.index?'current ':'')+(s.answers[i]!=null&&s.answers[i]!==''?'done':'')+'" data-action="jump:'+i+'">'+(i+1)+'</button>').join('')+'</div>':'<p>Prompts advance in sequence.</p>')+
 '<div class="actions">'+btn(exam.section<exam.sections.length-1?'Submit section':'Submit test','finish','solid wide')+(exam.sections.length>1?btn('End entire mock','stop','danger wide'):'')+'</div></aside></div>';
 if(!timed)document.querySelector('[data-action="prev"]').disabled=exam.index===0;
 $('response')?.addEventListener('input',e=>s.answers[exam.index]=e.target.value);
 document.querySelectorAll('.note').forEach(n=>n.oninput=e=>s.notes[exam.index][e.target.dataset.note]=e.target.value);
 tickDisplay();
}
function tickDisplay(){let el=$('timer');if(!el||!exam?.active)return;let sec=Math.max(0,Math.ceil((exam.deadline-Date.now())/1000));el.textContent=clockFmt(sec);el.classList.toggle('warning',sec<=30)}
function tick(){if(!exam?.active)return;let guard=0;while(exam?.active&&Date.now()>=exam.deadline&&guard++<500){const anchor=exam.deadline;if(activeSection().paper.mode==='total')finishSection(anchor);else advancePhase(anchor)}tickDisplay()}
function advancePhase(anchor=Date.now()){if(!exam?.active)return;let p=activeSection().paper,ph=phases(p);if(exam.phase<ph.length-1){exam.phase++;exam.deadline=anchor+ph[exam.phase][1]*1000;renderExam()}else if(exam.index<p.questions.length-1){exam.phase=0;exam.index++;exam.deadline=anchor+ph[0][1]*1000;renderExam()}else finishSection(anchor)}
function finishSection(anchor=Date.now()){if(!exam?.active)return;exam.completed.push(exam.section);if(exam.section+1<exam.sections.length){exam.section++;beginSection(anchor)}else finishReport(false)}
function toReport(unfinished){return {id:Date.now()+'-'+Math.random().toString(36).slice(2,6),date:exam.startedAt,ended:new Date().toISOString(),unfinished,completed:exam.completed.length,sections:exam.sections.slice(0,exam.section+1).map((s,i)=>({id:s.id,name:s.paper.name,questions:s.paper.questions.map((q,j)=>({...q,answer:s.answers[j],notes:s.notes[j]})),complete:exam.completed.includes(i)}))}}
function finishReport(unfinished){if(!exam?.active)return;exam.active=false;clearInterval(timer);lastReport=toReport(unfinished);let h=history();h.unshift(lastReport);store('history',h.slice(0,40)).then(()=>toast(isAccount()?'Attempt saved to your private account.':'Attempt saved on this device.')).catch(e=>toast('Attempt not saved: '+e.message+'. Export your review.'));exam=null;showReport(lastReport)}
function objectiveSummary(r){let total=0,answered=0,correct=0;r.sections.forEach(s=>s.questions.forEach(q=>{if(q.options){total++;if(q.answer!==null&&q.answer!==undefined){answered++;if(q.answer===q.correct)correct++}}}));return {total,answered,correct}}
function showReport(r){lastReport=r;openView('history',()=>{let score=objectiveSummary(r);
 view.innerHTML=btn('‹ Practice history','go:history','back')+heading(r.unfinished?'Unfinished practice review':'Practice review',r.sections.map(s=>s.name).join(' · '))+
 (score.total?'<div class="stats">'+stat(score.correct+' / '+score.total,'Correct answers')+stat(score.answered,'Attempted')+stat(score.total-score.answered,'Unanswered')+stat(Math.round(score.correct/score.total*100)+'%','Accuracy of all items')+'</div>':'<div class="notice">Open-ended responses can be reviewed, but this site does not assign official psychological scores or predict selection.</div>')+
 '<div class="actions">'+btn('Export text review','export-txt','solid')+btn('Export JSON','export-json')+btn('Print / Save PDF','print')+'</div>'+
 r.sections.map((s,si)=>'<div class="section-head"><h2>'+esc(s.name)+'</h2><span class="tag">'+(s.complete?'Completed':'In progress')+'</span></div><div class="notice">'+esc(lessonFor[s.id]??'Review your responses.')+'</div><div class="list">'+s.questions.map((q,i)=>'<div class="card review">'+formattedStem(String(i+1)+'. '+q.stem,'h3')+mediaHTML(q,true)+(q.map?mapHTML(q.map):'')+(q.detail?'<p>'+esc(q.detail)+'</p>':'')+(q.options?'<p class="'+(q.answer===q.correct?'correct':'incorrect')+'"><strong>'+(q.answer===q.correct?'Correct':q.answer==null?'Unanswered':'Incorrect')+'</strong> · Your answer: '+esc(q.answer==null?'—':q.options[q.answer])+'</p><p>Correct answer: '+esc(q.options[q.correct])+' · '+esc(q.explanation)+'</p>':'<p><strong>Your response:</strong> '+esc(q.answer||'Not recorded (paper / spoken or skipped)')+'</p>'+Object.entries(q.notes||{}).map(([k,v])=>'<p>'+esc(k)+': '+esc(v)+'</p>').join('')+(q.reference?'<p><strong>Reference:</strong> '+esc(q.reference)+'</p>':''))+'</div>').join('')+'</div>').join('');
 })}
function historyPage(){openView('history',()=>{let h=history();view.innerHTML=heading('Practice history',isAccount()?'Attempt records are saved to your private account.':'Attempt records are saved in this browser. Export reviews for your own analysis.')+(h.length?'<div class="list">'+h.map((r,i)=>{let s=objectiveSummary(r);return '<div class="list-row"><div><h3>'+esc(r.sections.map(x=>x.name).join(' + '))+'</h3><p>'+esc(new Date(r.date).toLocaleString())+' · '+(r.unfinished?'Unfinished':'Completed')+(s.total?' · '+s.correct+'/'+s.total+' correct':'')+'</p></div><div class="actions">'+btn('Review','review:'+i,'secondary')+'</div></div>'}).join('')+'</div><div class="section-head">'+btn('Clear history','clear-history','danger')+'</div>':'<div class="card empty"><h3>No attempts yet</h3><p>Complete a practice session to see its review here.</p>'+btn('Start practice','go:Screening','solid')+'</div>')})}
function download(name,body,type){let url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function exportText(r){let s=objectiveSummary(r);return ['SSB PRACTICE STUDIO — PRACTICE REVIEW','Date: '+r.date,'Status: '+(r.unfinished?'Unfinished':'Completed'),s.total?'Objective score: '+s.correct+'/'+s.total:'Open-ended exercise: no official score',...r.sections.flatMap(sec=>['\n'+sec.name,lessonFor[sec.id],...sec.questions.map((q,i)=>[i+1+'. '+q.stem,q.detail||'',q.options?'Options: '+q.options.join(' | '):'',q.options?'Answer: '+(q.answer==null?'Unanswered':q.options[q.answer])+'; Correct: '+q.options[q.correct]+'; '+q.explanation:'Response: '+(q.answer||'Not recorded'),...Object.entries(q.notes||{}).map(([k,v])=>k+': '+v),q.reference?'Reference: '+q.reference:''].filter(Boolean).join('\n'))])].join('\n')}
function openDB(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB){reject(new Error('Browser storage unavailable'));return}const req=indexedDB.open('ssb-studio-private-v3',1);req.onupgradeneeded=()=>{req.result.createObjectStore('documents',{keyPath:'hash'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return dbPromise}
async function dbRequest(mode,fn){let db=await openDB();return new Promise((resolve,reject)=>{let tx=db.transaction('documents',mode),req=fn(tx.objectStore('documents')),result;req.onsuccess=()=>result=req.result;req.onerror=()=>reject(req.error);tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
async function loadDocs(){if(isAccount()){localDocuments=window.AccountWorkspace.documents();return}try{const list=await dbRequest('readonly',s=>s.getAll())||[];if(!isAccount())localDocuments=list}catch{if(!isAccount())localDocuments=[]} }
async function documentBlob(doc){return doc.cloud?window.AccountWorkspace.getDocument(doc):doc.blob}
async function fingerprint(f){let buf=await f.arrayBuffer();if(globalThis.crypto?.subtle){let digest=await crypto.subtle.digest('SHA-256',buf);return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')}let h=2166136261;for(let b of new Uint8Array(buf))h=Math.imul(h^b,16777619);return 'local-'+buf.byteLength+'-'+(h>>>0).toString(16)}
const normalName=n=>n.toLowerCase().replace(/\s+/g,' ').trim();
function resolveDoc(r){return localDocuments.find(d=>r.hash===d.hash||normalName(r.name)===normalName(d.name))}
function resourceLinks(r){let refs=window.PRIVATE_SOURCE_LINKS?.[r.name]||{};const link=(url,label)=>'<a class="source-link secondary" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';return (refs.drive?link(refs.drive,'Open original · Drive'):'')+(refs.library?link(refs.library,refs.drive?'Saved copy · Library':'Open original · Library'):'')}
function resourceRow(r){let doc=resolveDoc(r),idx=window.RESOURCE_CATALOG.indexOf(r),links=resourceLinks(r);return '<div class="list-row"><div style="min-width:0"><h3 class="filename">'+esc(r.name)+'</h3><p class="metadata">'+esc(r.category||'Personal')+' · '+esc(r.tag||'File')+(r.pages?' · '+r.pages+' pages':'')+(r.size?' · '+size(r.size):'')+(doc?' · <span class="tick">'+(doc.cloud?'Private account copy':'Offline copy saved')+'</span>':links?' · Original source available (account access required)':' · '+esc(r.source||'Not attached'))+'</p></div><div class="actions">'+links+(doc?btn('Open offline copy','doc:'+doc.hash,'secondary'):btn(links?'Save offline copy':'Add own copy','attach:'+idx))+'</div></div>'}
const publicSources=[
 {title:'UPSC previous-year NDA written papers',desc:'Official Mathematics and General Ability Test papers. These are written-exam papers, not SSB centre papers.',url:'https://www.upsc.gov.in/exam-documents/question-papers/?field_exam_name_value=National+Defence'},
 {title:'UPSC examination notice · selection format',desc:'Official explanation of the Stage I and Stage II process.',url:'https://www.upsc.gov.in/active-examinations/national-defence-academy-and-naval-academy-examination-ii-2026/'},
 {title:'OpenStax · Prealgebra',desc:'Free online mathematics textbook for proportions, fractions, arithmetic and other reasoning foundations.',url:'https://openstax.org/books/prealgebra-2e/pages/1-introduction'},
 {title:'Press Information Bureau',desc:'Government releases and explainers for discussion, lecturette and general awareness. Cross-check news with independent sources.',url:'https://www.pib.gov.in/indexm.aspx?lang=1&reg=1'},
 {title:'Constitution of India',desc:'Government-published text for civics and general awareness.',url:'https://www.legislative.gov.in/static/uploads/2025/07/c9fe9c9b6840524844316f74bb1c556c.pdf'}
];
const studyNotes={
 oir:['Number and alphabet series: test differences, ratios, alternating patterns and positional changes.','For coding questions, infer the rule on the example before applying it.','For mirror questions, reverse the correct axis; for rotation questions, rotate every feature together.','Work through the options, then reveal the explanation. Use timed mocks once the method is familiar.'],
 ppdt:['Observe the scene before deciding what is happening.','Identify a plausible central character, setting and goal.','Write a coherent story grounded in visible cues, then practise a concise spoken narration.'],
 tat:['Separate things actually visible from assumptions.','Describe a credible situation, action and outcome.','Practise different everyday settings. Avoid memorised or formulaic stories.'],
 wat:['Read a word and write one natural, relevant sentence.','Avoid forcing an artificial positive response.','Review clarity, meaning and whether your response matches the word.'],
 srt:['Identify what needs attention and what information is missing.','Choose a practical, safe response; seek appropriate help when necessary.','Be concise and honest about what the character can realistically do.'],
 sd:['Think about strengths, areas for improvement and specific examples.','Reflect on the perspectives of family, teachers, friends and yourself.','Use concrete observations rather than memorising a model description.'],
 gd:['State a clear viewpoint, then support it with a relevant reason or example.','Consider different perspectives and distinguish evidence from an opinion.','Listen, build on other views and disagree respectfully.'],
 gpe:['Read the scenario and identify the people, constraints and deadlines.','Describe a feasible plan, allocate responsibilities and explain the priorities.','Check assumptions, travel time, communication and safe escalation.'],
 lecturette:['Choose one topic and define the central issue.','Structure the talk with a brief introduction, two or three supported points and a conclusion.','Practise speaking aloud with a timer and avoid memorising a speech.'],
 teamwork:['Think through roles, resources and communication.','Invite varied ideas and give teammates room to contribute.','Reflect on cooperation and how to respond to a setback.'],
 ciq:['Answer truthfully, directly and with relevant examples.','When asked several questions, listen carefully and answer in order.','Review what you know about yourself, your education and interests.'],
 gk:['Use the learning sources below for current information.','Separate facts from interpretations and keep dates in mind.','Try answering before revealing the reference note.']
};
let bankModule='oir',bankQuery='',bankPaper='all',bankPage=0;
function bankEntries(id){return papers(id).flatMap((p,i)=>p.questions.map((q,j)=>({q,paper:p.name,paperIndex:i,index:j+1})))}
function bankMatches(id,query='',paper='all'){let needle=query.trim().toLowerCase();return bankEntries(id).filter(x=>(paper==='all'||String(x.paperIndex)===String(paper))&&(!needle||[x.q.stem,x.q.topic,x.q.detail,x.paper].join(' ').toLowerCase().includes(needle)))}
function library(){
 openView('library',()=>{
 const stage=filterCategory;
 const mods=MODULES.filter(m=>stage==='All resources'||m.stage===stage);
 view.innerHTML=heading('Online study library','Read the complete built-in practice collection, revise concepts and start timed tests. No PDF upload or account required.')+
 '<div class="stats">'+stat(MODULES.length,'Study modules')+stat(MODULES.reduce((n,m)=>n+papers(m.id).length,0),'Ready-to-use papers')+stat(MODULES.reduce((n,m)=>n+bankEntries(m.id).length,0),'Questions and prompts')+'</div>'+
 '<div class="section-head"><h2>Study by module</h2><select aria-label="Filter study modules" id="libraryStage">'+['All resources','Screening','Psychology','GTO','Interview','Knowledge'].map(x=>'<option '+(x===stage?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></div>'+
 '<div class="grid two">'+mods.map(m=>'<article class="card study-module"><div class="tile-top"><span class="tag">'+esc(m.short)+'</span><small>'+bankEntries(m.id).length+' items</small></div><h3>'+esc(m.title)+'</h3><p>'+esc(m.desc)+'</p><div class="actions">'+btn('Read practice bank','bank:'+m.id,'solid')+btn('Timed tests','module:'+m.id,'secondary')+'</div></article>').join('')+'</div>'+
 '<div class="section-head"><h2>Public learning sources</h2></div><div class="list">'+publicSources.map(r=>'<article class="list-row"><div><h3>'+esc(r.title)+'</h3><p>'+esc(r.desc)+'</p></div><a class="source-link secondary" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Open source</a></article>').join('')+'</div>'+
 '<details class="card bibliography"><summary>Source bibliography · '+window.RESOURCE_CATALOG.length+' reference titles</summary><p class="sub">These titles identify private study references, not hosted files. Some publications require separate access from their rights holder.</p><ul>'+window.RESOURCE_CATALOG.map(r=>'<li>'+esc(r.name)+' <small>· '+esc(r.tag)+'</small></li>').join('')+'</ul></details>'+
 (isAccount()&&window.AccountWorkspace?.references().length?'<div class="section-head"><h2>Your private source library</h2></div><p class="sub">Original files open in your Drive or ChatGPT Library, subject to their existing access permissions. The practice bank includes your original timed papers.</p><div class="list">'+window.AccountWorkspace.references().map(x=>'<article class="list-row"><div><h3>'+esc(x.title)+'</h3><p>'+ (x.seed?'Preloaded reference':'Saved reference')+'</p></div><a class="source-link secondary" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Open original</a></article>').join('')+'</div>':'')+
 '<div class="section-head"><h2>Your own saved files</h2>'+btn('Open personal files','go:import','secondary')+'</div><p class="sub">Your saved files are separate from the shared collection. In account mode they are saved privately online; in guest mode they stay on this device.</p>';
 $('libraryStage').onchange=e=>{filterCategory=e.target.value;library()};
 })
}
function showBank(id,reset=true){
 if(!moduleFor(id))return library();
 if(reset){bankModule=id;bankQuery='';bankPaper='all';bankPage=0}
 const m=moduleFor(id);
 openView('library',()=>{
 view.innerHTML=btn('‹ Study library','go:library','back')+heading(m.title+' · Study bank','Untimed reading and revision · '+bankEntries(id).length+' original practice items')+
 '<div class="card study-guide"><h2>Study guide</h2><ul>'+studyNotes[id].map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>'+
 '<div class="section-head"><h2>Practice material</h2>'+btn('Start timed tests','module:'+id,'solid')+'</div>'+
 '<div class="filters bank-filters"><input id="bankSearch" aria-label="Search questions" placeholder="Search questions, topics or papers" value="'+esc(bankQuery)+'"><select aria-label="Select practice paper" id="bankPaper"><option value="all">All papers</option>'+papers(id).map((p,i)=>'<option value="'+i+'" '+(String(bankPaper)===String(i)?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></div>'+
 '<div class="bank-meta" id="bankMeta"></div><div id="bankList" class="list"></div><div id="bankPager" class="actions bank-pager"></div>';
 $('bankSearch').oninput=e=>{bankQuery=e.target.value;bankPage=0;renderBank()};
 $('bankPaper').onchange=e=>{bankPaper=e.target.value;bankPage=0;renderBank()};renderBank();
 })
}
function renderBank(){
 const list=bankMatches(bankModule,bankQuery,bankPaper), pageSize=20, pages=Math.max(1,Math.ceil(list.length/pageSize));bankPage=Math.max(0,Math.min(bankPage,pages-1));let start=bankPage*pageSize;
 $('bankMeta').textContent=list.length?('Showing '+(start+1)+'–'+Math.min(start+pageSize,list.length)+' of '+list.length+' items'):'No matching items';
 $('bankList').innerHTML=list.slice(start,start+pageSize).map(({q,paper,paperIndex,index})=>'<article class="card study-question"><div class="study-question-head"><span class="tag">'+esc(q.topic||moduleFor(bankModule).short)+'</span><span class="muted">'+esc(paper)+' · '+index+'</span></div>'+formattedStem(q.stem,'h3')+mediaHTML(q,true)+(q.blank?'<div class="blankpic"></div>':'')+(q.detail?'<p>'+esc(q.detail)+'</p>':'')+(q.map?mapHTML(q.map):'')+(q.options?'<ol class="bank-options" type="A">'+q.options.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><details class="answer-reveal"><summary>Reveal answer and explanation</summary><p><strong>'+esc(q.options[q.correct])+'</strong> — '+esc(q.explanation)+'</p></details>':'')+(q.reference?'<details class="answer-reveal"><summary>Reveal reference note</summary><p>'+esc(q.reference)+'</p></details>':'')+'<div class="actions">'+btn('Practice this paper','prep:'+bankModule+':'+paperIndex,'secondary')+'</div></article>').join('')||'<div class="card empty"><h3>No matching material</h3><p>Try another search or select all papers.</p></div>';
 $('bankPager').innerHTML=(bankPage>0?btn('Previous page','bank-page:'+(bankPage-1),'secondary'):'')+'<span class="muted">Page '+(bankPage+1)+' of '+pages+'</span>'+(bankPage+1<pages?btn('Next page','bank-page:'+(bankPage+1),'solid'):'');
}
function personalRows(){
 return localDocuments.length?localDocuments.map(d=>'<div class="list-row"><div style="min-width:0"><h3 class="filename">'+esc(d.name)+'</h3><p class="metadata">'+esc(d.category||'Personal')+' · '+size(d.size)+' · '+(d.cloud?'Private cloud copy':'Saved on this device')+'</p></div>'+btn('Open saved file','doc:'+d.hash,'solid')+'</div>').join(''):'<div class="notice">No personal files saved on this device yet. To read the built-in material, open the online study library.</div>';
}

async function attachFiles(files,categoryOverride){
 if(isAccount())return window.AccountWorkspace.attach(files,categoryOverride);
 await loadDocs();
 const added=[],existing=[],failed=[];
 for(const f of Array.from(files)){
  try{
   const hash=await fingerprint(f),saved=localDocuments.find(d=>d.hash===hash);
   if(saved){existing.push(saved);continue}
   const match=window.RESOURCE_CATALOG.find(r=>r.hash===hash||normalName(r.name)===normalName(f.name));
   const doc={hash,name:f.name,category:categoryOverride||match?.category||'Personal',tag:match?.tag||'Private resource',size:f.size,type:f.type||(/\.pdf$/i.test(f.name)?'application/pdf':'application/octet-stream'),blob:f};
   await dbRequest('readwrite',s=>s.put(doc));localDocuments.push(doc);added.push(doc);
  }catch(e){console.error(e);failed.push(f.name)}
 }
 return {added,existing,failed};
}
function attachmentResult(res){
 const total=res.added.length+res.existing.length;
 let msg=[res.added.length?res.added.length+' new file(s) saved':'',res.existing.length?res.existing.length+' already saved — no need to upload again':'',res.failed.length?res.failed.length+' could not be saved':''].filter(Boolean).join(' · ');
 if(total===1&&!res.failed.length){viewDocument((res.added[0]||res.existing[0]).hash);toast(res.existing.length?'Already saved. Opening your existing copy.':'File saved. Opening it now.')}
 else {importPage();$('importStatus').textContent=msg;toast(msg||'No files selected.')}
}
async function viewDocument(hash){let doc=localDocuments.find(d=>d.hash===hash);if(!doc)return toast('This copy is no longer available.');const mark=window.AccountWorkspace?.identity();let blob;try{blob=await documentBlob(doc)}catch(e){return toast('Could not open file: '+e.message)}if(mark!==window.AccountWorkspace?.identity())return;openView('import',()=>{objectUrl=URL.createObjectURL(blob);let isPDF=doc.type==='application/pdf'||/\.pdf$/i.test(doc.name),isImage=doc.type.startsWith('image/');view.innerHTML=btn('‹ My saved files','go:import','back')+heading(doc.name,(doc.cloud?'Private cloud file · ':'Private local file · ')+size(doc.size))+'<div class="actions"><a class="solid" style="padding:11px 16px;text-decoration:none;border-radius:8px" href="'+esc(objectUrl)+'" target="_blank" rel="noopener">Open file</a><a href="'+esc(objectUrl)+'" download="'+esc(doc.name)+'">Download own file</a>'+btn(doc.cloud?'Remove cloud copy':'Remove local copy','remove-doc:'+hash,'danger')+'</div>'+(isPDF?'<div class="notice">If your mobile browser cannot display an embedded PDF, use Open file or Download own file.</div><iframe title="Private PDF viewer" class="docframe" src="'+esc(objectUrl)+'"></iframe>':isImage?'<img class="pic" src="'+esc(objectUrl)+'" alt="Your local picture">'+btn('Use this picture in PPDT','own-picture:'+hash,'solid'):'<div class="notice">This file type can be opened or saved from your own local copy.</div>')})}
function importPage(){openView('import',()=>{view.innerHTML=heading('My saved files',isAccount()?'Files saved here sync privately to your account.':'Optional personal files are stored only in your browser. Sign in to sync across devices.')+'<div class="actions">'+btn('Open online study library','go:library','solid')+btn('Import a new PDF (optional)','go:pdf-builder','secondary')+btn('My account','go:account','secondary')+'</div><div class="section-head"><h2>'+(isAccount()?'Saved to my account':'Already saved on this device')+'</h2><span class="tag">'+localDocuments.length+' files</span></div><div class="list">'+personalRows()+'</div><div class="section-head"><h2>Optional additions</h2></div>'+
 '<div class="grid two"><div class="card"><h2>Add a personal file</h2><p class="sub">For your own private reading only. If the file is already saved, its existing copy opens instead of creating a duplicate.</p><div class="field"><label>Category</label><select id="attachCategory"><option value="">Auto-detect from catalog</option>'+['Screening','Psychology','GTO','Interview','Knowledge','Personal'].map(x=>'<option>'+x+'</option>').join('')+'</select></div><div class="uploadbox" style="margin-top:15px"><strong>Select one or more files</strong><p>'+(isAccount()?'Files are saved to your private account. Maximum 50 MB per file.':'Files stay in this browser.')+'</p>'+(isAccount()?'<label class="inline"><input id="cloudFileRights" type="checkbox"> I may store these files privately online.</label>':'')+'<input id="files" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.zip,.md,.html"></div><p id="importStatus" class="sub"></p></div>'+
 '<div class="card"><h2>Custom test paper</h2><p class="sub">Paste your own or permission-cleared text prompts, one per line, to create a timed interactive paper. Repeated prompts are skipped.</p><div class="fields"><div class="field"><label>Module</label><select id="importModule">'+MODULES.filter(m=>!['oir','ppdt','tat','gpe','lecturette'].includes(m.id)).map(m=>'<option value="'+m.id+'">'+esc(m.short)+'</option>').join('')+'</select></div><div class="field"><label>Paper name</label><input id="importTitle" placeholder="My practice paper"></div><div class="field"><label>Prompts (one per line)</label><textarea id="importPrompts" placeholder="Type or paste original prompts here…"></textarea></div>'+btn('Create paper','save-custom','solid')+'</div></div></div>'+
 '<div class="section-head"><h2>More question formats</h2></div><div class="card"><h3>Original OIR paper (JSON)</h3><p>Import an original or permission-cleared OIR question set. Each question must have a stem, four different options, a zero-based correct index and an explanation.</p><textarea id="oirJson" placeholder=\'[{"stem":"What is 4 + 7?","options":["9","10","11","12"],"correct":2,"explanation":"4 + 7 = 11"}]\'></textarea><div class="actions">'+btn('Import OIR JSON','import-oir','secondary')+btn('Save example template','sample-json')+'</div></div>'+
 '<div class="notice">'+(isAccount()?'Your workspace is private to your signed-in account. Use only original or permission-cleared content for test generation.':'Guest resources stay on this device. Sign in to use the private cloud workspace.')+'</div>';
 $('files').onchange=async e=>{if(isAccount()&&!$('cloudFileRights').checked){e.target.value='';return toast('Confirm private storage permission first.')} const mark=window.AccountWorkspace?.identity();$('importStatus').textContent='Attaching files…';try{let res=await attachFiles(e.target.files,$('attachCategory').value);if(mark===window.AccountWorkspace?.identity())attachmentResult(res)}catch(err){toast('File not saved: '+err.message)}finally{e.target.value=''}} })}
function normalized(s){return String(s).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function existingStems(id){return new Set(papers(id).flatMap(p=>p.questions.map(q=>normalized(q.stem))))}
async function saveCustom(){let id=$('importModule').value,title=$('importTitle').value.trim()||'Custom '+moduleFor(id).short,lines=$('importPrompts').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),seen=existingStems(id),unique=lines.filter(x=>{let k=normalized(x);if(!k||seen.has(k))return false;seen.add(k);return true});if(!unique.length)return toast('No new prompts found.');let q=unique.slice(0,200);let p=pack(title,q.map(simple),id==='wat'?15:id==='srt'?Math.max(60,q.length*30):Math.max(60,q.length*60),id==='wat'?'per':'total');let candidate=[...imported,{module:id,paper:p}];const mark=window.AccountWorkspace?.identity();try{await store('papers',candidate);if(mark!==window.AccountWorkspace?.identity())return;imported=candidate;toast(p.questions.length+' unique prompts added.');modulePage(id)}catch(e){toast('Could not save paper: '+e.message)}}
async function importOir(){try{let a=JSON.parse($('oirJson').value),seen=existingStems('oir');if(!Array.isArray(a)||a.length>200||!a.length)throw Error('Enter an array of 1–200 questions.');let valid=[];for(let q of a){if(typeof q.stem!=='string'||!q.stem.trim()||!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>typeof o!=='string'&&typeof o!=='number')||new Set(q.options.map(String)).size!==4||!Number.isInteger(q.correct)||q.correct<0||q.correct>3||typeof q.explanation!=='string')throw Error('Invalid question format. Check the template.');let k=normalized(q.stem);if(seen.has(k))continue;seen.add(k);valid.push({stem:q.stem,options:q.options.map(String),correct:q.correct,explanation:q.explanation,topic:'Custom'})}if(!valid.length)throw Error('No unique questions found.');const candidate=[...imported,{module:'oir',paper:pack('Custom OIR '+(imported.length+1),valid,Math.max(60,valid.length*30))}];const mark=window.AccountWorkspace?.identity();await store('papers',candidate);if(mark!==window.AccountWorkspace?.identity())return;imported=candidate;toast(valid.length+' original questions imported.');modulePage('oir')}catch(e){toast(e.message)}}
async function ownPicture(hash){let doc=localDocuments.find(d=>d.hash===hash);if(!doc)return;try{const mark=window.AccountWorkspace?.identity();let blobUrl=URL.createObjectURL(await documentBlob(doc)),img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=blobUrl});let canvas=document.createElement('canvas'),ratio=Math.min(1,800/img.width,800/img.height);canvas.width=Math.round(img.width*ratio);canvas.height=Math.round(img.height*ratio);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(blobUrl);let data=canvas.toDataURL('image/jpeg',.62);if(mark!==window.AccountWorkspace?.identity())return;if(imported.some(p=>p.paper.questions.some(q=>q.hash===hash)))return toast('This picture is already in the practice bank.');if(isAccount()&&!confirm('Confirm you created this picture or have permission to turn it into a practice prompt.'))return;const candidate=[...imported,{module:'ppdt',paper:pack('Personal picture · '+doc.name,[{stem:'Personal picture',image:data,hash}],0,'ppdt')}];await store('papers',candidate);if(mark!==window.AccountWorkspace?.identity())return;imported=candidate;toast('Picture added to PPDT.');modulePage('ppdt')}catch{toast('Could not open this picture.')}}

document.addEventListener('click',async e=>{
 let b=e.target.closest('[data-view],[data-action]');if(!b||b.disabled)return;
 if(b.dataset.view){navigate(b.dataset.view);return}
 let [act,a,c]=b.dataset.action.split(':');
 switch(act){
 case 'go':navigate(a);break;
 case 'filter':filterCategory=a;filterText='';library();break;
 case 'module':modulePage(a);break;
 case 'random':{const pp=papers(a);if(!pp.length)return toast('No practice papers available.');const i=Math.floor(Math.random()*pp.length);if(pp[i].mode==='speech')prep(a,i);else await beginReady([makeSection(a,i)],a!=='oir',b);break}
 case 'prep':prep(a,+c);break;
 case 'quick':{const p=papers(a)[+c];if(!p)return;if(p.mode==='speech')prep(a,+c);else await beginReady([makeSection(a,+c)],a!=='oir',b);break}
 case 'start':await beginReady([makeSection(a,+c,+($('topicPick')?.value||0))],$('paperMethod').checked,b);break;
 case 'begin-combo':{let sels=[...document.querySelectorAll('.combo-pick')];if(sels.length===2&&sels[0].dataset.module===sels[1].dataset.module&&sels[0].value===sels[1].value){toast('Choose two different OIR papers.');return}await beginReady(sels.map(s=>makeSection(s.dataset.module,+s.value)), $('comboPaper').checked,b);break}
 case 'answer':if(exam?.active){activeSection().answers[exam.index]=+a;renderExam()}break;
 case 'prev':if(exam?.index>0){exam.index--;renderExam()}break;
 case 'next':if(exam?.active){if(exam.index<activeSection().paper.questions.length-1){exam.index++;renderExam()}else ask('Submit section?','You can review your responses when the test finishes.',()=>finishSection())}break;
 case 'jump':if(exam?.active){exam.index=+a;renderExam()}break;
 case 'advance':if(exam?.active)advancePhase();break;
 case 'finish':ask('Submit this section?','The section will close and the next section or review will open.',()=>finishSection());break;
 case 'stop':ask('End entire mock?','The current attempt will be saved as unfinished.',()=>finishReport(true));break;
 case 'review':showReport(history()[+a]);break;
 case 'export-txt':download('SSB_Practice_Review.txt',exportText(lastReport),'text/plain;charset=utf-8');break;
 case 'export-json':download('SSB_Practice_Review.json',JSON.stringify(lastReport,null,2),'application/json');break;
 case 'print':window.print();break;
 case 'clear-history':ask('Clear history?',isAccount()?'This deletes your account’s saved attempts.':'This deletes all attempts saved on this device.',async()=>{try{await store('history',[]);historyPage()}catch(e){toast('Could not clear history: '+e.message)}});break;
 case 'pdf-builder':window.PDFStudio.open(a);break;
 case 'bank':showBank(a);break;
 case 'bank-page':bankPage=+a;renderBank();$('bankMeta').scrollIntoView?.({behavior:'smooth'});break;
 case 'doc':viewDocument(a);break;
 case 'attach':{importPage();$('files')?.click();break}
 case 'remove-doc':ask('Remove saved copy?','Your original file is not deleted.',async()=>{try{if(isAccount())await window.AccountWorkspace.removeDocument(a);else await dbRequest('readwrite',s=>s.delete(a));localDocuments=localDocuments.filter(d=>d.hash!==a);importPage()}catch(e){toast('File not removed: '+e.message)}});break;
 case 'save-custom':saveCustom();break;
 case 'import-oir':importOir();break;
 case 'sample-json':download('OIR_Import_Template.json',JSON.stringify([{stem:'What is 4 + 7?',options:['9','10','11','12'],correct:2,explanation:'4 + 7 = 11'}],null,2),'application/json');break;
 case 'own-picture':await ownPicture(a);break;
 }
});
$('menu').onclick=()=>$('sidebar').classList.toggle('open');
document.addEventListener('visibilitychange',tick);
window.addEventListener('beforeunload',e=>{if(exam?.active){e.preventDefault();e.returnValue=''}});
window.addEventListener('hashchange',()=>{if(window.location?.hash==='#library')navigate('library');else if(window.location?.hash==='#pdf-builder')navigate('pdf-builder');else if(window.location?.hash==='#account')navigate('account')});
(async()=>{if(window.location?.hash==='#library')library();else if(window.location?.hash==='#pdf-builder')window.PDFStudio.open();else home();await loadDocs();if(current==='home')home();else if(current==='import')importPage()})();
