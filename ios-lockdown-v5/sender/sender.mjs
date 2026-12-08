// Exécuter uniquement sur le PC de test. Ne jamais publier le fichier VAPID local.
import webpush from 'web-push'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { randomUUID } from 'node:crypto'
const keyPath = new URL('./.vapid-local.json', import.meta.url)
const target = 'https://syl-devfr.github.io/diagnostics/ios-lockdown-v5/'
async function main(){
 const cmd=process.argv[2]
 if(!['init','send'].includes(cmd)){console.log('node sender.mjs init | send');return}
 if(cmd==='init'){
  if(!existsSync(keyPath))writeFileSync(keyPath,JSON.stringify(webpush.generateVAPIDKeys()),{flag:'wx',mode:0o600})
  const keys=JSON.parse(readFileSync(keyPath,'utf8'))
  console.log('Clé PUBLIQUE VAPID à saisir dans V5 :\n'+keys.publicKey)
  console.log('Clé privée conservée dans .vapid-local.json — ne pas partager ni committer.')
  return
 }
 const keys=JSON.parse(readFileSync(keyPath,'utf8'))
 const rl=createInterface({input:stdin,output:stdout})
 let subscription
 try{subscription=JSON.parse(await rl.question('Coller le JSON privé de l’abonnement V5 (une ligne), puis Entrée : '))}finally{rl.close()}
 const url=new URL(subscription.endpoint)
 if(url.protocol!=='https:'||url.username||url.password||url.port||!(url.hostname==='push.apple.com'||url.hostname.endsWith('.push.apple.com')))throw new Error('Endpoint non Apple : envoi annulé')
 if(!/^[A-Za-z0-9_-]{87}$/.test(subscription.keys?.p256dh||'')||!/^[A-Za-z0-9_-]{22}$/.test(subscription.keys?.auth||''))throw new Error('Clés d’abonnement invalides')
 const id=randomUUID()
 const navigate=target+'?push-test='+id
 const payload=JSON.stringify({web_push:8030,notification:{title:'Diagnostic V5 — Push',body:'Test '+id,lang:'fr',dir:'ltr',navigate,tag:'pingdiag-'+id,silent:false}})
 console.log('Identifiant de test : '+id)
 console.log('Envoi à '+new Date().toISOString())
 try{
  const result=await webpush.sendNotification(subscription,payload,{TTL:120,urgency:'high',timeout:15000,vapidDetails:{subject:'https://syl-devfr.github.io/diagnostics/',publicKey:keys.publicKey,privateKey:keys.privateKey}})
  console.log('HTTP '+result.statusCode+' — accepté par le service push, pas une preuve de réception.')
 }catch(e){console.error('Échec envoi : '+(e.statusCode?'HTTP '+e.statusCode:e.code||e.name||'Erreur'));process.exitCode=1}
}
main().catch(e=>{console.error('Erreur locale : '+(e.name||'Error')+' — vérifier le fichier de clés et le JSON.');process.exitCode=1})
