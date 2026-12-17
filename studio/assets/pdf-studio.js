/* PDF practice builder. Local, rule-based conversion of user-owned/permission-cleared documents. */
(() => {
 const scriptURL = typeof document !== 'undefined' && document.currentScript?.src;
 const engineDir = scriptURL ? new URL('vendor/pdfjs/',scriptURL).href : '';
 const assetDir = scriptURL ? new URL('./',scriptURL).href : '';
 let state=null, enginePromise=null, generation=0;
 const rules={
   oir:{size:40,seconds:n=>n*30,mode:'total'},
   ppdt:{size:1,seconds:()=>0,mode:'ppdt'},
   tat:{size:11,seconds:()=>0,mode:'tat'},
   wat:{size:60,seconds:()=>15,mode:'per'},
   srt:{size:60,seconds:n=>n*30,mode:'total'},
   sd:{size:5,seconds:()=>900,mode:'total'},
   gd:{size:1,seconds:()=>600,mode:'total'},
   lecturette:{size:4,seconds:()=>0,mode:'speech'},
   gpe:{size:1,seconds:()=>600,mode:'total'},
   teamwork:{size:1,seconds:()=>300,mode:'total'},
   ciq:{size:5,seconds:()=>480,mode:'total'},
   gk:{size:12,seconds:n=>n*60,mode:'total'}
 };
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const uniq=(list,key)=>{const seen=new Set();return list.filter(x=>{const k=key(x);if(!k||seen.has(k))return false;seen.add(k);return true})};
 const numbered=/^\s*(?:Q(?:uestion)?\.?\s*)?(\d{1,3})\s*[.)\]:-]\s*(.*)$/i;
 const header=/^(?:page\s*\d+(?:\s*of\s*\d+)?|\d+|answer\s*sheet|practice\s*(?:test|set|paper)?\s*\d*|word association test|situation reaction test|group discussion|lecturette topics|officer intelligence rating(?: test)?)$/i;
 const keyHeader=/^\s*(?:answer\s*keys?|solutions?\s*and\s*answers?)\s*[:\-]?\s*$/i;
 function linesOf(pages){return pages.flatMap(p=>p.lines.map(text=>({text:String(text).trim(),page:p.page}))).filter(x=>x.text&&!header.test(x.text))}
 function inferModule(name,pages){
   const n=(name+' '+pages.slice(0,2).flatMap(p=>p.lines.slice(0,7)).join(' ')).toLowerCase();
   const tests=[['ppdt',/\bpp\s*[&-]?\s*d\s*t\b|picture perception/],['tat',/\btat\b|thematic apperception/],['wat',/\bwat\b|word association/],['srt',/\bsrt\b|situation reaction/],['oir',/\boir\b|officer intelligence|reasoning/],['lecturette',/lecturette|lecturate|lectur(?:e|a)te/],['gpe',/\bgpe\b|group planning/],['gd',/\bgd\b|group discussion/],['ciq',/\bciq\b|interview questions/],['sd',/self[ -]description/],['teamwork',/teamwork|group cooperation/],['gk',/\bgk\b|general knowledge/]];
   const matched=tests.filter(([,re])=>re.test(n));if(matched.length===1)return matched[0][0];
   if(matched.length>1)return null;
   if(pages.flatMap(p=>p.lines).some(l=>/\([A-D]\)\s*.+\([A-D]\)/i.test(l)))return 'oir';
   return null;
 }
 function textLines(content){
   const result=[];let row='',lastY=null;
   for(const item of content.items||[]){
    if(typeof item.str!=='string')continue;
    const str=item.str.trim(),y=item.transform?.[5];
    if(row&&lastY!=null&&y!=null&&Math.abs(y-lastY)>3){result.push(row.trim());row=''}
    if(str)row+=(row?' ':'')+str;
    if(item.hasEOL&&row){result.push(row.trim());row=''}
    lastY=y??lastY;
   }
   if(row.trim())result.push(row.trim());return result;
 }
 function oirDrafts(pages){
  const entries=linesOf(pages),blocks=[],keys={};let block=null,inKey=false;
  function flush(){if(block&&block.parts.join(' ').trim())blocks.push(block);block=null}
  for(const line of entries){
   const t=line.text;
   if(keyHeader.test(t)){flush();inKey=true;continue}
   if(inKey){
    for(const m of t.matchAll(/(?:^|[\s,;])(?:Q\s*)?(\d{1,3})\s*[.)\-:=]\s*\(?([ABCD])\)?(?=$|[\s,;])/gi))keys[+m[1]]=m[2].toUpperCase();
    continue;
   }
   const m=t.match(numbered);
   if(m){flush();block={num:+m[1],page:line.page,parts:[m[2]]}}
   else if(block)block.parts.push(t);
  }flush();
  // Treat clearly separated "Question:" blocks as an alternate authored template.
  if(!blocks.length){let b=null;for(const row of entries){if(/^Question\s*:/i.test(row.text)){if(b)blocks.push(b);b={num:blocks.length+1,page:row.page,parts:[row.text.replace(/^Question\s*:/i,'')]}}else if(b)b.parts.push(row.text)}if(b)blocks.push(b)}
  return blocks.map(b=>{
   let source=b.parts.join('\n'),answer=source.match(/(?:^|\n)\s*(?:correct\s+)?answer\s*[:\-]?\s*\(?([ABCD])\)?(?:\s|$)/i),ex=source.match(/(?:^|\n)\s*explanation\s*[:\-]\s*([\s\S]*)/i);
   let text=source.replace(/(?:^|\n)\s*(?:correct\s+)?answer\s*[:\-]?[\s\S]*$/i,'').replace(/(?:^|\n)\s*explanation\s*[:\-][\s\S]*$/i,'');
   const marks=[...text.matchAll(/(?:^|\s)(?:\(([ABCD])\)|([ABCD])[.)])\s*/gi)],options=['','','',''];let stem=text;
   if(marks.length){stem=text.slice(0,marks[0].index).trim();for(let i=0;i<marks.length;i++){let m=marks[i],letter=(m[1]||m[2]).toUpperCase();options[letter.charCodeAt(0)-65]=text.slice(m.index+m[0].length,marks[i+1]?.index??text.length).trim().replace(/\s+/g,' ')}}
   const ans=answer?.[1]?.toUpperCase()||keys[b.num];
   return {stem:stem.replace(/\s+/g,' ').trim(),options,correct:ans?'ABCD'.indexOf(ans):null,explanation:ex?.[1]?.trim()||'',page:b.page,on:true};
  }).filter(q=>q.stem);
 }
 function watDrafts(pages){
  let out=[];for(const row of linesOf(pages)){
   let t=row.text.replace(/\b\d{1,3}[.)]\s*/g,' ').replace(/^[-•]\s*/,'');
   if(/^(?:set|paper|test|word\s+association)\b/i.test(t))continue;
   const words=t.split(/[\s,;|]+/).filter(Boolean);
   if(words.length>12||/[.!?:]/.test(t))continue;
   for(const w of words)if(/^\p{L}[\p{L}'’-]{1,30}$/u.test(w)&&!['wat','word','words','page','practice','sample'].includes(w.toLowerCase()))out.push({stem:w,page:row.page,on:true});
  }return out;
 }
 function openDrafts(id,pages){
  let lines=linesOf(pages),out=[],block=null,found=false;const push=()=>{if(block?.stem.trim())out.push(block);block=null};
  for(const r of lines){
   if(keyHeader.test(r.text)){push();break}
   if(/^\s*(?:answer|solution|response)\s*:/i.test(r.text))continue;
   let m=r.text.match(numbered),bullet=r.text.match(/^[•●▪–-]\s+(.+)$/);
   if(m||bullet){found=true;push();block={stem:(m?m[2]:bullet[1]),page:r.page,on:true};continue}
   if(block)block.stem+=' '+r.text;
  }push();
  if(!found){
   if(id==='gpe')out=pages.map(p=>({stem:p.lines.join(' ').trim(),page:p.page,on:true})).filter(q=>q.stem);
   else out=lines.filter(r=>r.text.length>=2&&r.text.length<=650).map(r=>({stem:r.text.replace(/^\s*[-•]\s*/,''),page:r.page,on:true}));
  }
  return out.filter(q=>q.stem.trim().length>1&&q.stem.length<=5000);
 }
 function parseDrafts(id,pages){return uniq(id==='oir'?oirDrafts(pages):id==='wat'?watDrafts(pages):openDrafts(id,pages),x=>norm(x.stem)).slice(0,200)}
 function ready(q,id){if(!q.on||!String(q.stem||'').trim())return false;if(id==='ppdt'||id==='tat')return !!q.image||!!q.blank;if(id==='oir')return q.options?.length===4&&q.options.every(x=>x.trim())&&new Set(q.options.map(norm)).size===4&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4;return true}
 function makePapers(id,drafts,title,blank=false){
  const rule=rules[id],selected=drafts.filter(q=>ready(q,id));
  const existing=papers(id).flatMap(p=>p.questions);
  const imageMode=id==='ppdt'||id==='tat';
  let seen=new Set(existing.map(q=>imageMode?q.image||'':norm(q.stem)));
  let clean=[];
  for(const raw of selected){const key=imageMode?raw.image||'':norm(raw.stem);if(!key||seen.has(key))continue;seen.add(key);
   const q={stem:raw.stem.trim(),sourcePage:raw.page};
   if(id==='oir'){q.options=raw.options.map(x=>x.trim());q.correct=raw.correct;q.explanation=raw.explanation?.trim()||'Answer key reviewed by the creator.';q.topic='Personal PDF practice'}
   if(raw.image)q.image=raw.image;
   clean.push(q);
  }
  const result=[];for(let i=0;i<clean.length;i+=rule.size){let qs=clean.slice(i,i+rule.size);if(id==='tat'&&blank&&qs.length===11)qs.push({stem:'Blank picture',blank:true});const name=title+(clean.length>rule.size?' · Set '+String(result.length+1).padStart(2,'0'):'');result.push({module:id,paper:pack(name,qs,rule.seconds(qs.length),rule.mode)})}
  return {sets:result,duplicates:selected.length-clean.length,items:clean.length};
 }
 async function engine(){
  if(!enginePromise)enginePromise=import(engineDir+'pdf.min.mjs').then(pdf=>{pdf.GlobalWorkerOptions.workerSrc=engineDir+'pdf.worker.min.mjs';return pdf}).catch(e=>{enginePromise=null;throw e});
  return enginePromise;
 }
 async function readPDF(file,first,last,target,onProgress){
  if(file.size>120*1024*1024)throw Error('PDF is larger than the 120 MB mobile safety limit. Split a permission-cleared document into smaller files.');
  const pdfjs=await engine();let task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true,wasmUrl:engineDir+'wasm/',useWasm:true,disableFontFace:false});
  let pdf;
  try{
   pdf=await task.promise;
   if(first>pdf.numPages)throw Error('The first page exceeds the document length ('+pdf.numPages+').');
   let max=Math.min(pdf.numPages,last||first+23,first+23),preview=[];
   // Inspect first few selected text layers solely to identify the type.
   for(let i=first;i<=Math.min(max,first+2);i++){
    let p=await pdf.getPage(i);try{preview.push({page:i,lines:textLines(await p.getTextContent())})}finally{p.cleanup()}
   }
   const id=target==='auto'?inferModule(file.name||'',preview):target;
   if(!id)throw Error('Could not confidently identify the module. Select OIR, PPDT, WAT or another module, then analyze again.');
   const imageMode=id==='ppdt'||id==='tat';if(imageMode)max=Math.min(max,first+11);
   const pages=[],drafts=[];let empty=0;
   for(let i=first;i<=max;i++){
    onProgress(i-first+1,max-first+1,id);
    let p=await pdf.getPage(i);
    try{
     if(imageMode){
      const unit=p.getViewport({scale:1}),scale=Math.min(1.7,1000/Math.max(unit.width,unit.height)),vp=p.getViewport({scale});
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(vp.width));canvas.height=Math.max(1,Math.round(vp.height));
      await p.render({canvasContext:canvas.getContext('2d'),canvas,viewport:vp,background:'white'}).promise;
      drafts.push({stem:(id==='ppdt'?'Personal PPDT picture':'Personal TAT picture')+' · page '+i,image:canvas.toDataURL('image/jpeg',.68),page:i,on:true});canvas.width=0;canvas.height=0;
     }else{
      const text=preview.find(x=>x.page===i)?.lines||textLines(await p.getTextContent());if(!text.some(x=>x.trim()))empty++;pages.push({page:i,lines:text});
     }
    }finally{p.cleanup()}
    await new Promise(r=>setTimeout(r,0));
   }
   return {id,drafts:imageMode?drafts:parseDrafts(id,pages),total:pdf.numPages,first,last:max,empty,imageMode};
  }finally{if(pdf)await pdf.destroy();else await task.destroy().catch(()=>{})}
 }
 async function currentFile(){
  let selected=$('pdfUpload')?.files?.[0];if(selected)return selected;
  if(state?.sampleFile)return state.sampleFile;
  const hash=$('pdfSaved')?.value;const doc=localDocuments.find(d=>d.hash===hash);
  if(doc){const blob=await documentBlob(doc);return {name:doc.name,size:blob.size,arrayBuffer:()=>blob.arrayBuffer()}}return null;
 }
 function open(target='auto'){
  ++generation;state={id:rules[target]?target:'auto',drafts:[],busy:false,warn:'',file:null,lastResult:null};
  openView('pdf-builder',()=>{
   view.innerHTML=btn('‹ My saved files','go:import','back')+heading('Import a new PDF (optional)','Use this only to create an additional test from your own or permission-cleared material. Existing practice papers are ready to start.')+'<div class="actions">'+btn('Start existing tests','go:home','solid')+'</div>'+
   '<div class="card pdf-setup"><h2>Choose your material</h2><div class="fields"><div class="field"><label for="pdfModule">Test module</label><select id="pdfModule"><option value="auto">Auto-detect</option>'+MODULES.map(m=>'<option value="'+m.id+'" '+(m.id===state.id?'selected':'')+'>'+esc(m.short)+' · '+esc(m.title)+'</option>').join('')+'</select></div><div class="field"><label for="pdfUpload">PDF file</label><input id="pdfUpload" type="file" accept=".pdf,application/pdf"></div>'+
   '<div class="field"><label for="pdfSaved">Or use a previously saved PDF</label><select id="pdfSaved"><option value="">Select a personal PDF</option>'+localDocuments.filter(d=>/\.pdf$/i.test(d.name)||d.type==='application/pdf').map(d=>'<option value="'+esc(d.hash)+'">'+esc(d.name)+'</option>').join('')+'</select></div><div class="field"><label for="pdfTitle">Name of practice set (optional)</label><input id="pdfTitle" placeholder="My practice paper"></div><div class="field"><label for="pdfFirst">First page</label><input id="pdfFirst" type="number" min="1" value="1"></div><div class="field"><label for="pdfLast">Last page (optional)</label><input id="pdfLast" type="number" min="1" placeholder="Auto range"></div></div>'+
   '<label class="pdf-rights"><input type="checkbox" id="pdfRights"> I created this material or have permission to convert it into practice questions for my own use.</label><div class="notice">PDF is processed on your device. Use a text PDF for written questions or one-picture-per-page PDF for PPDT/TAT. Scanned text, multi-column layouts and missing answer keys may need manual correction. Do not convert copyrighted books without permission.</div><div class="actions"><button id="pdfAnalyze" class="solid">Analyze PDF</button><button id="pdfSample" class="secondary">Try OIR sample PDF</button><button id="pdfPictureSample" class="secondary">Try picture sample PDF</button></div><p id="pdfStatus" class="sub" role="status"></p></div><section id="pdfReview"></section>';
   $('pdfUpload').onchange=()=>{state.sampleFile=null;state.drafts=[];$('pdfReview').innerHTML='';$('pdfSaved').value='';$('pdfRights').checked=false;$('pdfStatus').textContent='New file selected. Analyze to preview it.'};
   $('pdfSaved').onchange=()=>{state.sampleFile=null;state.drafts=[];$('pdfReview').innerHTML='';$('pdfUpload').value='';$('pdfRights').checked=false;$('pdfStatus').textContent='Saved file selected. Analyze to preview it.'};
   $('pdfAnalyze').onclick=analyze;
   $('pdfSample').onclick=()=>sample('oir');$('pdfPictureSample').onclick=()=>sample('ppdt');
   $('pdfModule').onchange=()=>{state.drafts=[];$('pdfReview').innerHTML='';$('pdfStatus').textContent='Select Analyze PDF to build a new preview.'};
   $('pdfFirst').onchange=$('pdfLast').onchange=()=>{state.drafts=[];$('pdfReview').innerHTML='';$('pdfStatus').textContent='Page range changed. Analyze again to preview it.'};
  });
 }
 async function sample(id){
  if(state.busy)return;const my=++generation;$('pdfStatus').textContent='Loading the original sample PDF…';
  try{const name=id==='oir'?'pdf-sample-oir.pdf':'pdf-sample-picture.pdf',response=await fetch(assetDir+name);if(!response.ok)throw Error('Sample could not load.');const blob=await response.blob();if(my!==generation||current!=='pdf-builder')return;state.sampleFile={name:'Original '+id.toUpperCase()+' demo.pdf',size:blob.size,arrayBuffer:()=>blob.arrayBuffer()};$('pdfUpload').value='';$('pdfSaved').value='';$('pdfModule').value=id;$('pdfRights').checked=true;$('pdfFirst').value='1';$('pdfLast').value='';$('pdfTitle').value='Original '+id.toUpperCase()+' demo';await analyze()}catch(e){if(current==='pdf-builder')$('pdfStatus').textContent=e.message}
 }
 async function analyze(){
  if(state.busy)return;
  if(!$('pdfRights').checked){$('pdfStatus').textContent='Confirm that you own the material or have conversion permission.';return}
  const identity=window.AccountWorkspace?.identity();let f;try{f=await currentFile()}catch(e){if(current==='pdf-builder')$('pdfStatus').textContent=e.message;return}if(identity!==window.AccountWorkspace?.identity()||current!=='pdf-builder')return;if(!f){$('pdfStatus').textContent='Choose a PDF or one of your saved files.';return}
  const first=Math.max(1,Math.floor(Number($('pdfFirst').value)||1)),last=Math.floor(Number($('pdfLast').value)||0);
  if(last&&last<first){$('pdfStatus').textContent='Last page must be at or after first page.';return}
  const my=++generation;state.busy=true;state.drafts=[];$('pdfReview').innerHTML='';for(const key of ['pdfAnalyze','pdfSample','pdfPictureSample','pdfModule','pdfUpload','pdfSaved','pdfFirst','pdfLast','pdfRights'])$(key).disabled=true;$('pdfStatus').textContent='Opening PDF securely on this device…';
  try{
   const r=await readPDF(f,first,last,$('pdfModule').value,(p,n,id)=>{if(my===generation&&current==='pdf-builder')$('pdfStatus').textContent='Analyzing '+moduleFor(id).short+' · page '+p+' of '+n+'…'});
   if(my!==generation||current!=='pdf-builder')return;
   state.id=r.id;state.lastResult=r;state.drafts=r.drafts;state.file=f;
   $('pdfModule').value=r.id;
   if(!$('pdfTitle').value)$('pdfTitle').value=(f.name||'My PDF').replace(/\.pdf$/i,'')+' · '+moduleFor(r.id).short;
   $('pdfStatus').textContent='Analyzed pages '+r.first+'–'+r.last+' of '+r.total+' · '+r.drafts.length+' draft items detected'+(r.empty?' · '+r.empty+' page(s) with no text layer':'')+'.'+(r.last<r.total?' Select another page range to continue.':'');
   renderReview();
  }catch(e){if(my===generation&&current==='pdf-builder')$('pdfStatus').textContent='Could not analyze: '+(e?.message||'PDF reading failed.')+' Check format or try a smaller page range.'}
  finally{if(my===generation&&current==='pdf-builder'){state.busy=false;for(const key of ['pdfAnalyze','pdfSample','pdfPictureSample','pdfModule','pdfUpload','pdfSaved','pdfFirst','pdfLast','pdfRights'])$(key).disabled=false}}
 }
 function renderReview(){
  const dest=$('pdfReview'),id=state.id,list=state.drafts;
  if(!list.length){dest.innerHTML='<div class="notice">No suitable prompts found. For scanned text, use a text-selectable PDF or OCR your own document first. You may also add an original custom paper in My saved files.</div>';return}
  dest.innerHTML='<div class="section-head"><h2>Review detected practice items</h2><span class="tag">'+list.length+' drafts</span></div><p class="sub">'+(id==='oir'?'Check each question, all four options, and its correct answer. Missing answer keys are never guessed.':'Check each item and deselect material that should not be part of the practice set.')+' '+(id==='ppdt'||id==='tat'?'Each page is shown as one picture. Multi-picture pages need to be cropped or rearranged before import.':'')+'</p><div class="actions pdf-review-actions"><button id="pdfAll" class="secondary">Select all</button><button id="pdfNone" class="secondary">Deselect all</button><span id="pdfReady" class="muted"></span></div>'+
  '<div class="list" id="pdfDrafts">'+list.map((q,i)=>'<article class="card pdf-draft"><label class="inline"><input data-draft="'+i+'" data-key="on" type="checkbox" '+(q.on?'checked':'')+'> Item '+(i+1)+' · PDF page '+esc(q.page??'—')+'</label>'+
   '<label for="pdfStem'+i+'">Prompt</label><textarea id="pdfStem'+i+'" data-draft="'+i+'" data-key="stem" rows="'+(q.image?'1':'2')+'">'+esc(q.stem)+'</textarea>'+
   (q.image?'<img loading="lazy" class="pic" src="'+esc(q.image)+'" alt="Personal page '+esc(q.page)+'">':'')+
   (id==='oir'?'<div class="fields">'+q.options.map((o,k)=>'<div class="field"><label>'+String.fromCharCode(65+k)+'</label><input data-draft="'+i+'" data-key="option-'+k+'" value="'+esc(o)+'"></div>').join('')+'<div class="field"><label>Correct option</label><select data-draft="'+i+'" data-key="correct"><option value="">Needs review</option>'+['A','B','C','D'].map((o,k)=>'<option value="'+k+'" '+(q.correct===k?'selected':'')+'>'+o+'</option>').join('')+'</select></div><div class="field"><label>Explanation (optional)</label><input data-draft="'+i+'" data-key="explanation" value="'+esc(q.explanation||'')+'"></div></div>':'')+'</article>').join('')+'</div>'+
  (id==='tat'?'<label class="inline"><input type="checkbox" id="pdfTatBlank" checked> Add a blank picture to a full 11-picture TAT set</label>':'')+
  '<div class="card pdf-save"><h3>Save private timed practice</h3><p>Sets use the selected module’s existing timers. Duplicates already in your bank are skipped. OIR requires a complete, reviewed answer key.</p><div class="actions"><button id="pdfSave" class="solid">Create practice sets</button><button id="pdfCancel" class="secondary">Discard preview</button></div><p id="pdfSaveStatus" role="status" class="sub"></p></div>';
  dest.oninput=e=>{let el=e.target,idx=Number(el.dataset.draft),key=el.dataset.key;if(!key||!list[idx])return;let q=list[idx];if(key==='on')q.on=el.checked;else if(key==='correct')q.correct=el.value===''?null:Number(el.value);else if(key.startsWith('option-'))q.options[Number(key.slice(7))]=el.value;else q[key]=el.value;updateReady()};
  $('pdfAll').onclick=()=>{list.forEach(q=>q.on=true);renderReview()};$('pdfNone').onclick=()=>{list.forEach(q=>q.on=false);renderReview()};
  $('pdfSave').onclick=save;
  $('pdfCancel').onclick=()=>{state.drafts=[];dest.innerHTML='';$('pdfStatus').textContent='Preview discarded.'};
  updateReady();
 }
 function updateReady(){let chosen=state.drafts.filter(q=>q.on),complete=chosen.filter(q=>ready(q,state.id)).length,missing=chosen.length-complete;$('pdfReady').textContent=complete+' ready'+(missing?' · '+missing+' need review':'');$('pdfSave').disabled=complete===0||missing>0}
 async function save(){
  if(!$('pdfRights').checked){$('pdfSaveStatus').textContent='Confirm conversion permission before saving.';return}
  const id=state.id,chosen=state.drafts.filter(q=>q.on);if(!chosen.length||chosen.some(q=>!ready(q,id))){$('pdfSaveStatus').textContent='Complete or deselect every incomplete item.';return}
  const title=$('pdfTitle').value.trim()||'Personal PDF · '+moduleFor(id).short;
  const result=makePapers(id,chosen,title,$('pdfTatBlank')?.checked);
  if(!result.sets.length){$('pdfSaveStatus').textContent='No new usable items. Identical material is already in your practice bank.';return}
  const candidate=[...imported,...result.sets];
  const identity=window.AccountWorkspace?.identity(),my=generation;$('pdfSave').disabled=true;try{await store('papers',candidate)}catch(e){if(my===generation&&current==='pdf-builder'){$('pdfSaveStatus').textContent='Could not save: '+e.message;$('pdfSave').disabled=false;}return}if(identity!==window.AccountWorkspace?.identity()||my!==generation||current!=='pdf-builder')return;
  imported=candidate;
  const firstIndex=papers(id).length-result.sets.length;
  let saveDest=$('pdfReview');saveDest.innerHTML='<div class="card"><h2>Practice sets created</h2><p class="sub">'+result.sets.length+' private set(s) · '+result.items+' new items'+(result.duplicates?' · '+result.duplicates+' duplicates skipped':'')+'. Start a timed practice now or find the papers in '+esc(moduleFor(id).short)+'.</p><div class="list">'+result.sets.map((x,i)=>'<div class="list-row"><div><h3>'+esc(x.paper.name)+'</h3><small>'+esc(testItems(x.paper))+' · '+esc(timeLabel(testDuration(x.paper)))+'</small></div>'+btn('Start practice','prep:'+id+':'+(firstIndex+i),'solid')+'</div>').join('')+'</div><div class="actions">'+btn('All '+moduleFor(id).short+' tests','module:'+id,'secondary')+btn('Build another PDF set','pdf-builder:'+id,'secondary')+'</div></div>';
  $('pdfStatus').textContent=isAccount()?'Saved to your private account.':'Saved privately in this browser.';state.drafts=[];toast('Practice sets created.');
 }
 window.PDFStudio={open,parseDrafts,inferModule,textLines,makePapers,ready,reset(){++generation;state=null}};
})();
