/* Bridges the online account workspace and existing guest-mode test engine. */
(() => {
 'use strict';
 const cloud=window.StudioCloud;
 let accountId=null,stamp=0,attempts=[],loadedPapers=[],links=[],restoring=false,pending=0,ownerMedia=false;
 const active=()=>accountId!==null && cloud.snapshot().user?.id===accountId;
 const identity=()=>stamp;
 function safeLicensedMedia(q){
   try {
     const u=new URL(q.image),src=new URL(q.photo.source);
     return u.protocol==='https:'&&!u.username&&!u.password&&['upload.wikimedia.org','thumb.wikimedia.org'].includes(u.hostname)&&u.pathname.startsWith('/wikipedia/commons/')&&src.protocol==='https:'&&!src.username&&!src.password&&src.hostname==='commons.wikimedia.org'&&src.pathname.startsWith('/wiki/File:')&&['photo','map'].includes(q.photo.kind)&&['Public domain','CC0 1.0'].includes(q.photo.license)&&typeof q.photo.title==='string'&&typeof q.photo.author==='string';
   }catch{return false}
 }
 const safePaper=x=>x&&MODULES.some(m=>m.id===x.module)&&x.paper&&typeof x.paper.name==='string'&&Array.isArray(x.paper.questions)&&x.paper.questions.length>0&&x.paper.questions.length<=200&&['total','per','ppdt','tat','speech'].includes(x.paper.mode)&&Number.isFinite(x.paper.seconds)&&x.paper.questions.every(q=>q&&typeof q.stem==='string'&&(!q.image||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(q.image)||safeLicensedMedia(q))&&(!q.options||(Array.isArray(q.options)&&q.options.length===4&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4)));
 function safeLink(value){try{const u=new URL(value.url);return typeof value.title==='string'&&u.protocol==='https:'&&!u.username&&!u.password&&['drive.google.com','docs.google.com','chatgpt.com'].includes(u.hostname)&&(u.hostname!=='chatgpt.com'||u.pathname==='/library')}catch{return false}}
 const safeAttempt=x=>x&&typeof x.id==='string'&&typeof x.date==='string'&&Array.isArray(x.sections)&&x.sections.every(sec=>sec&&typeof sec.name==='string'&&Array.isArray(sec.questions));
 function status(msg){const el=$('accountStatus');if(el)el.textContent=msg}
 function setLabel(){let p=$('workspaceMode');if(p)p.textContent=active()?'Private account':'Guest · this device'}
 function clearPrivate(){
   ++stamp;accountId=null;restoring=false;ownerMedia=false;loadedPapers=[];attempts=[];links=[];imported=[];localDocuments=[];lastReport=null;
   if(exam){exam.active=false;exam=null;clearInterval(timer)}
   window.PDFStudio.reset();if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null}
   if($('confirmDialog').open)$('confirmDialog').close();
   imported=guestRead('papers',[]);setLabel();
   open();loadDocs().catch(()=>{});
 }
 function assertSession(t){if(t!==stamp||!active())throw Error('Account changed. Sign in again.')}
 function documents(){if(!active())return [];return cloud.snapshot().items.filter(x=>x.kind==='file').map(x=>({hash:x.item_id,name:x.title,category:x.category,type:x.mime,size:x.byte_size,cloud:true,row:x}))}
 async function restore(){
   const u=cloud.snapshot().user;if(!u)throw Error('Sign in first.');
   if(restoring)return;if(exam?.active)throw Error('Finish your practice before switching accounts.');
   const t=++stamp;restoring=true;
   // Remove any guest view before loading account-owned objects.
   openView('account',()=>{view.innerHTML=heading('My account','Opening your private workspace…')});
   accountId=null;ownerMedia=false;imported=[];localDocuments=[];attempts=[];loadedPapers=[];lastReport=null;window.PDFStudio.reset();
   try{
     const rows=await cloud.refresh();
     const papers=[],history=[],savedLinks=[];
     // The server returns preloaded resources only for the verified provider identity.
     const seedRows=cloud.ownerLibrary?await cloud.ownerLibrary():[];
     if(t!==stamp||cloud.snapshot().user?.id!==u.id)throw Error('Account changed.');
     for(const row of seedRows){
       if(row.kind==='paper'&&safePaper(row.payload))papers.push(row.payload);
       else if(row.kind==='link'&&safeLink(row.payload))savedLinks.push({seed:true,...row.payload});
     }
     for(const row of rows.filter(x=>x.kind==='paper'||x.kind==='attempt'||x.kind==='link')){
       const value=await cloud.getJSON(row);
       if(t!==stamp||cloud.snapshot().user?.id!==u.id)throw Error('Account changed.');
       if(row.kind==='paper'&&safePaper(value)&&!papers.some(p=>JSON.stringify(p)===JSON.stringify(value)))papers.push(value);
       else if(row.kind==='attempt'&&safeAttempt(value))history.push(value);else if(row.kind==='link'&&safeLink(value)&&!savedLinks.some(l=>l.url===value.url))savedLinks.push({row,...value});
     }
     if(t!==stamp||cloud.snapshot().user?.id!==u.id)throw Error('Account changed.');
     accountId=u.id;ownerMedia=seedRows.some(r=>r.kind==='paper'&&r.payload?.paper?.questions?.some(q=>safeLicensedMedia(q)));links=savedLinks.sort((a,b)=>a.title.localeCompare(b.title));loadedPapers=papers;imported=papers.slice();attempts=history.sort((a,b)=>b.date.localeCompare(a.date));localDocuments=documents();setLabel();
   }catch(e){if(t===stamp){clearPrivate();status('Private workspace could not be loaded: '+e.message)}throw e}
   finally{if(t===stamp){restoring=false;open()}}
 }
 async function saveState(k,v){
   const t=stamp;assertSession(t);pending++;
   try{
    if(k==='papers'){
      const existing=new Set(loadedPapers.map(x=>JSON.stringify(x)));
      for(const x of v){if(existing.has(JSON.stringify(x)))continue;if(!safePaper(x))throw Error('Invalid paper.');await cloud.saveJSON('paper',x,x.paper.name,x.module);assertSession(t);loadedPapers.push(x);existing.add(JSON.stringify(x))}
      imported=loadedPapers.slice();
    }else if(k==='history'){
      if(!v.length){for(const row of cloud.snapshot().items.filter(x=>x.kind==='attempt')){await cloud.remove(row);assertSession(t)}attempts=[]}
      else {const ids=new Set(attempts.map(x=>x.id));for(const a of v){if(ids.has(a.id))continue;if(!safeAttempt(a))throw Error('Invalid attempt.');await cloud.saveJSON('attempt',a,a.sections.map(s=>s.name).join(' + '));assertSession(t);attempts.unshift(a);ids.add(a.id)}attempts.sort((a,b)=>b.date.localeCompare(a.date))}
    }else throw Error('Unsupported workspace state')
   }finally{pending--}
 }
 const readState=(k,d)=>k==='papers'?loadedPapers.slice():k==='history'?attempts.slice():d;
 async function attach(files,category){
   const t=stamp;assertSession(t);pending++;const added=[],existing=[],failed=[];
   try{
     for(const f of Array.from(files)){
       try{assertSession(t);const mime=f.type||(/\.pdf$/i.test(f.name)?'application/pdf':/\.txt$/i.test(f.name)?'text/plain':'');const blob=f.type===mime?f:new Blob([f],{type:mime});const result=await cloud.save('file',blob,f.name,category||'Personal');assertSession(t);const doc=documents().find(x=>x.hash===result.row.item_id);(result.duplicate?existing:added).push(doc)}
       catch(e){failed.push(f.name);if(t!==stamp)break}
     }
     assertSession(t);localDocuments=documents();return {added,existing,failed}
   }finally{pending--}
 }
 const getDocument=async doc=>{const t=stamp;assertSession(t);const blob=await cloud.get(doc.row);assertSession(t);return blob};
 async function removeDocument(hash){const t=stamp;assertSession(t);const row=cloud.snapshot().items.find(x=>x.kind==='file'&&x.item_id===hash);if(row)await cloud.remove(row);assertSession(t);localDocuments=documents()}
 function open(){
   openView('account',()=>{
     const snap=cloud.snapshot();
     if(!cloud.enabled()){
       view.innerHTML=heading('My account','Keep a private workspace across your devices.')+'<div class="card"><h2>Cloud account setup pending</h2><p>Secure server verification is not complete. Sign-in and cloud uploads are disabled until the database is ready. Guest practice and locally saved files remain available.</p>'+btn('Continue with guest practice','go:home','solid')+'</div>';return;
     }
     if(!snap.user){
       view.innerHTML=heading('Sign in','Open your private practice tests on any device.')+'<div class="card">'+(cloud.githubEnabled?.()?'<div class="actions"><button class="solid" id="accountGithub">Continue with GitHub</button></div><p class="sub">Already used GitHub? Sign in once here to set your website password.</p><hr>':'')+'<form id="accountForm"><div class="fields"><div class="field"><label for="accountEmail">Email</label><input id="accountEmail" type="email" required autocomplete="email"></div><div class="field"><label for="accountPassword">Password</label><input id="accountPassword" type="password" required autocomplete="current-password"></div></div><div class="actions"><button class="solid" type="submit">Sign in</button><button id="accountCreate" type="button">Create account</button></div></form><p id="accountStatus" class="sub" role="status"></p><p class="sub">New accounts require email confirmation. Existing GitHub users can set a website password after signing in.</p></div>';
       async function authenticate(signup){
         const form=$('accountForm');if(!form.reportValidity())return;const email=$('accountEmail').value.trim(),password=$('accountPassword').value;
         if(signup&&password.length<8)return status('Choose at least 8 characters for a new account.');
         form.querySelectorAll('button').forEach(x=>x.disabled=true);status(signup?'Creating account…':'Signing in…');
         try{const msg=await cloud.login(email,password,signup);form.reset();if(cloud.snapshot().user)await restore();else status(msg)}
         catch(e){status(!signup&&/invalid login credentials/i.test(e.message)?'Email or password not recognised. If you started with GitHub, use Continue with GitHub once, then set a website login password.':e.message)}finally{form.querySelectorAll('button').forEach(x=>x.disabled=false)}
       }
       if(cloud.githubEnabled?.())$('accountGithub').onclick=async()=>{const button=$('accountGithub');button.disabled=true;status('Connecting to GitHub…');try{await cloud.loginGithub()}catch(e){status(e.message);button.disabled=false}};$('accountForm').onsubmit=e=>{e.preventDefault();authenticate(false)};$('accountCreate').onclick=()=>authenticate(true);return;
     }
     if(!active()){
       view.innerHTML=heading('My account','Your sign-in is verified. Open your private workspace.')+'<div class="card"><p>'+esc(snap.user.email||'Signed in')+'</p><button class="solid" id="accountRestore">Open private workspace</button><button id="accountLogout">Sign out</button><p id="accountStatus" role="status" class="sub"></p></div>';
       $('accountRestore').onclick=()=>restore().catch(e=>status(e.message));$('accountLogout').onclick=()=>cloud.logout().catch(e=>status(e.message));return;
     }
     view.innerHTML=heading('My account','Signed in · '+(snap.user.email||'Private workspace'))+'<div class="stats">'+stat(localDocuments.length,'Saved files')+stat(imported.length,'Private papers')+stat(attempts.length,'Saved attempts')+stat(links.length,'Source references')+'</div><div class="card"><h2>Your private workspace</h2><div class="actions">'+btn('Start practice','go:home','solid')+btn('My saved files','go:import','secondary')+btn('Practice history','go:history','secondary')+'<button id="accountRefresh">Refresh workspace</button><button id="accountLogout">Sign out</button></div><p id="accountStatus" class="sub" role="status"></p></div><div class="card"><h2>Set login password</h2><p>Set a password once for your existing verified account. Then use this email and password on other devices instead of GitHub.</p><form id="passwordForm"><div class="field"><label for="newLoginPassword">New website password</label><input id="newLoginPassword" type="password" minlength="12" required autocomplete="new-password" placeholder="At least 12 characters"></div><label class="inline"><input type="checkbox" id="showLoginPassword"> Show password</label><button type="submit" id="saveLoginPassword" class="solid">Save login password</button></form><p id="passwordStatus" role="status" class="sub"></p></div><details class="card"><summary>Manage saved files and source references</summary><h2>Bring files from this device</h2><p>Copy your previously saved, permission-cleared files and original practice sets into this account. Existing identical content is skipped. No files are shared publicly.</p><label class="inline"><input id="accountMigrateRights" type="checkbox"> I have permission to store and use these materials in my private online workspace.</label><div class="actions"><button id="accountMigrate" class="secondary">Copy eligible local files and sets</button></div><p id="accountMigrateStatus" role="status" class="sub"></p><h2>Private source links</h2><p>Keep a link to a file in your own Drive or Library without copying it online or changing its sharing settings.</p><div class="list">'+(links.length?links.map(x=>'<div class="list-row"><div><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>'+(x.seed?'<p class="sub">Preloaded private reference · Original access permissions apply.</p>':'')+'</div>'+(x.seed?'':'<button data-link-remove="'+esc(x.row.item_id)+'">Remove reference</button>')+'</div>').join(''):'<p class="sub">No private source links yet.</p>')+'</div><div class="fields"><div class="field"><label for="linkTitle">Reference title</label><input id="linkTitle" placeholder="My study material"></div><div class="field"><label for="linkURL">Private source URL</label><input id="linkURL" type="url" placeholder="https://drive.google.com/…"></div></div><button id="linkSave" class="secondary">Save private reference</button><div class="notice">Individual files up to 50 MB can be saved online. Larger files can remain in your own Drive; use a private reference rather than changing their sharing permissions.</div></details>';
     $('showLoginPassword').onchange=()=>{$('newLoginPassword').type=$('showLoginPassword').checked?'text':'password'};
     $('passwordForm').onsubmit=async e=>{e.preventDefault();const form=$('passwordForm');if(!form.reportValidity())return;
       const input=$('newLoginPassword'),button=$('saveLoginPassword'),message=$('passwordStatus'),t=stamp;button.disabled=true;pending++;message.textContent='Saving password…';
       try{const result=await cloud.setPassword(input.value);assertSession(t);form.reset();input.type='password';message.textContent=result}
       catch(e){if(t===stamp){message.textContent=/reauthentication|nonce|recent sign.in/i.test(e.message)?'For security, sign in again with GitHub and immediately set your password.':e.message}}
       finally{input.value='';input.type='password';button.disabled=false;pending--}
     };
     $('linkSave').onclick=async()=>{const value={title:$('linkTitle').value.trim(),url:$('linkURL').value.trim()};if(!value.title||!safeLink(value))return status('Enter a title and valid HTTPS Drive or Library link.');if(links.some(x=>x.url===value.url))return status('Reference already saved.');const t=stamp;pending++;try{const result=await cloud.saveJSON('link',value,value.title,'Reference');assertSession(t);if(!result.duplicate)links.push({row:result.row,...value});open();status(result.duplicate?'Reference already saved.':'Private reference saved.')}catch(e){status(e.message)}finally{pending--}};
     view.querySelectorAll('[data-link-remove]').forEach(button=>button.onclick=async()=>{const row=links.find(x=>x.row?.item_id===button.dataset.linkRemove)?.row;if(!row)return;ask('Remove private reference?','The original file and its permissions will stay unchanged.',async()=>{const t=stamp;pending++;try{await cloud.remove(row);assertSession(t);links=links.filter(x=>x.row.item_id!==row.item_id);open()}catch(e){status(e.message)}finally{pending--}})});
     $('accountRefresh').onclick=()=>{if(pending)return status('Wait for pending saves.');restore().catch(e=>status(e.message))};
     $('accountLogout').onclick=async()=>{if(pending)return status('Wait for pending saves.');try{await cloud.logout();clearPrivate()}catch(e){status(e.message)}};
     $('accountMigrate').onclick=async()=>{
       if(!$('accountMigrateRights').checked)return status('Confirm permission before copying.');
       const t=stamp,button=$('accountMigrate');button.disabled=true;pending++;
       try{
         const docs=await dbRequest('readonly',s=>s.getAll())||[];assertSession(t);
         const files=docs.map(d=>new File([d.blob],d.name,{type:d.type}));
         const result=await attach(files,'Personal');assertSession(t);
         const guest=guestRead('papers',[]).filter(safePaper);await saveState('papers',[...loadedPapers,...guest]);assertSession(t);
         $('accountMigrateStatus').textContent=result.added.length+' files copied · '+result.existing.length+' already saved · '+result.failed.length+' unsupported or failed. '+guest.length+' eligible local papers checked. Refresh to see your files.';
       }catch(e){status(e.message)}finally{pending--;button.disabled=false}
     };
   })
 }
 cloud.subscribe(s=>{if(accountId&&s.user?.id!==accountId){clearPrivate()}setLabel()});
 window.AccountWorkspace={active,identity,ownerLibraryMode:()=>active()&&ownerMedia,references:()=>active()?links.map(({title,url,seed})=>({title,url,seed})):[],restoring:()=>restoring,documents,getDocument,removeDocument,attach,saveState,readState,open};
 (async()=>{try{if(await cloud.init()&&cloud.snapshot().user&&!exam?.active)await restore();else if(location.hash==='#account')open()}catch(e){if(location.hash==='#account'){open();status('Could not connect: '+e.message)}}})();
})();
