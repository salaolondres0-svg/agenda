// Somente a chave publicável. A autorização de leitura e escrita ocorre no servidor.
const agenda = (() => {
  const projeto = 'https://hgxcbwyazfpjdtsofuhg.supabase.co';
  const apikey = 'sb_publishable_iPD2WC7A2AX1O6GM_eHtkA_a28DWs_7';
  const chave = 'agenda-sr:' + location.pathname.replace(/[^/]*$/, '');
  const sair = () => {
    sessionStorage.removeItem(chave);
    location.replace('./entrar.html');
  };
  async function post(path, body, token) {
    const headers = {apikey, 'Content-Type':'application/json'};
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(projeto + path, {
      method:'POST', headers, body:JSON.stringify(body), cache:'no-store',
      credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'
    });
  }
  async function login(email, code) {
    email = email.trim().toLowerCase();
    if (!code) return post('/auth/v1/otp', {email,create_user:true});
    const r = await post('/auth/v1/verify', {email,token:code,type:'email'});
    if (!r.ok) return r;
    const session = await r.json();
    if (!session.access_token) throw Error('Sessão inválida');
    sessionStorage.setItem(chave, session.access_token);
    return r;
  }
  async function dados(payload=null) {
    const token = sessionStorage.getItem(chave);
    if (!token) return new Response(null,{status:401});
    const r = await post('/rest/v1/rpc/agenda_sr_v1',{payload},token);
    if (r.status===401) sessionStorage.removeItem(chave);
    if (r.ok && payload && (await r.clone().json()).conflict)
      return new Response(null,{status:409});
    return r;
  }
  async function logout() {
    const token = sessionStorage.getItem(chave);
    sessionStorage.removeItem(chave);
    if (token) post('/auth/v1/logout?scope=local',{},token).catch(()=>{});
    sair();
  }
  return {login, dados, logout, sair};
})();
