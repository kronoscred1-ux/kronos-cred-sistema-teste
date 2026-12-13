/* Pré-cadastro Kronos Cred — ambiente de teste isolado, com Supabase Storage privado. */
const KI_API_URL='https://kehfpvgrntuiopiqjkym.supabase.co/functions/v1/kronos-intake';
const KI_SUPABASE_URL='https://kehfpvgrntuiopiqjkym.supabase.co';
const KI_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlaGZwdmdybnR1aW9waXFqa3ltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0NzgxMzcsImV4cCI6MjExMTA1NDEzN30.nbpdW0PobfVgefy01nHYFxSlE5FTjx5S_3RQXlXPCzI';
const KI_BUCKET='kronos-solicitacoes';
let KI_LAST_LINK='';
let KI_ROWS=[];
let KI_LAST_PENDING=null;
let KI_INITIAL_LOAD=false;
let KI_ALERTS=false;
let KI_AUDIO=null;
const kiEscape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kiKey=()=>sessionStorage.getItem('kronos_intake_admin_key')||document.getElementById('ki-admin-key')?.value.trim()||'';
function kiStatus(msg,error=false){const e=document.getElementById('ki-status');if(!e)return;e.style.display='block';e.style.color=error?'#fecaca':'#a7f3d0';e.style.background=error?'rgba(127,29,29,.22)':'rgba(6,78,59,.22)';e.textContent=msg}
function kiChecked(id,fallback=false){const el=document.getElementById(id);return el?!!el.checked:!!fallback}
async function kiAPI(action,payload={},admin=false){
 const headers={'Content-Type':'application/json','apikey':KI_ANON_KEY,'Authorization':'Bearer '+KI_ANON_KEY};
 if(admin){const key=kiKey();if(!key)throw new Error('Informe a chave administrativa para conectar.');headers['x-kronos-admin-key']=key}
 const response=await fetch(KI_API_URL,{method:'POST',headers,body:JSON.stringify({action,...payload})});
 let data={};try{data=await response.json()}catch(e){}
 if(!response.ok)throw new Error(data.error||'Falha de comunicação com o servidor ('+response.status+').');
 return data;
}
function kiCreateLink(){
 (async()=>{try{
  const days=Number(document.getElementById('ki-expiry').value)||14;
  const label=document.getElementById('ki-label').value.trim()||'Pré-cadastro Cronos Cred';
  const config={cpf:kiChecked('ki-cpf',true),nasc:kiChecked('ki-nasc'),endereco:kiChecked('ki-endereco'),selfie:kiChecked('ki-selfie_documento',true),frente:kiChecked('ki-documento_frente',true),verso:kiChecked('ki-documento_verso',true),casa:kiChecked('ki-foto_residencia'),residencia:kiChecked('ki-comprovante_endereco',true),renda:kiChecked('ki-holerite_extrato'),video:kiChecked('ki-video_declaracao'),amount:document.getElementById('ki-amount')?.value.trim()||'',note:document.getElementById('ki-note')?.value.trim()||''};
  const result=await kiAPI('create_link',{expiresDays:days,label,config},true);
  KI_LAST_LINK=new URL('./pre-cadastro.html',location.href).href+'?token='+encodeURIComponent(result.token);
  document.getElementById('ki-link-output').value=KI_LAST_LINK;
  document.getElementById('ki-link-area').style.display='block';
  kiStatus('Link criado no servidor. O cliente poderá preencher de qualquer celular e os arquivos ficarão na nuvem privada.');
 }catch(e){kiStatus('Não foi possível gerar o link: '+e.message,true)}})();
}
async function kiCopyLink(){const el=document.getElementById('ki-link-output');try{await navigator.clipboard.writeText(el.value);kiStatus('Link copiado.')}catch(e){el.select();el.setSelectionRange(0,99999);kiStatus('Selecione o link e copie.',true)}}
function kiOpenLink(){if(KI_LAST_LINK)window.open(KI_LAST_LINK,'_blank','noopener')}
function kiSendWhatsApp(){if(!KI_LAST_LINK)return;const label=document.getElementById('ki-label')?.value.trim()||'Cronos Cred';const msg='Olá! Segue seu link de pré-cadastro da '+label+': '+KI_LAST_LINK+'\n\nPreencha seus dados e envie as informações solicitadas.';window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank','noopener')}
function kiEnableAlerts(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(AC){KI_AUDIO=new AC();KI_AUDIO.resume()}
  KI_ALERTS=true;
  if('Notification'in window&&Notification.permission==='default')Notification.requestPermission();
  kiBeep();kiStatus('Avisos ativados enquanto esta tela estiver aberta. Deixe o painel de pré-cadastros aberto para receber o alerta.');
 }catch(e){kiStatus('Não foi possível ativar o som neste navegador.',true)}
}
function kiBeep(){
 if(!KI_ALERTS||!KI_AUDIO)return;
 try{const osc=KI_AUDIO.createOscillator(),gain=KI_AUDIO.createGain();osc.connect(gain);gain.connect(KI_AUDIO.destination);osc.frequency.value=880;gain.gain.setValueAtTime(.0001,KI_AUDIO.currentTime);gain.gain.exponentialRampToValueAtTime(.16,KI_AUDIO.currentTime+.03);gain.gain.exponentialRampToValueAtTime(.0001,KI_AUDIO.currentTime+.45);osc.start();osc.stop(KI_AUDIO.currentTime+.48)}catch(e){}
}
async function kiLoadRequests(){
 try{
  const data=await kiAPI('list_requests',{},true);
  KI_ROWS=(data.requests||[]).map(r=>({...r,...(r.customer_data||{}),files:Object.fromEntries((r.attachments||[]).map(a=>[a.category,{...a,data:a.url}]))}));
  const pending=KI_ROWS.filter(r=>r.status==='pending');
  const ids=new Set(pending.map(r=>r.id));
  if(KI_INITIAL_LOAD&&KI_LAST_PENDING!==null&&pending.some(r=>!KI_LAST_PENDING.has(r.id))){
   const novo=pending.find(r=>!KI_LAST_PENDING.has(r.id));
   kiStatus('🔔 NOVO PRÉ-CADASTRO: '+(novo?.nome||'Um cliente')+' enviou os dados. Abra o cadastro para analisar.');
   if(KI_ALERTS)kiBeep();
   if('Notification'in window&&Notification.permission==='granted')new Notification('Novo pré-cadastro Kronos Cred',{body:(novo?.nome||'Um cliente')+' enviou um cadastro.'});
  }
  KI_LAST_PENDING=ids;KI_INITIAL_LOAD=true;
  kiRender();
  kiStatus('Lista atualizada. '+pending.length+' cadastro(s) aguardando análise.');
 }catch(e){kiStatus('Não foi possível consultar os cadastros: '+e.message,true)}
}
function kiRender(){
 const pending=KI_ROWS.filter(x=>x.status==='pending'),approved=KI_ROWS.filter(x=>x.status==='approved');
 const item=x=>{
  const selfie=x.files?.selfie?.url||x.files?.selfie?.data;
  const avatar=selfie?'<img src="'+kiEscape(selfie)+'" alt="Foto do cliente" style="width:64px;height:64px;object-fit:cover;border-radius:50%;border:2px solid #b99a42;flex-shrink:0">':'<div style="width:64px;height:64px;border-radius:50%;background:#29251b;display:grid;place-items:center;font-size:25px;flex-shrink:0">👤</div>';
  return '<article style="border:1px solid var(--border-color);border-radius:12px;padding:14px;margin:10px 0;background:var(--bg-card)"><div style="display:flex;align-items:center;gap:12px">'+avatar+'<div style="min-width:0;flex:1"><strong style="display:block">'+kiEscape(x.nome||'Sem nome')+'</strong><small style="color:var(--text-muted)">'+new Date(x.created_at).toLocaleString('pt-BR')+'</small></div></div><div style="color:var(--text-muted);font-size:.84rem;margin:10px 0">CPF: '+kiEscape(x.cpf||'—')+' • WhatsApp: '+kiEscape(x.tel||'—')+'<br>Anexos: '+(x.attachments||[]).length+'</div><button class="btn-primary" style="width:100%;margin-top:4px" onclick="kiOpenDetails(\''+x.id+'\')">Ver cadastro completo</button>'+(x.status==='approved'?'<small style="display:block;color:#a7f3d0;margin-top:9px">✓ Aprovado</small>':'')+'</article>';
 };
 const p=document.getElementById('ki-requests'),a=document.getElementById('ki-approved');
 if(p)p.innerHTML=pending.length?pending.map(item).join(''):'<p style="color:var(--text-muted)">Nenhum pré-cadastro aguardando análise.</p>';
 if(a)a.innerHTML=approved.length?approved.map(item).join(''):'<p style="color:var(--text-muted)">Nenhum cadastro aprovado nesta consulta.</p>';
}
async function kiOpenDetails(id){
 let x=KI_ROWS.find(r=>String(r.id)===String(id));if(!x)return;
 try{
  const paths=(x.attachments||[]).map(a=>a.path).filter(Boolean);
  if(paths.length){const signed=await kiAPI('sign_files',{paths},true);const map=new Map((signed.files||[]).map(f=>[f.path,f.url]));x.attachments=x.attachments.map(a=>({...a,url:map.get(a.path)||a.url}));x.files=Object.fromEntries(x.attachments.map(a=>[a.category,{...a,data:a.url}]));}
 }catch(e){kiStatus('Não foi possível atualizar os links dos anexos: '+e.message,true)}
 const files=Object.entries(x.files||{});
 const labels={selfie:'Foto segurando documento',frente:'Documento — frente',verso:'Documento — verso',casa:'Foto da residência',residencia:'Comprovante de endereço',renda:'Holerite ou extrato bancário',video:'Vídeo de apresentação'};
 const fileHtml=files.length?files.map(([key,v])=>{
  const label=kiEscape(labels[key]||key),name=kiEscape(v.name||key),url=String(v.url||v.data||''),type=String(v.type||'');
  if(!url)return '<p>'+label+': arquivo sem pré-visualização.</p>';
  const safe=kiEscape(url);
  if(type.startsWith('image/'))return '<div style="margin:16px 0;padding:12px;border:1px solid var(--border-color);border-radius:10px"><strong>'+label+'</strong><p><img src="'+safe+'" alt="'+name+'" style="display:block;width:100%;max-width:180px;max-height:180px;object-fit:cover;border-radius:10px;margin-top:8px;background:#080d17"></p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><a href="'+safe+'" target="_blank" rel="noopener" style="padding:9px 13px;border-radius:8px;background:#334155;color:#fff;text-decoration:none">Abrir imagem</a><a href="'+safe+'" download="'+name+'" style="padding:9px 13px;border-radius:8px;background:#a9822f;color:#17120a;font-weight:700;text-decoration:none">Baixar imagem</a></div></div>';
  if(type.startsWith('video/'))return '<div style="margin:16px 0;padding:12px;border:1px solid var(--border-color);border-radius:10px"><strong>'+label+'</strong><video controls playsinline preload="metadata" src="'+safe+'" style="display:block;width:100%;max-height:420px;margin-top:10px;border-radius:10px;background:#000"></video><p><a href="'+safe+'" target="_blank" rel="noopener">Abrir / baixar vídeo: '+name+'</a></p></div>';
  if(type==='application/pdf')return '<div style="margin:16px 0"><strong>'+label+'</strong><p><a href="'+safe+'" target="_blank" rel="noopener">Abrir PDF: '+name+'</a></p></div>';
  return '<p><strong>'+label+':</strong> <a href="'+safe+'" target="_blank" rel="noopener">Abrir '+name+'</a></p>';
 }).join(''):'<p>Nenhum documento anexado.</p>';
 let modal=document.getElementById('ki-details-screen');
 if(!modal){modal=document.createElement('div');modal.id='ki-details-screen';modal.style.cssText='position:fixed;inset:0;z-index:99999;background:#090b10;color:#f4f4f5;overflow-y:auto;padding:16px;';document.body.appendChild(modal);}
 modal.innerHTML='<div style="max-width:760px;margin:0 auto;padding-bottom:30px"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;position:sticky;top:0;background:#090b10;padding:10px 0;border-bottom:1px solid #38332a"><button class="btn-secondary" onclick="kiCloseDetails()">← Voltar</button><strong>Detalhes do cadastro</strong></div><h2 style="margin:20px 0 6px">'+kiEscape(x.nome||'Cadastro')+'</h2><small style="color:#aaa">Recebido em '+new Date(x.created_at).toLocaleString('pt-BR')+'</small><div style="margin-top:20px;color:var(--text-muted)"><p><strong>Nome:</strong> '+kiEscape(x.nome||'—')+'</p><p><strong>CPF:</strong> '+kiEscape(x.cpf||'—')+'</p><p><strong>Nascimento:</strong> '+kiEscape(x.nasc||'—')+'</p><p><strong>WhatsApp:</strong> '+kiEscape(x.tel||'—')+'</p><p><strong>Endereço:</strong> '+kiEscape(x.endereco||'—')+'</p><p><strong>Ocupação / fonte de renda:</strong> '+kiEscape(x.forma_renda||'—')+'</p><p><strong>Valor solicitado:</strong> '+kiEscape(x.valor_solicitado||'—')+'</p><hr style="border-color:var(--border-color);margin:18px 0"><h3>Fotos e documentos enviados</h3>'+fileHtml+'</div>'+(x.status==='pending'?'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:24px"><button class="btn-primary" onclick="kiApprove(\''+x.id+'\')">✓ Aprovar e cadastrar</button><button class="btn-delete" onclick="kiReject(\''+x.id+'\')">✕ Recusar</button></div>':'<p style="color:#a7f3d0;margin-top:20px">Cadastro aprovado.</p>')+'</div>';
 modal.style.display='block';document.body.style.overflow='hidden';
}
function kiCloseDetails(){const m=document.getElementById('ki-details-screen');if(m)m.style.display='none';document.body.style.overflow=''}
async function kiApprove(id){
 const r=KI_ROWS.find(x=>String(x.id)===String(id));if(!r)return;
 const old=Array.isArray(clientes)?clientes.slice():[];
 try{
  if(old.some(c=>String(c.solicitacaoLocalId)===String(id))){kiStatus('Este cadastro já está na lista de clientes.');return}
  const d=r.customer_data||r;
  const cliente={id:Date.now(),solicitacaoLocalId:id,nome:String(d.nome||'').trim(),tel:String(d.tel||'').replace(/\D/g,''),cpf:String(d.cpf||''),nasc:String(d.nasc||''),endereco:String(d.endereco||''),empresaTrabalho:'',modalidade:String(d.forma_renda||'CLT'),valorSolicitado:String(d.valor_solicitado||''),cargo:'',renda:0,telComercial:'',referencia:'',fotoDoc:null,fotoSelfie:null,anexosDossie:(r.attachments||[]).map(a=>({categoria:a.category,nome:a.name||a.category,tipo:a.type||'',dataLocal:'',url:a.url||'',path:a.path,bucket:KI_BUCKET})),cadastradoEm:new Date().toLocaleDateString('pt-BR')};
  clientes.push(cliente);
  localStorage.setItem(P+'clientes',JSON.stringify(clientes));
  try{await kiAPI('decide',{requestId:id,status:'approved',note:'Aprovado pelo painel de teste.'},true)}
  catch(e){clientes=old;localStorage.setItem(P+'clientes',JSON.stringify(old));throw e}
  r.status='approved';kiRender();kiCloseDetails();
  try{filtrarClientesTabela()}catch(e){}try{atualizarDashboard()}catch(e){}
  kiStatus('Aprovado! O cliente entrou na lista desta cópia de teste. Os documentos continuam guardados no armazenamento privado.');
 }catch(e){kiStatus('Falha ao aprovar: '+e.message,true)}
}
async function kiReject(id){
 if(!confirm('Recusar este pré-cadastro? Ele não será incluído na lista de clientes.'))return;
 try{await kiAPI('decide',{requestId:id,status:'rejected',note:'Recusado pelo painel de teste.'},true);KI_ROWS=KI_ROWS.filter(r=>String(r.id)!==String(id));kiRender();kiCloseDetails();kiStatus('Pré-cadastro recusado.')}
 catch(e){kiStatus('Não foi possível recusar: '+e.message,true)}
}
async function kiUnlock(){
 const input=document.getElementById('ki-admin-key'),key=input?.value.trim();
 if(key)sessionStorage.setItem('kronos_intake_admin_key',key);
 try{await kiLoadRequests();if(input)input.value='';}
 catch(e){kiStatus(e.message,true)}
}
function kiShowView(){kiLoadRequests()}
function kiStartPolling(){if(window.KI_POLL_TIMER)clearInterval(window.KI_POLL_TIMER);window.KI_POLL_TIMER=setInterval(()=>{if(sessionStorage.getItem('kronos_intake_admin_key'))kiLoadRequests()},20000)}
kiStartPolling();
