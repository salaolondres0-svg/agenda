self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>new Response('<meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><h2>Sem conexão</h2><p>Conecte-se à internet para consultar os horários atualizados.</p><a href="./">Tentar novamente</a>',{headers:{'Content-Type':'text/html'}})))})

self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>{
 let n={}
 try{n=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(n.title||'Agenda do Salão do Reino',{
 body:n.body||'Confira as reservas na agenda.',tag:n.tag,icon:new URL('192.png',self.registration.scope).href
 }))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil((async()=>{
 const url=self.registration.scope
 const list=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 const page=list.find(c=>c.url.startsWith(url))
 if(page)return page.focus()
 return self.clients.openWindow(url)
 })())
})