/* Private source reader: original PDF bytes are processed only in the candidate's browser.
 No question text or images are copied into this repository. */
(function(){
let lib,documents=new Map(),pageCache=new WeakMap();
async function pdfLib(){if(!lib){lib=import("https://cdn.jsdelivr.net/npm/pdfjs-dist@6.3.289/legacy/build/pdf.mjs").then(m=>{m.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@6.3.289/legacy/build/pdf.worker.mjs";return m}).catch(e=>{lib=null;throw e})}return lib}
async function open(key,source,file){
 if(documents.has(key)&&!file)return documents.get(key);
 const m=await pdfLib();let bytes;
 if(file){if(file.size>120*1024*1024)throw Error("PDF exceeds 120 MB.");bytes=new Uint8Array(await file.arrayBuffer())}
 else{if(!/^[\w-]+$/.test(source||""))throw Error("No connected original PDF.");let controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const r=await fetch("https://drive.google.com/uc?export=download&id="+encodeURIComponent(source),{credentials:"omit",signal:controller.signal});if(!r.ok)throw Error("Source unavailable");bytes=new Uint8Array(await r.arrayBuffer());}finally{clearTimeout(timer)}}
 if(!new TextDecoder().decode(bytes.slice(0,1024)).includes("%PDF-"))throw Error("Drive returned a viewer or download confirmation instead of PDF bytes.");
 let doc=await m.getDocument({data:bytes,isEvalSupported:false,enableXfa:false,stopAtErrors:true}).promise;documents.set(key,doc);return doc;
}
function groupLines(items,view){const rows=[];for(const item of items){if(!item.str?.trim()||!item.transform)continue;const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);const h=Math.max(7,item.height||10);let l=rows.find(r=>Math.abs(r.y-y)<3);if(!l){l={y,parts:[],height:h};rows.push(l)}l.parts.push({x,t:item.str});l.height=Math.max(l.height,h)}return rows.sort((a,b)=>a.y-b.y).map(l=>{l.parts.sort((a,b)=>a.x-b.x);return {x:l.parts[0].x,y:l.y,h:l.height,t:l.parts.map(v=>v.t).join(" ").trim()}})}
async function info(doc,p){let cache=pageCache.get(doc);if(!cache){cache=new Map();pageCache.set(doc,cache)}if(cache.has(p))return cache.get(p);const page=await doc.getPage(p),v=page.getViewport({scale:1}),lines=groupLines((await page.getTextContent()).items,v);const left=lines.filter(l=>l.x<v.width*.17),markers=left.flatMap(l=>{const a=l.t.match(/^(?:Q(?:uestion)?\.?\s*)?(\d{1,3})\s*[.)](?:\s|$)/i);return a&&!/\banswer\s*:/i.test(l.t)?[{n:Number(a[1]),y:Math.max(0,l.y-l.h-3)}]:[]});const answerHeading=lines.find(l=>/^(?:answers?\s*(?:and\s*explanations|key)\s*:?|solutions?\s*:\s*)$/i.test(l.t));const answer=answerHeading?Math.max(0,answerHeading.y-answerHeading.h-5):v.height*.925;const result={page,v,lines,markers:markers.filter(x=>x.y<answer),bottom:Math.min(v.height*.925,answer)};cache.set(p,result);return result}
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
async function numberedWords(doc,first,last){let out=[];for(let p=first;p<=last;p++){let a=await info(doc,p);for(let l of a.lines){let m=l.t.match(/^\s*\d{1,4}[.)-]\s*([A-Za-z][A-Za-z' -]{0,35})\s*$/);if(m&&m[1].trim().split(/\s+/).length<=3)out.push(m[1].trim())}}return out}
window.StudioPDF={open,locate,crop,page,numberedWords,has:k=>documents.has(k),get:k=>documents.get(k)};
})();