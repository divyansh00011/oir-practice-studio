/* Local simulated account isolation test. No real credentials or network. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),{webcrypto}=require('node:crypto');
const nodes=new Map(),mem=new Map(),listeners=[];
const node=id=>{if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',value:'',style:{},classList:{toggle(){},remove(){},add(){}},querySelectorAll(){return []},open:false});return nodes.get(id)};
const x={console,Blob,URL,crypto:webcrypto,document:{getElementById:node,querySelectorAll:()=>[],addEventListener(){},currentScript:{src:'https://example.net/studio/assets/pdf-studio.js'}},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},scrollTo(){},addEventListener(){},location:{hash:'',origin:'https://example.net',pathname:'/studio/'},confirm:()=>true};
x.window=x;vm.createContext(x);
let user=null;const accountData=new Map([['alice',[]],['bob',[]]]);
function items(){return user?accountData.get(user.id):[]}
function snapshot(){return {user,items:items().map(x=>x.row),enabled:true,busy:false}}
function updateUser(id){user=id?{id,email:id+'@example.test'}:null;listeners.forEach(fn=>fn(snapshot()))}
let counter=0;
const initialPaper={module:'wat',paper:{name:'Preloaded private timed paper',mode:'per',seconds:15,questions:[{stem:'Original personal cue'}]}};
const initialLink={title:'Private source reference',url:'https://drive.google.com/file/d/example-test/view'};
const seed=()=>user?.id==='alice'?[{kind:'paper',item_key:'a'.repeat(64),payload:initialPaper},{kind:'link',item_key:'b'.repeat(64),payload:initialLink}]:[];
async function saveJSON(kind,value,title,category){
 const row={kind,item_id:String(++counter).padStart(64,'0'),title,category,created_at:new Date().toISOString()};
 items().push({row,value:JSON.parse(JSON.stringify(value))});return {row}
}
x.StudioCloud={enabled:()=>true,init:async()=>false,snapshot,ownerLibrary:async()=>seed(),refresh:async()=>snapshot().items,getJSON:async row=>{const match=items().find(x=>x.row.item_id===row.item_id);if(!match)throw Error('Access denied');return JSON.parse(JSON.stringify(match.value))},saveJSON,subscribe(fn){listeners.push(fn)},logout:async()=>updateUser(null)};
for(const f of ['words','content','catalog','banks','pdf-studio','app','account'])vm.runInContext(fs.readFileSync(path.join(__dirname,'assets',f+'.js'),'utf8'),x,{filename:f});
const evaluate=code=>vm.runInContext(code,x);
const paper=name=>({module:'wat',paper:{name,mode:'per',seconds:15,questions:[{stem:name}]}});
(async()=>{
 await Promise.resolve();
 const guest=paper('Guest only');
 mem.set('ssbstudio-v3-papers',JSON.stringify([guest]));
 const guestCount=evaluate("paperSets.wat.length");
 updateUser('alice');x.AccountWorkspace.open();await node('accountRestore').onclick();
 assert.equal(x.AccountWorkspace.active(),true);
 assert.equal(evaluate('imported.length'),1);
 assert.equal(evaluate("papers('wat').length"),guestCount+1);
 assert.equal(x.AccountWorkspace.references().length,1);
 evaluate('library()');assert.match(node('view').innerHTML,/Private source reference/);
 assert.equal(evaluate("bankEntries('wat').filter(x=>x.q.stem==='Original personal cue').length"),1);
 await x.AccountWorkspace.saveState('papers',[initialPaper,paper('Alice own paper')]);
 assert.equal(accountData.get('alice').length,1,'seed must not upload duplicate');
 assert.equal(evaluate('imported.length'),2);
 updateUser(null);assert.equal(x.AccountWorkspace.active(),false);assert.equal(x.AccountWorkspace.references().length,0);
 evaluate('library()');assert.doesNotMatch(node('view').innerHTML,/Private source reference/);
 updateUser('bob');x.AccountWorkspace.open();await node('accountRestore').onclick();
 assert.equal(evaluate('imported.length'),0);assert.equal(x.AccountWorkspace.references().length,0);
 assert.equal(evaluate("papers('wat').length"),guestCount);
 await x.AccountWorkspace.saveState('papers',[paper('Bob personal paper')]);
 updateUser(null);updateUser('alice');x.AccountWorkspace.open();await node('accountRestore').onclick();
 assert.equal(evaluate('imported.length'),2);assert.equal(x.AccountWorkspace.references().length,1);
 assert.equal(JSON.parse(mem.get('ssbstudio-v3-papers'))[0].paper.name,'Guest only');
 console.log('PASS simulated owner preload: verified owner receives seed and references, other account and guest do not, seeded timed paper visible in bank, no duplicate upload, restore works.');
})().catch(e=>{console.error(e);process.exitCode=1})
