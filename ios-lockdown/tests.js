'use strict';
const $=id=>document.getElementById(id);
const marker='diagnostiq-v1', dbName='diagnostiq-test', cacheName='diagnostiq-cache-v1';
let lines=[], credentialId;
function report(s){lines.push(s);$('report').textContent=lines.join('\n');}
function error(e){return (e?.name||'Error')+': '+(e?.message||String(e));}
function timeout(p,ms=8000){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(new Error('Délai dépassé (résultat indéterminé)')),ms)})]).finally(()=>clearTimeout(t));}
async function test(name,fn){try{report(name+' : OK — '+await timeout(Promise.resolve().then(fn)));}catch(e){report(name+' : '+error(e));}}
function req(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function txDone(t){return new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error||new Error('Transaction annulée'));});}
async function openDb(){const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');return req(r);}
const alg={name:'ECDSA',namedCurve:'P-256'}, sigAlg={name:'ECDSA',hash:'SHA-256'};
const bytes=()=>crypto.getRandomValues(new Uint8Array(32));
let pair;
async function signVerify(p){const data=bytes(),sig=await crypto.subtle.sign(sigAlg,p.privateKey,data);if(!await crypto.subtle.verify(sigAlg,p.publicKey,sig,data))throw Error('Signature invalide');return 'signature vérifiée';}
async function run(){ $('run').disabled=true;report(new Date().toISOString());report($('mode').value+' | '+(matchMedia('(display-mode: standalone)').matches||navigator.standalone?'PWA':'Navigateur')+' | online='+navigator.onLine+' | secure='+isSecureContext);report(navigator.userAgent);
try{
for(const name of ['localStorage','sessionStorage'])await test(name,()=>{const s=window[name],old=s.getItem(marker);s.setItem(marker,'ok');if(s.getItem(marker)!=='ok')throw Error('Lecture incorrecte');return 'marqueur précédent='+old;});
await test('Web Crypto ECDSA',async()=>{pair=await crypto.subtle.generateKey(alg,false,['sign','verify']);if(pair.privateKey.extractable)throw Error('Clé extractible');return await signVerify(pair)+' ; clé non extractible';});
await test('IndexedDB données',async()=>{const d=await openDb();try{const old=await req(d.transaction('kv').objectStore('kv').get(marker));const t=d.transaction('kv','readwrite'),done=txDone(t);t.objectStore('kv').put('ok',marker);await done;if(await req(d.transaction('kv').objectStore('kv').get(marker))!=='ok')throw Error('Lecture incorrecte');return 'marqueur précédent='+old;}finally{d.close();}});
await test('IndexedDB CryptoKey',async()=>{const d=await openDb();try{let p=await req(d.transaction('kv').objectStore('kv').get('key'));const old=!!p;if(!p){p=await crypto.subtle.generateKey(alg,false,['sign','verify']);const t=d.transaction('kv','readwrite'),done=txDone(t);t.objectStore('kv').put(p,'key');await done;}p=await req(d.transaction('kv').objectStore('kv').get('key'));return await signVerify(p)+' ; clé préexistante='+old+' ; extractible='+p.privateKey.extractable;}finally{d.close();}});
await test('Cache Storage',async()=>{const c=await caches.open(cacheName),u=new URL('test-marker',location.href);const old=!!await c.match(u);await c.put(u,new Response('ok'));if(await (await c.match(u)).text()!=='ok')throw Error('Lecture incorrecte');return 'marqueur précédent='+old;});
await test('OPFS',async()=>{const root=await navigator.storage.getDirectory(),f=await root.getFileHandle(marker,{create:true}),old=await (await f.getFile()).text(),w=await f.createWritable();await w.write('ok');await w.close();if(await (await f.getFile()).text()!=='ok')throw Error('Lecture incorrecte');return 'marqueur précédent='+old;});
await test('Web Locks',async()=>navigator.locks.request(marker,()=> 'verrou acquis'));
await test('Service Worker',async()=>{const r=await navigator.serviceWorker.register('sw.js');return 'enregistré ; contrôle='+!!navigator.serviceWorker.controller+' ; état='+(r.active?.state||r.installing?.state||'attente');});
await test('WebAuthn disponibilité',async()=>{if(!window.PublicKeyCredential)throw Error('API absente');return 'authentificateur plateforme='+await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();});
await test('Storage estimate',async()=>JSON.stringify(await navigator.storage.estimate()));
}finally{$('run').disabled=false;}}
$('run').onclick=run;
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(lines.join('\n'));$('copy').textContent='Copié';}catch{const r=document.createRange();r.selectNodeContents($('report'));getSelection().removeAllRanges();getSelection().addRange(r);}};
$('create').onclick=async()=>{try{const c=await navigator.credentials.create({publicKey:{challenge:bytes(),rp:{name:'Diagnostics test'},user:{id:bytes(),name:'diagnostics-test',displayName:'Diagnostics test'},pubKeyCredParams:[{type:'public-key',alg:-7}],authenticatorSelection:{residentKey:'required',userVerification:'required'},timeout:60000,attestation:'none'}});credentialId=c.rawId;report('WebAuthn création : OK ; online='+navigator.onLine);}catch(e){report('WebAuthn création : '+error(e));}};
let lastAssertion=null, assertionRunning=false, firstCredential=null, counter=0;
$('assert').onclick=async()=>{
 if(assertionRunning)return;
 assertionRunning=true;$('assert').disabled=true;$('note').disabled=true;$('observed').value='';
 const uv=$('uv').value, id=++counter, start=performance.now(), challenge=bytes();
 lastAssertion=id;
 try{
  const c=await navigator.credentials.get({publicKey:{challenge,allowCredentials:credentialId?[{type:'public-key',id:credentialId}]:[],userVerification:uv,timeout:60000}});
  const a=new Uint8Array(c.response.authenticatorData);
  if(a.length<37)throw Error('authenticatorData trop court');
  const current=new Uint8Array(c.rawId);
  const same=firstCredential===null?'première assertion':String(current.length===firstCredential.length&&current.every((v,i)=>v===firstCredential[i]));
  if(!firstCredential)firstCredential=current;
  credentialId=c.rawId;
  report(new Date().toISOString()+' | WebAuthn #'+id+' | '+$('mode').value+' | mode='+uv+' | UP='+!!(a[32]&1)+' | UV='+!!(a[32]&4)+' | même credential='+same+' | signature reçue (non vérifiée) | online='+navigator.onLine+' | durée='+Math.round(performance.now()-start)+'ms');
 }catch(e){report(new Date().toISOString()+' | WebAuthn #'+id+' | mode='+uv+' | '+error(e)+' | online='+navigator.onLine);}
 finally{assertionRunning=false;$('assert').disabled=false;$('note').disabled=false;}
};
$('note').onclick=()=>{if(lastAssertion===null||!$('observed').value)return;report('WebAuthn #'+lastAssertion+' | observation utilisateur : '+$('observed').value);$('observed').value='';};
$('camera').onclick=async()=>{try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});s.getTracks().forEach(t=>t.stop());report('Caméra : accès OK (pas de capture)');}catch(e){report('Caméra : '+error(e));}};
$('clean').onclick=async()=>{if(!confirm('Supprimer uniquement les données de test locales ? Les passkeys se suppriment manuellement.'))return;for(const n of ['localStorage','sessionStorage'])await test('Nettoyage '+n,()=>{window[n].removeItem(marker);return 'fait';});await test('Nettoyage IndexedDB',async()=>{await req(indexedDB.deleteDatabase(dbName));return 'fait';});await test('Nettoyage cache',async()=>String(await caches.delete(cacheName)));await test('Nettoyage OPFS',async()=>{await (await navigator.storage.getDirectory()).removeEntry(marker);return 'fait';});credentialId=undefined;};
