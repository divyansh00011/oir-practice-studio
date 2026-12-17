/* Account-scoped persistence. No guest files are transferred automatically. */
(() => {
 'use strict';
 const cfg=window.STUDIO_CLOUD_CONFIG||{}, bucket='studio-workspace-private', table='studio_workspace_items';
 let client=null,user=null,items=[],epoch=0,initializing=null,subscriptions=[],busy=false;
 const enabled=()=>cfg.enabled===true && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url||'') && /^sb_publishable_/.test(cfg.publishableKey||'');
 const fail=e=>{if(e)throw new Error(e.message||'Cloud operation failed')};
 const check=(id,t)=>{if(!user||user.id!==id||epoch!==t)throw Error('Account changed. Please try again.');};
 const snapshot=()=>({user,items:items.slice(),enabled:enabled(),busy});
 function notify(){for(const fn of subscriptions)fn(snapshot())}
 function clear(){epoch++;items=[];user=null;notify()}
 async function rows(id,t){
   let all=[],page=0;
   for(;;){const {data,error}=await client.from(table).select('kind,item_id,title,category,mime,byte_size,created_at').eq('user_id',id).order('created_at',{ascending:true}).order('item_id',{ascending:true}).range(page*200,page*200+199);
   fail(error);check(id,t);all.push(...data);if(data.length<200)break;page++}
   return all;
 }
 async function refresh(){
   if(!user)throw Error('Sign in first.');
   const id=user.id,t=epoch;items=await rows(id,t);check(id,t);notify();return items.slice()
 }
 async function ownerLibrary(){
   if(!user)throw Error('Sign in first.');
   const id=user.id,t=epoch;let all=[],page=0;
   for(;;){
     const {data,error}=await client.from('studio_owner_library').select('kind,item_key,payload').order('item_key',{ascending:true}).range(page*100,page*100+99);
     fail(error);check(id,t);all.push(...data);if(data.length<100)break;page++;
   }
   return all;
 }
 async function loadSession(){
   if(!client)return;
   const generation=++epoch;busy=true;items=[];user=null;notify();
   try{const {data,error}=await client.auth.getUser();if(generation!==epoch)return;if(error||!data?.user){user=null;return}
    user={id:data.user.id,email:data.user.email};items=await rows(user.id,generation);
   }catch(e){if(generation===epoch){user=null;items=[]}throw e}
   finally{if(generation===epoch){busy=false;notify()}}
 }
 async function init(){
   if(!enabled())return false;
   if(!initializing)initializing=(async()=>{
     const sdk=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
     client=sdk.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce',storageKey:'ssb-studio-cloud-session-v1'}});
     client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'){clear();busy=false;notify()}else if(['SIGNED_IN','USER_UPDATED'].includes(event))setTimeout(()=>{if(!user&&!busy)loadSession().catch(()=>{})},0)});
     await loadSession();return true
   })();
   try{return await initializing}catch(e){initializing=null;throw e}
 }
 async function login(email,password,signup){
   await init();if(!client)throw Error('Cloud accounts are not enabled.');
   const result=signup?await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname+'#account'}}):await client.auth.signInWithPassword({email,password});
   fail(result.error);
   if(result.data.session){await loadSession();if(!user)throw Error('Could not verify the session.');return 'Signed in.'}
   return 'Check your email to confirm your account in this browser. If the email does not arrive, use GitHub sign-in.'
 }
 const githubEnabled=()=>enabled()&&cfg.github===true;
 async function loginGithub(){
   if(!githubEnabled())throw Error('GitHub sign-in is not enabled.');
   await init();
   const result=await client.auth.signInWithOAuth({provider:'github',options:{redirectTo:location.origin+location.pathname,scopes:'user:email'}});
   fail(result.error);
 }
 async function setPassword(password){
   await init();if(!user||!client)throw Error('Sign in to your existing account first.');
   if(typeof password!=='string'||password.length<12)throw Error('Use at least 12 characters.');
   const id=user.id,t=epoch;const verified=await client.auth.getUser();fail(verified.error);check(id,t);
   if(verified.data.user?.id!==id||!verified.data.user.email_confirmed_at)throw Error('Sign in with your verified email or GitHub first.');
   const result=await client.auth.updateUser({password});fail(result.error);check(id,t);
   if(result.data?.user?.id!==id)throw Error('Account changed; sign in again.');
   return 'Password saved. On another device, use your existing email and this new password.';
 }
 async function logout(){
   if(!client)return;const r=await client.auth.signOut({scope:'local'});fail(r.error);clear();busy=false;notify()
 }
 async function hash(blob){const raw=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return Array.from(new Uint8Array(raw),x=>x.toString(16).padStart(2,'0')).join('')}
 function path(id,kind,key){return id+'/'+kind+'/'+key}
 async function save(kind,blob,title,category='Personal'){
   if(!user)throw Error('Sign in first.');
   const id=user.id,t=epoch,key=await hash(blob);check(id,t);
   if(!['file','paper','attempt','link'].includes(kind))throw Error('Unsupported item.');
   if(blob.size<1||blob.size>52428800)throw Error('File exceeds the 50 MB cloud limit. Keep larger resources as private references.');
   if(!['application/pdf','image/png','image/jpeg','image/webp','application/json','text/plain'].includes(blob.type))throw Error('Unsupported file type.');
   const existing=items.find(x=>x.kind===kind&&x.item_id===key);if(existing)return {row:existing,duplicate:true};
   const r=await client.storage.from(bucket).upload(path(id,kind,key),blob,{contentType:blob.type,upsert:true});fail(r.error);check(id,t);
   const row={user_id:id,kind,item_id:key,title:String(title||'Untitled').slice(0,240),category:String(category).slice(0,100),mime:blob.type,byte_size:blob.size};
   const result=await client.from(table).upsert(row,{onConflict:'user_id,kind,item_id',ignoreDuplicates:true});fail(result.error);check(id,t);
   items=items.filter(x=>!(x.kind===kind&&x.item_id===key));items.push({...row,created_at:new Date().toISOString()});notify();return {row,duplicate:false}
 }
 async function get(row){
   if(!user)throw Error('Sign in first.');const id=user.id,t=epoch;
   if(!items.some(x=>x.kind===row.kind&&x.item_id===row.item_id))throw Error('Item unavailable in this account.');
   const {data,error}=await client.storage.from(bucket).download(path(id,row.kind,row.item_id));fail(error);check(id,t);return data;
 }
 async function remove(row){
   if(!user)throw Error('Sign in first.');const id=user.id,t=epoch;
   const r=await client.storage.from(bucket).remove([path(id,row.kind,row.item_id)]);fail(r.error);check(id,t);
   const result=await client.from(table).delete().eq('user_id',id).eq('kind',row.kind).eq('item_id',row.item_id);fail(result.error);check(id,t);
   items=items.filter(x=>!(x.kind===row.kind&&x.item_id===row.item_id));notify()
 }
 const saveJSON=(kind,value,title,category)=>save(kind,new Blob([JSON.stringify(value)],{type:'application/json'}),title,category);
 const getJSON=async row=>JSON.parse(await (await get(row)).text());
 window.StudioCloud={enabled,githubEnabled,init,login,loginGithub,setPassword,logout,refresh,ownerLibrary,save,saveJSON,get,getJSON,remove,snapshot,subscribe(fn){subscriptions.push(fn);return ()=>subscriptions=subscriptions.filter(x=>x!==fn)}};
})();
