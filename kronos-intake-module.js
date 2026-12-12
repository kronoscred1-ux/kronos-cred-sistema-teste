/* Pré-cadastro local integrado à tela Clientes — teste isolado sem Firebase/Supabase. */
const KI_DB_KEY='kronos_local_intake_v2';
const KI_LINK_KEY='kronos_local_intake_links_v2';
let KI_LAST_LINK='';
function kiRead(key, fallback=[]){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch(e){return fallback}}
function kiWrite(key,val){localStorage.setItem(key,JSON.stringify(val))}
function kiStatus(msg,error=false){const e=document.getElementById('ki-status');if(!e)return;e.style.display='block';e.style.color=error?'#fecaca':'#a7f3d0';e.style.background=error?'rgba(127,29,29,.22)':'rgba(6,78,59,.22)';e.textContent=msg}
function kiChecked(id,fallback=false){const el=document.getElementById(id);return el?!!el.checked:!!fallback}
function kiCreateLink(){try{const token=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2));const days=Number(document.getElementById('ki-expiry').value)||14;const links=kiRead(KI_LINK_KEY,[]);links.push({token,created:Date.now(),expires:Date.now()+days*86400000,used:false,label:document.getElementById('ki-label').value.trim()||'Pré-cadastro Cronos Cred',config:{cpf:kiChecked('ki-cpf',true),nasc:kiChecked('ki-nasc',false),endereco:kiChecked('ki-endereco',false),selfie:kiChecked('ki-selfie_documento',true),frente:kiChecked('ki-documento_frente',true),verso:kiChecked('ki-documento_verso',true),casa:kiChecked('ki-foto_residencia',false),residencia:kiChecked('ki-comprovante_endereco',true),renda:kiChecked('ki-holerite_extrato',false),video:kiChecked('ki-video_declaracao',false)}});kiWrite(KI_LINK_KEY,links);KI_LAST_LINK=new URL('./pre-cadastro.html',location.href).href+'?token='+encodeURIComponent(token);document.getElementById('ki-link-output').value=KI_LAST_LINK;document.getElementById('ki-link-area').style.display='block';kiStatus('Link criado. Você pode copiar ou compartilhar pelo WhatsApp. Os dados ficam neste navegador.')}catch(e){kiStatus('Não foi possível gerar o link: '+e.message,true)}}
function kiCopyLink(){const el=document.getElementById('ki-link-output');el.select();el.setSelectionRange(0,99999);try{document.execCommand('copy');kiStatus('Link copiado.')}catch(e){kiStatus('Selecione e copie o link exibido.',true)}}
function kiOpenLink(){if(KI_LAST_LINK)window.open(KI_LAST_LINK,'_blank')}
function kiSendWhatsApp(){if(!KI_LAST_LINK)return;const label=document.getElementById('ki-label')?.value.trim()||'Kronos Cred';const msg='Olá! Segue seu link de pré-cadastro da '+label+': '+KI_LAST_LINK+'\\n\\nPreencha seus dados e envie as informações solicitadas.';window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank','noopener');}
function kiEscape(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function kiPreviewImage(btn){
 const img=btn.closest('div').parentElement.querySelector('img');if(!img)return;
 let m=document.getElementById('ki-image-preview');
 if(!m){m=document.createElement('div');m.id='ki-image-preview';m.style.cssText='position:fixed;inset:0;z-index:100001;background:#000e;display:flex;align-items:center;justify-content:center;padding:14px';m.innerHTML='<div style="width:100%;max-width:720px;max-height:95vh;display:flex;flex-direction:column;gap:10px"><button type="button" onclick="kiCloseImagePreview()" style="align-self:flex-end;padding:10px 16px;border:0;border-radius:8px;background:#a9822f;color:#17120a;font-weight:800">Fechar ✕</button><img id="ki-image-preview-content" style="max-width:100%;max-height:82vh;object-fit:contain;margin:auto;border-radius:8px"></div>';document.body.appendChild(m);}
 document.getElementById('ki-image-preview-content').src=img.src;m.style.display='flex';
}
function kiCloseImagePreview(){const m=document.getElementById('ki-image-preview');if(m)m.style.display='none';}
async function kiDownloadImage(btn,name){
 const img=btn.closest('div').parentElement.querySelector('img');if(!img)return;
 try{const response=await fetch(img.src);const blob=await response.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name||'documento';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
 catch(e){alert('Não foi possível baixar a imagem neste navegador. Toque em Abrir imagem e use o menu do navegador para salvar.');}
}
function kiDetails(x){
 const files=Object.entries(x.files||{});
 const fileHtml=files.length?files.map(([key,v])=>{
  const labels={selfie:'Foto segurando documento',frente:'Documento — frente',verso:'Documento — verso',casa:'Foto da residência',residencia:'Comprovante de endereço',renda:'Holerite ou extrato bancário',video:'Vídeo de apresentação'};
  const label=kiEscape(labels[key]||key),name=kiEscape(v.name||key),data=String(v.data||''),type=String(v.type||'');
  if(!data)return '<p>'+label+': arquivo sem pré-visualização.</p>';
  const safe=data.replace(/"/g,'%22');
  if(type.startsWith('image/'))return '<div style="margin:16px 0;padding:12px;border:1px solid var(--border-color);border-radius:10px"><strong>'+label+'</strong><p><img src="'+safe+'" alt="'+name+'" style="display:block;width:100%;max-width:150px;max-height:150px;object-fit:cover;border-radius:10px;margin-top:8px;background:#080d17"></p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" onclick="kiPreviewImage(this)" style="padding:9px 13px;border:0;border-radius:8px;background:#334155;color:#fff">Abrir imagem</button><button type="button" onclick="kiDownloadImage(this,\''+name.replace(/\\/g,'\\\\').replace(/'/g,"\\'")+'\')" style="padding:9px 13px;border:0;border-radius:8px;background:#a9822f;color:#17120a;font-weight:700">Baixar imagem</button></div></div>';
  if(type.startsWith('video/'))return '<div style="margin:16px 0;padding:12px;border:1px solid var(--border-color);border-radius:10px"><strong>'+label+'</strong><video controls playsinline preload="metadata" src="'+safe+'" style="display:block;width:100%;max-height:420px;margin-top:10px;border-radius:10px;background:#000"></video><p><a href="'+safe+'" download="'+name+'">Baixar vídeo: '+name+'</a></p></div>';
  if(type==='application/pdf')return '<div style="margin:16px 0"><strong>'+label+'</strong><p><a href="'+safe+'" target="_blank" rel="noopener">Abrir PDF: '+name+'</a></p></div>';
  return '<p><strong>'+label+':</strong> <a href="'+safe+'" target="_blank" rel="noopener">Abrir '+name+'</a></p>';
 }).join(''):'<p>Nenhum documento anexado.</p>';
 return '<div style="color:var(--text-muted);font-size:.95rem"><p><strong>Nome:</strong> '+kiEscape(x.nome||'—')+'</p><p><strong>CPF:</strong> '+kiEscape(x.cpf||'—')+'</p><p><strong>Nascimento:</strong> '+kiEscape(x.nasc||'—')+'</p><p><strong>WhatsApp:</strong> '+kiEscape(x.tel||'—')+'</p><p><strong>Endereço:</strong> '+kiEscape(x.endereco||'—')+'</p><p><strong>Ocupação / fonte de renda:</strong> '+kiEscape(x.forma_renda||'—')+'</p><p><strong>Valor solicitado:</strong> '+kiEscape(x.valor_solicitado||'—')+'</p><hr style="border-color:var(--border-color);margin:18px 0"><h3>Fotos e documentos enviados</h3>'+fileHtml+'</div>';
}
function kiOpenDetails(id){
 const x=kiRead(KI_DB_KEY,[]).find(r=>String(r.id)===String(id));if(!x)return;
 let modal=document.getElementById('ki-details-screen');
 if(!modal){modal=document.createElement('div');modal.id='ki-details-screen';modal.style.cssText='position:fixed;inset:0;z-index:99999;background:#090b10;color:#f4f4f5;overflow-y:auto;padding:16px;';document.body.appendChild(modal);}
 modal.innerHTML='<div style="max-width:760px;margin:0 auto;padding-bottom:30px"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;position:sticky;top:0;background:#090b10;padding:10px 0;border-bottom:1px solid #38332a"><button class="btn-secondary" onclick="kiCloseDetails()">← Voltar</button><strong>Detalhes do cadastro</strong></div><h2 style="margin:20px 0 6px">'+kiEscape(x.nome||'Cadastro')+'</h2><small style="color:#aaa">Recebido em '+new Date(x.created).toLocaleString('pt-BR')+'</small><div style="margin-top:20px">'+kiDetails(x)+'</div>'+(x.status==='Pendente'?'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:24px"><button class="btn-primary" onclick="kiApprove(\''+x.id+'\');kiCloseDetails()">✓ Aprovar e cadastrar</button><button class="btn-delete" onclick="kiReject(\''+x.id+'\');kiCloseDetails()">✕ Recusar</button></div>':'<p style="color:#a7f3d0;margin-top:20px">Cadastro aprovado.</p>')+'</div>';
 modal.style.display='block';document.body.style.overflow='hidden';
}
function kiCloseDetails(){const m=document.getElementById('ki-details-screen');if(m)m.style.display='none';document.body.style.overflow='';}
function kiRender(){
 const rows=kiRead(KI_DB_KEY,[]),pending=rows.filter(x=>x.status==='Pendente'),approved=rows.filter(x=>x.status==='Aprovado');
 const item=x=>{
  const selfie=x.files&&x.files.selfie&&x.files.selfie.data;
  const avatar=selfie?'<img src="'+String(selfie).replace(/"/g,'%22')+'" alt="Foto do cliente" style="width:64px;height:64px;object-fit:cover;border-radius:50%;border:2px solid #b99a42;flex-shrink:0">':'<div style="width:64px;height:64px;border-radius:50%;background:#29251b;display:grid;place-items:center;font-size:25px;flex-shrink:0">👤</div>';
  return '<article style="border:1px solid var(--border-color);border-radius:12px;padding:14px;margin:10px 0;background:var(--bg-card)"><div style="display:flex;align-items:center;gap:12px">'+avatar+'<div style="min-width:0;flex:1"><strong style="display:block">'+kiEscape(x.nome||'Sem nome')+'</strong><small style="color:var(--text-muted)">'+new Date(x.created).toLocaleString('pt-BR')+'</small></div></div><div style="color:var(--text-muted);font-size:.84rem;margin:10px 0">CPF: '+kiEscape(x.cpf||'—')+' • WhatsApp: '+kiEscape(x.tel||'—')+'<br>Anexos: '+Object.keys(x.files||{}).length+'</div><button class="btn-primary" style="width:100%;margin-top:4px" onclick="kiOpenDetails(\''+x.id+'\')">Ver cadastro completo</button>'+(x.status==='Aprovado'?'<small style="display:block;color:#a7f3d0;margin-top:9px">✓ Aprovado e incluído na lista de clientes</small>':'')+'</article>';
 };
 const p=document.getElementById('ki-requests'),a=document.getElementById('ki-approved');
 if(p)p.innerHTML=pending.length?pending.map(item).join(''):'<p style="color:var(--text-muted)">Nenhum pré-cadastro aguardando análise.</p>';
 if(a)a.innerHTML=approved.length?approved.map(item).join(''):'<p style="color:var(--text-muted)">Nenhum cadastro aprovado ainda.</p>';
}
function kiShowView(){kiRender()}
function kiApprove(id){const rows=kiRead(KI_DB_KEY,[]),r=rows.find(x=>x.id===id);if(!r)return;try{const clientesAtual=Array.isArray(clientes)?clientes:[];if(clientesAtual.some(c=>String(c.solicitacaoLocalId)===String(id))){kiStatus('Este cadastro já está na lista de clientes.');return}const d=r;const cliente={id:Date.now(),solicitacaoLocalId:id,nome:String(d.nome||'').trim(),tel:String(d.tel||'').replace(/\D/g,''),cpf:String(d.cpf||''),nasc:String(d.nasc||''),endereco:String(d.endereco||''),empresaTrabalho:'',modalidade:String(d.forma_renda||'CLT'),valorSolicitado:String(d.valor_solicitado||''),cargo:'',renda:0,telComercial:'',referencia:'',fotoDoc:null,fotoSelfie:null,anexosDossie:Object.entries(d.files||{}).map(([k,v])=>({categoria:k,nome:v.name||k,tipo:v.type||'',dataLocal:v.data||'',url:v.data||''})),cadastradoEm:new Date().toLocaleDateString('pt-BR')};clientes.push(cliente);localStorage.setItem(P+'clientes',JSON.stringify(clientes));r.status='Aprovado';r.approvedAt=Date.now();kiWrite(KI_DB_KEY,rows);try{filtrarClientesTabela()}catch(e){}try{atualizarDashboard()}catch(e){}kiRender();kiStatus('Aprovado! O cliente foi incluído na lista principal desta cópia de teste.')}catch(e){kiStatus('Falha ao aprovar: '+e.message,true)}}
function kiReject(id){if(!confirm('Recusar este pré-cadastro? Ele será removido da fila e não entrará na lista de clientes.'))return;const rows=kiRead(KI_DB_KEY,[]).filter(x=>x.id!==id);kiWrite(KI_DB_KEY,rows);kiRender();kiStatus('Pré-cadastro recusado e removido da fila.')}

// Acesso administrativo local exclusivo do ambiente de teste, sem chave Supabase.
function kiUnlock(){kiRender();kiStatus('Modo de teste local liberado. Os cadastros deste navegador serão exibidos abaixo.');}
function kiLoadRequests(){kiRender();kiStatus('Lista local atualizada.');}
