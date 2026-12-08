/* Private source reader: original PDF bytes are processed only in the candidate's browser.
 No question text or images are copied into this repository. */
(function(){
let lib,documents=new Map(),pageCache=new WeakMap();
const MAX=120*1024*1024;const matchesPages=(d,expected)=>!expected||(Array.isArray(expected)?expected.includes(d.numPages):d.numPages===expected);
function cacheDB(){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error("Browser file storage unavailable"));return}const r=indexedDB.open("ssb-private-source-cache",1);r.onupgradeneeded=()=>r.result.createObjectStore("pdfs");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function cacheRead(key){try{let d=await cacheDB();return await new Promise((resolve,reject)=>{let t=d.transaction("pdfs","readonly"),r=t.objectStore("pdfs").get(key);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);t.oncomplete=()=>d.close()})}catch{return null}}
async function cacheWrite(key,bytes){try{let d=await cacheDB();return await new Promise((resolve,reject)=>{let t=d.transaction("pdfs","readwrite");t.objectStore("pdfs").put(bytes,key);t.oncomplete=()=>{d.close();resolve(true)};t.onerror=t.onabort=()=>{d.close();reject(t.error)}})}catch{return false}}
async function clearCache(){documents.clear();let d=await cacheDB();await new Promise((resolve,reject)=>{let t=d.transaction("pdfs","readwrite");t.objectStore("pdfs").clear();t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error)})}
function validPDF(bytes){return bytes?.byteLength>0&&bytes.byteLength<=MAX&&new TextDecoder().decode(bytes.slice(0,1024)).includes("%PDF-")}

async function pdfLib(){if(!lib){lib=import("https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/pdf.mjs").then(m=>{m.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/pdf.worker.mjs";return m}).catch(e=>{lib=null;throw e})}return lib}
async function open(key,source,file,options={}){
 if(documents.has(key)&&!file){const d=documents.get(key);if(matchesPages(d,options.expectedPages))return d;documents.delete(key)}
 const m=await pdfLib();let bytes,fromCache=false;
 if(file){if(file.size>MAX)throw Error("PDF exceeds 120 MB.");bytes=new Uint8Array(await file.arrayBuffer())}
 else{const saved=await cacheRead(key);if(saved&&validPDF(new Uint8Array(saved))){bytes=new Uint8Array(saved);fromCache=true}
 if(!bytes){if(options.localOnly)throw Error("Import your authorized original from the private source library first.");if(!/^[\w-]+$/.test(source||""))throw Error("Select the original PDF on this device.");const keyConfig=window.STUDIO_DRIVE_CONFIG?.publicApiKey;const urls=keyConfig?["https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(source)+"?alt=media&key="+encodeURIComponent(keyConfig)]:[];urls.push("https://drive.google.com/uc?export=download&id="+encodeURIComponent(source));for(const url of urls){let controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const r=await fetch(url,{credentials:"omit",signal:controller.signal});if(!r.ok||Number(r.headers.get("content-length"))>MAX)continue;const a=new Uint8Array(await r.arrayBuffer());if(validPDF(a)){bytes=a;break}}catch{}finally{clearTimeout(timer)}}if(!bytes)throw Error("The linked source cannot be downloaded directly in this browser. Choose the authorized original once to reuse it locally.")}}
 if(!validPDF(bytes))throw Error("The selected file is not a readable PDF or exceeds 120 MB.");
 const backup=options.remember&&!fromCache?bytes.slice():null;let doc=await m.getDocument({data:bytes,isEvalSupported:false,enableXfa:false,stopAtErrors:true}).promise;
 if(!matchesPages(doc,options.expectedPages)){await doc.destroy();throw Error("Wrong PDF edition: expected "+options.expectedPages+" pages.")}
 documents.set(key,doc);if(backup)await cacheWrite(key,backup);return doc;
}
function groupLines(items,view){const rows=[];for(const item of items){if(!item.str?.trim()||!item.transform)continue;const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);const h=Math.max(7,item.height||10);let l=rows.find(r=>Math.abs(r.y-y)<3);if(!l){l={y,parts:[],height:h};rows.push(l)}l.parts.push({x,t:item.str});l.height=Math.max(l.height,h)}return rows.sort((a,b)=>a.y-b.y).map(l=>{l.parts.sort((a,b)=>a.x-b.x);return {x:l.parts[0].x,y:l.y,h:l.height,t:l.parts.map(v=>v.t).join(" ").trim()}})}
async function info(doc,p){let cache=pageCache.get(doc);if(!cache){cache=new Map();pageCache.set(doc,cache)}if(cache.has(p))return cache.get(p);const page=await doc.getPage(p),v=page.getViewport({scale:1}),lines=groupLines((await page.getTextContent()).items,v);const left=lines.filter(l=>l.x<v.width*.26),markers=left.flatMap(l=>{const a=l.t.match(/^(?:Q(?:uestion)?\.?\s*)?(\d{1,3})\s*[.)](?:\s|$)/i);return a&&!/\banswer\s*:/i.test(l.t)?[{n:Number(a[1]),y:Math.max(0,l.y-l.h-3)}]:[]});const answerHeading=lines.find(l=>/^(?:answers?\s*(?:and\s*explanations|key)\s*:?|solutions?\s*:\s*)$/i.test(l.t));const answer=answerHeading?Math.max(0,answerHeading.y-answerHeading.h-5):v.height*.925;const result={page,v,lines,markers:markers.filter(x=>x.y<answer),bottom:Math.min(v.height*.925,answer)};cache.set(p,result);return result}
async function locate(doc,n,p,nextN,nextP){
 if(!Number.isInteger(p)||p<1||p>doc.numPages)throw Error("No verified page position for this question.");
 const a=await info(doc,p),start=a.markers.find(m=>m.n===n);
 if(!start)throw Error("Question boundary not found. This page may be scanned or use a different numbering format.");
 const end=a.markers.find(m=>m.n===nextN&&m.y>start.y+7);
 const limit=(a,top,bottom)=>{const answer=a.lines.find(l=>l.y-l.h>top+5&&l.y-l.h<bottom&&/^\s*(?:ans(?:wer)?\.?\s*[:.(]|answer\s+is\b|solution\s*:)/i.test(l.t));return answer?Math.max(top,answer.y-answer.h-4):bottom};if(end)return [{page:p,top:start.y,bottom:limit(a,start.y,end.y)}];
 if(nextP===p)throw Error("Next question boundary could not be isolated safely.");
 if(nextP===p+1&&nextP<=doc.numPages){const b=await info(doc,nextP),last=b.markers.find(m=>m.n===nextN);if(last){const firstBottom=limit(a,start.y,a.bottom),pieces=[{page:p,top:start.y,bottom:firstBottom}];if(firstBottom===a.bottom&&last.y>85){const top=Math.min(46,b.v.height*.055);pieces.push({page:nextP,top,bottom:limit(b,top,last.y)})}return pieces}}
 if(nextP!=null)throw Error("Question may extend across pages; exact boundary not verified.");
 return [{page:p,top:start.y,bottom:limit(a,start.y,a.bottom)}];
}
async function crop(doc,segment){const {page,v}=await info(doc,segment.page),scale=Math.min(2,1500/v.width),viewport=page.getViewport({scale}),full=document.createElement("canvas");full.width=Math.ceil(viewport.width);full.height=Math.ceil(viewport.height);await page.render({canvas:full,canvasContext:full.getContext("2d"),viewport,annotationMode:0}).promise;const top=Math.max(0,Math.floor(segment.top*scale)),bottom=Math.min(full.height,Math.ceil(segment.bottom*scale));if(bottom<=top+4)throw Error("Invalid question boundary.");const out=document.createElement("canvas");out.width=full.width;out.height=bottom-top;out.getContext("2d").drawImage(full,0,top,out.width,out.height,0,0,out.width,out.height);out.style.cssText="display:block;width:100%;height:auto;max-width:100%;background:#fff;border-radius:6px;margin:8px auto";out.setAttribute("role","img");out.setAttribute("aria-label","Selected region of original PDF page "+segment.page);full.width=0;full.height=0;return out}
async function page(doc,p){const a=await info(doc,p);return crop(doc,{page:p,top:0,bottom:a.v.height})}
async function numberedWords(doc,first,last,metadata=false){let out=[];for(let p=first;p<=last;p++){let a=await info(doc,p);for(let l of a.lines){let m=l.t.match(/^\s*(\d{1,4})(?:\s*[.)#-]+\s*|\s+)([A-Za-z][A-Za-z' /-]{0,48})\s*$/);if(m){const text=m[2].replace(/\s*-\s*$/,"").trim();if(text&&text.split(/\s+/).length<=5)out.push({number:Number(m[1]),page:p,text})}}}return metadata?out:out.map(x=>x.text)}
async function indexPaper(doc,rows,startPage=1,first=1,progress=()=>{}){
 const plan=[];let cursor=startPage;
 for(let i=0;i<rows.length;i++){const q=rows[i],n=q.manual?q.n+first-1:q.n,next=rows[i+1],nn=next?(next.manual?next.n+first-1:next.n):n+1;let segments=null,error;
 const p=q.p||cursor;
 const candidates=q.p?[p]:Array.from({length:Math.min(4,doc.numPages-p+1)},(_,j)=>p+j);
 for(const page of candidates){if(page<1||page>doc.numPages)continue;const targets=next?.p?[next.p]:next?[page,page+1]:[page,page+1,null];for(const end of targets){try{segments=await locate(doc,n,page,nn,end);cursor=page;break}catch(e){error=e}}if(segments)break}
 if(!segments)throw Error("Question "+n+": "+(error?.message||"boundary not found")+". Check page range or use a readable edition.");
 plan.push(segments);progress(i+1,rows.length);
 }return plan
}
async function situations(doc,first,last,metadata=false){let out=[],current=null;
 function flush(){if(current){current.text=current.text.replace(/(?:\s*\.){4,}/g," …").trim();if(current.text.length>=12&&current.text.length<1500)out.push(current);current=null}}
 for(let p=first;p<=last;p++){const a=await info(doc,p);for(const l of a.lines){if(l.y<a.v.height*.035||l.y>a.v.height*.96)continue;let line=l.t.trim();if(!line||/^(?:situation reaction test|ssbcrack|page\s+\d+|\d+)$/i.test(line))continue;let m=line.match(/^(\d{1,3})[.)]\s*(.+)$/);if(m){flush();current={number:Number(m[1]),page:p,text:m[2]}}else if(current&&!/^(?:answers?|responses?|solution|sentence|qualities shown)\s*[:.]?\s*$/i.test(line)&&!/^(?:ans(?:wer)?|response|solution)\s*[:.]/i.test(line)){current.text+=" "+line}else if(current)flush()}}flush();return metadata?out:out.map(x=>x.text)
}
async function importPDF(key,file,expected){if(!file||file.size>MAX)throw Error("Invalid or oversized source.");let bytes=new Uint8Array(await file.arrayBuffer());if(!validPDF(bytes))throw Error("Not a PDF.");let digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");if(expected&&!expected.includes(digest))throw Error("File contents do not match the inspected edition.");if(!await cacheWrite(key,bytes))throw Error("Browser storage unavailable or full.");documents.delete(key);return digest}window.StudioPDF={open,locate,crop,page,numberedWords,situations,indexPaper,clearCache,importPDF,has:k=>documents.has(k),get:k=>documents.get(k),cached:async k=>!!(await cacheRead(k))};
})();