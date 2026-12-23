// Somente a chave publicável. A autorização de leitura e escrita ocorre no servidor.
const agenda = (() => {
  const projeto = 'https://hgxcbwyazfpjdtsofuhg.supabase.co';
  const apikey = 'sb_publishable_iPD2WC7A2AX1O6GM_eHtkA_a28DWs_7';
  const chave = 'agenda-sr:' + location.pathname.replace(/[^/]*$/, '');
  const duration = 3*60*60*1000;
  const loginPage = location.pathname.endsWith('/entrar.html');
  sessionStorage.removeItem(chave);
  let timer, pending;
  function read(){
    try {
      const s=JSON.parse(localStorage.getItem(chave));
      if(s?.access && s.refresh && s.until>Date.now() && s.until<=Date.now()+duration) return s;
    } catch {}
    localStorage.removeItem(chave);
    return null;
  }
  function watch(){
    clearTimeout(timer);
    const s=read();
    if(loginPage){
      if(s) location.replace('./');
      else document.getElementById('help').textContent='Informe seu e-mail autorizado. O acesso dura até 3 horas neste navegador. Em dispositivo compartilhado, toque em Sair ao terminar.';
    }else if(!s) location.replace('./entrar.html');
    else timer=setTimeout(watch,Math.max(1,s.until-Date.now()));
  }
  window.addEventListener('storage',e=>{
    if(e.key===chave || e.key===null){
      if(!loginPage && e.newValue && JSON.parse(e.newValue).id!==JSON.parse(e.oldValue||'null')?.id) location.reload();
      else watch();
    }
  });
  window.addEventListener('pageshow',watch);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)watch()});
  function store(s,until,id){
    if(!s.access_token||!s.refresh_token||!(s.expires_in>0)) throw Error('Sessão inválida');
    const saved={access:s.access_token,refresh:s.refresh_token,expires:Date.now()+s.expires_in*1000,until,id};
    localStorage.setItem(chave,JSON.stringify(saved));
    return saved;
  }
  async function post(path,body,token){
    const headers={apikey,'Content-Type':'application/json'};
    if(token)headers.Authorization='Bearer '+token;
    return fetch(projeto+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',keepalive:path.includes('/logout')});
  }
  async function login(email,code){
    email=email.trim().toLowerCase();
    if(!code)return post('/auth/v1/otp',{email,create_user:true});
    const r=await post('/auth/v1/verify',{email,token:code,type:'email'});
    if(r.ok)store(await r.json(),Date.now()+duration,crypto.randomUUID());
    return r;
  }
  async function renew(){
    const s=read();
    if(!s||s.expires>Date.now()+60000)return s;
    const r=await post('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh});
    const data=r.ok?await r.json():null;
    const current=read();
    if(!current||current.id!==s.id)return null;
    if(current.refresh!==s.refresh)return current;
    if(r.ok)return store(data,s.until,s.id);
    if([400,401,403].includes(r.status)){localStorage.removeItem(chave);return null}
    throw Error('Falha temporária');
  }
  async function dados(payload=null){
    const denied=()=>new Response(null,{status:401});
    const initial=read();
    if(!initial)return denied();
    if(!pending)pending=(navigator.locks?navigator.locks.request(chave,renew):renew()).finally(()=>pending=null);
    const s=await pending;
    if(!s||s.id!==initial.id||!read())return denied();
    const r=await post('/rest/v1/rpc/agenda_sr_v1',{payload},s.access);
    const current=read();
    if(current?.id!==s.id)return denied();
    if(r.status===401 && current.access===s.access)localStorage.removeItem(chave);
    if(r.ok && payload && (await r.clone().json()).conflict)return new Response(null,{status:409});
    return r;
  }
  function sair(){location.replace('./entrar.html')}
  function logout(){
    const s=read();
    localStorage.removeItem(chave);
    if(s)post('/auth/v1/logout?scope=local',{},s.access).catch(()=>{});
    sair();
  }
  watch();
  async function aviso(op,sub=null){
 const s=await (navigator.locks?navigator.locks.request(chave,renew):renew())
 if(!s){sair();throw Error('Login')}
 const r=await post('/rest/v1/rpc/agenda_notificar',{op,sub},s.access)
 if(!r.ok)throw Error('Falha ao atualizar notificações')
 return r.json()
 }
 return {login,dados,logout,sair,aviso};
})();
