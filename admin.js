/* Painel administrativo do jornal Fora da Manchete.
   Fala com o Supabase (login, banco, imagens). Nenhuma senha ou chave secreta fica neste arquivo. */
(function(){
var C=window.CMS_CONFIG||{},L=window.CMSLIB,esc=L.esc;
var app=document.getElementById('app');
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function toast(msg,err){var t=$('#toast');t.textContent=msg;t.className='on'+(err?' err':'');clearTimeout(toast.t);toast.t=setTimeout(function(){t.className=''},err?5000:2400)}
function errMsg(e){var m=(e&&e.message)||String(e);if(/row-level security|permission denied/i.test(m))return 'Sem permissão. Seu usuário precisa estar na lista de administradores.';if(/Failed to fetch|NetworkError/i.test(m))return 'Sem conexão com o servidor. Verifique a internet.';if(/duplicate key/i.test(m))return 'Já existe um registro com esse nome/endereço.';return m}

if(!C.SUPABASE_URL||!C.SUPABASE_ANON_KEY||!window.supabase){
 app.innerHTML='<div class="login"><img src="assets/studio_logo_sol.png" width="64" alt=""><h1>Painel ainda não configurado</h1><p>Falta colocar o endereço e a chave pública do Supabase no arquivo <b>config.js</b>. Siga o passo 3 do guia de instalação.</p></div>';return}
var sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
var S={user:null,admin:false,cats:[],edit:null,dirty:false};

/* ---------- utilidades ---------- */
function now(){return new Date().toISOString()}
function toLocalInput(iso){if(!iso)return '';var d=new Date(iso);var o=d.getTimezoneOffset();return new Date(d.getTime()-o*60000).toISOString().slice(0,16)}
function fromLocalInput(v){return v?new Date(v).toISOString():null}
function eff(m){var f=m.publicar_em&&new Date(m.publicar_em)>new Date();
 if(m.status==='rascunho')return 'rascunho';
 if(f)return 'agendada';
 return 'publicada'}
function badge(m){var e=eff(m);return '<span class="badge '+(e==='publicada'?'pub':e==='agendada'?'ag':'ras')+'">'+(e==='publicada'?'Publicada':e==='agendada'?'Agendada':'Rascunho')+'</span>'+(m.destaque?'<span class="badge dst">Destaque</span>':'')}
function catName(id){var c=S.cats.filter(function(x){return x.id===id})[0];return c?c.nome:'Sem categoria'}
function modal(title,html,onMount){var m=document.createElement('div');m.className='modal';m.innerHTML='<div class="box" role="dialog" aria-modal="true"><h3>'+esc(title)+'</h3>'+html+'</div>';document.body.appendChild(m);m.addEventListener('click',function(e){if(e.target===m)close()});function close(){m.remove()}if(onMount)onMount(m,close);return close}
function ask(title,fields,ok,okLabel){modal(title,fields.map(function(f,i){return '<div class="fld"><label for="ask'+i+'">'+esc(f.label)+'</label><input id="ask'+i+'" type="'+(f.type||'text')+'" value="'+esc(f.value||'')+'" placeholder="'+esc(f.ph||'')+'"></div>'}).join('')+'<div class="acts"><button class="abtn red" data-ok>'+esc(okLabel||'Confirmar')+'</button><button class="abtn" data-no>Cancelar</button></div>',function(m,close){
 var first=$('input',m);if(first)setTimeout(function(){first.focus()},50);
 $('[data-no]',m).onclick=close;$('[data-ok]',m).onclick=function(){var v=$$('input',m).map(function(i){return i.value.trim()});close();ok(v)}})}
function confirmBox(msg,ok,label){modal('Confirmar','<p>'+esc(msg)+'</p><div class="acts"><button class="abtn red" data-ok>'+esc(label||'Sim, continuar')+'</button><button class="abtn" data-no>Cancelar</button></div>',function(m,close){$('[data-no]',m).onclick=close;$('[data-ok]',m).onclick=function(){close();ok()}})}

/* imagens: reduz no aparelho (tira dados de localização), envia ao Supabase Storage e registra em "midias" */
function resizeImage(file,max){return new Promise(function(res,rej){var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var r=Math.min(1,max/Math.max(img.width,img.height));var c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);c.toBlob(function(b){URL.revokeObjectURL(u);b?res(b):rej(new Error('Falha ao processar a imagem'))},'image/jpeg',.88)};img.onerror=function(){rej(new Error('Arquivo de imagem inválido'))};img.src=u})}
function uid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)}
function uploadFile(file,max){
 var isPdf=/pdf$/i.test(file.type);var d=new Date();var folder=d.getFullYear()+'/'+String(d.getMonth()+1).padStart(2,'0');
 var p=isPdf?Promise.resolve(file):resizeImage(file,max||1600);
 return p.then(function(blob){var path=folder+'/'+uid()+(isPdf?'.pdf':'.jpg');
  return sb.storage.from('imagens').upload(path,blob,{contentType:isPdf?'application/pdf':'image/jpeg',cacheControl:'31536000',upsert:false}).then(function(r){
   if(r.error)throw r.error;var url=sb.storage.from('imagens').getPublicUrl(path).data.publicUrl;
   return sb.from('midias').insert({url:url,caminho:path,nome:file.name||''}).then(function(){return url})})})}
function pick(cb,opts){opts=opts||{};var i=document.createElement('input');i.type='file';i.accept=opts.pdf?'application/pdf':'image/*';if(opts.multiple)i.multiple=true;i.onchange=function(){var fs=Array.prototype.slice.call(i.files||[]);if(!fs.length)return;toast('Enviando '+(fs.length>1?fs.length+' arquivos':'arquivo')+'...');
 Promise.all(fs.map(function(f){return uploadFile(f,opts.max)})).then(function(urls){toast('Envio concluído');cb(urls)}).catch(function(e){toast(errMsg(e),true)})};i.click()}

/* ---------- estrutura (cabeçalho, menu) ---------- */
var NAV=[['#/','Painel'],['#/materias','Matérias'],['#/edicoes','Edições'],['#/categorias','Categorias'],['#/midias','Imagens']];
function route(){var h=location.hash||'#/';var p=h.replace(/^#/,'').split('/').filter(Boolean);return {name:p[0]||'painel',arg:p[1]}}
function shell(inner,hideBottom){var r=route();var cur='#/'+(r.name==='painel'?'':r.name==='materia'?'materias':r.name);
 var nav=NAV.map(function(n){return '<a href="'+n[0]+'"'+(n[0]===cur?' aria-current="page"':'')+'>'+n[1]+'</a>'}).join('');
 var bn='<a href="#/"'+(cur==='#/'?' aria-current="page"':'')+'>Painel</a><a href="#/materias"'+(cur==='#/materias'?' aria-current="page"':'')+'>Matérias</a><a class="plus" href="#/materia/nova">+ Nova</a><a href="#/edicoes"'+(cur==='#/edicoes'?' aria-current="page"':'')+'>Edições</a><a href="#/mais"'+(cur==='#/mais'||cur==='#/categorias'||cur==='#/midias'?' aria-current="page"':'')+'>Mais</a>';
 app.innerHTML='<div class="a-top"><div class="in"><img src="assets/studio_logo_sol.png" alt=""><div><b>Painel do jornal</b><small>Fora do Expediente</small></div><span class="sp"></span><a class="mini" href="index.html" target="_blank" rel="noopener">Ver site</a><button class="mini logout" id="out">Sair</button></div><nav class="a-nav" aria-label="Painel">'+nav+'</nav></div><main class="a-main" id="view">'+inner+'</main>'+(hideBottom?'':'<nav class="bnav" aria-label="Menu">'+bn+'</nav>');
 var o=$('#out');if(o)o.onclick=logout}
function logout(){sb.auth.signOut().then(function(){S.user=null;S.admin=false;start()})}

/* ---------- login ---------- */
function loginView(msg){
 app.innerHTML='<div class="login"><img src="assets/studio_logo_sol.png" width="64" height="64" alt=""><h1>Painel do jornal</h1><p class="hint">Acesso restrito à equipe do Fora do Expediente.</p><form id="lf" style="display:grid;gap:14px;margin-top:18px;max-width:none" novalidate><div class="fld" style="margin:0"><label for="le">E-mail</label><input id="le" type="email" autocomplete="username" inputmode="email" autocapitalize="none" required></div><div class="fld" style="margin:0"><label for="lp">Senha</label><input id="lp" type="password" autocomplete="current-password" required></div><p class="err" id="lerr">'+esc(msg||'')+'</p><button class="abtn red big" type="submit">Entrar</button></form></div>';
 $('#lf').onsubmit=function(e){e.preventDefault();var b=$('button',this);b.disabled=true;b.textContent='Entrando...';
  sb.auth.signInWithPassword({email:$('#le').value.trim(),password:$('#lp').value}).then(function(r){if(r.error){b.disabled=false;b.textContent='Entrar';$('#lerr').textContent=/invalid/i.test(r.error.message)?'E-mail ou senha incorretos.':errMsg(r.error);return}start()}).catch(function(e){b.disabled=false;b.textContent='Entrar';$('#lerr').textContent=errMsg(e)})}}
function notAdminView(err){app.innerHTML='<div class="login"><img src="assets/studio_logo_sol.png" width="64" alt=""><h1>Acesso não liberado</h1><p>Seu login funcionou, mas este usuário ainda não está na lista de administradores. Rode o passo 7 do arquivo <b>schema.sql</b> (veja o guia) e entre de novo.</p>'+(err?'<p class="hint">Erro técnico: '+esc(err.message||String(err))+(err.code?' ('+esc(err.code)+')':'')+'. Se aparecer "permission denied", rode o passo 6b do schema.sql.</p>':'')+'<p class="hint">'+esc(S.user.email||'')+'</p><button class="abtn" id="out2">Sair</button></div>';$('#out2').onclick=logout}

/* ---------- dados ---------- */
function loadCats(){return sb.from('categorias').select('*').order('ordem',{ascending:true}).then(function(r){if(r.error)throw r.error;S.cats=r.data||[]})}
function loadMaterias(){return sb.from('materias').select('id,slug,titulo,status,publicar_em,criado_em,atualizado_em,destaque,categoria_id,capa_url').order('atualizado_em',{ascending:false}).limit(500).then(function(r){if(r.error)throw r.error;return r.data||[]})}
function siteUrl(path){return (C.SITE_URL||'').replace(/\/$/,'')+'/'+path}

/* ---------- painel ---------- */
function viewPainel(){
 shell('<p>Carregando...</p>');
 Promise.all([loadMaterias(),sb.from('edicoes').select('id',{count:'exact',head:true})]).then(function(r){
  var ms=r[0];var pub=ms.filter(function(m){return eff(m)==='publicada'}),ras=ms.filter(function(m){return eff(m)==='rascunho'}),ag=ms.filter(function(m){return eff(m)==='agendada'});
  var last=pub.slice().sort(function(a,b){return new Date(b.publicar_em||b.criado_em)-new Date(a.publicar_em||a.criado_em)}).slice(0,5);
  var dst=ms.filter(function(m){return m.destaque&&eff(m)==='publicada'});
  $('#view').innerHTML='<h1>Painel</h1><div class="tools"><a class="abtn red big" href="#/materia/nova">Nova matéria</a><a class="abtn big" href="#/edicoes">Edições do jornal</a><a class="abtn big" href="#/materias">Todas as matérias</a></div>'+
  '<div class="stats"><div class="stat"><b>'+pub.length+'</b><span>Publicadas</span></div><div class="stat"><b>'+ras.length+'</b><span>Rascunhos</span></div><div class="stat"><b>'+ag.length+'</b><span>Agendadas</span></div><div class="stat red"><b>'+dst.length+'</b><span>Em destaque</span></div></div>'+
  '<h2>Últimas publicações</h2>'+(last.length?last.map(rowM).join(''):'<div class="empty">Nenhuma matéria publicada pelo painel ainda. Crie a primeira.</div>')+
  (ag.length?'<h2>Agendadas</h2>'+ag.map(rowM).join(''):'')+
  (ras.length?'<h2>Rascunhos recentes</h2>'+ras.slice(0,4).map(rowM).join(''):'');
  bindRows()}).catch(function(e){$('#view').innerHTML='<div class="empty">'+esc(errMsg(e))+'</div>'})}
function rowM(m){var when=m.publicar_em?L.fmtDateTime(m.publicar_em):'Criada em '+L.fmtDateTime(m.criado_em);
 return '<div class="row" data-id="'+m.id+'">'+(m.capa_url?'<img class="th" src="'+esc(m.capa_url)+'" alt="">':'')+'<div class="t">'+badge(m)+'<b>'+esc(m.titulo)+'</b><small>'+esc(catName(m.categoria_id))+' · '+esc(when)+'</small></div><div class="acts"><a class="mini" href="#/materia/'+m.id+'">Editar</a><a class="mini" href="materia.html?s='+encodeURIComponent(m.slug)+'" target="_blank" rel="noopener">Ver</a><button class="mini" data-a="dest">'+(m.destaque?'Tirar destaque':'Destacar')+'</button><button class="mini" data-a="pub">'+(eff(m)==='rascunho'?'Publicar':'Despublicar')+'</button><button class="mini danger" data-a="del">Excluir</button></div></div>'}
function bindRows(){$$('.row[data-id]').forEach(function(r){var id=r.getAttribute('data-id');$$('[data-a]',r).forEach(function(b){b.onclick=function(){rowAct(id,b.getAttribute('data-a'))}})})}
function rowAct(id,a){
 sb.from('materias').select('*').eq('id',id).single().then(function(r){if(r.error)throw r.error;var m=r.data;
  if(a==='dest')return upd(id,{destaque:!m.destaque},m.destaque?'Destaque removido':'Matéria em destaque');
  if(a==='pub'){if(eff(m)==='rascunho')return upd(id,{status:'publicada',publicar_em:(m.publicar_em&&new Date(m.publicar_em)<=new Date())?m.publicar_em:now()},'Matéria publicada');return upd(id,{status:'rascunho'},'Matéria despublicada (voltou a rascunho)')}
  if(a==='del')return confirmBox('Excluir "'+m.titulo+'" para sempre? Isso não pode ser desfeito.',function(){sb.from('materias').delete().eq('id',id).then(function(r){if(r.error)return toast(errMsg(r.error),true);toast('Matéria excluída');refresh()})},'Excluir')}).catch(function(e){toast(errMsg(e),true)})}
function upd(id,patch,msg){sb.from('materias').update(patch).eq('id',id).then(function(r){if(r.error)return toast(errMsg(r.error),true);toast(msg);refresh()})}
function refresh(){render()}

/* ---------- lista de matérias ---------- */
function viewMaterias(){
 shell('<p>Carregando...</p>');
 loadMaterias().then(function(ms){
  var q='',fs='',fc='';
  function draw(){var out=ms.filter(function(m){return (!q||m.titulo.toLowerCase().indexOf(q)>=0)&&(!fs||eff(m)===fs)&&(!fc||m.categoria_id===fc)});
   $('#list').innerHTML=out.length?out.map(rowM).join(''):'<div class="empty">Nenhuma matéria encontrada.</div>';bindRows()}
  $('#view').innerHTML='<h1>Matérias</h1><div class="tools" style="grid-template-columns:2fr 1fr 1fr"><input type="search" id="q" placeholder="Buscar pelo título"><select id="fs"><option value="">Todos os estados</option><option value="publicada">Publicadas</option><option value="rascunho">Rascunhos</option><option value="agendada">Agendadas</option></select><select id="fc"><option value="">Todas as categorias</option>'+S.cats.map(function(c){return '<option value="'+c.id+'">'+esc(c.nome)+'</option>'}).join('')+'</select></div><p><a class="abtn red" href="#/materia/nova">Nova matéria</a></p><div id="list"></div>';
  $('#q').oninput=function(){q=this.value.toLowerCase();draw()};$('#fs').onchange=function(){fs=this.value;draw()};$('#fc').onchange=function(){fc=this.value;draw()};draw()}).catch(function(e){$('#view').innerHTML='<div class="empty">'+esc(errMsg(e))+'</div>'})}

/* ---------- editor ---------- */
var EMPTY={titulo:'',subtitulo:'',categoria_id:null,autor:'Fora do Expediente',status:'rascunho',publicar_em:null,capa_url:'',capa_legenda:'',capa_credito:'',corpo:'',imagens:[],fontes:[],links:[],seo_titulo:'',seo_descricao:'',destaque:true};
function viewEditor(id){
 shell('<p>Carregando...</p>',true);
 var p=id==='nova'?Promise.resolve({data:JSON.parse(JSON.stringify(EMPTY))}):sb.from('materias').select('*').eq('id',id).single();
 p.then(function(r){if(r.error)throw r.error;S.edit=r.data;S.edit.imagens=S.edit.imagens||[];S.edit.fontes=S.edit.fontes||[];S.edit.links=S.edit.links||[];S.dirty=false;drawEditor(id==='nova')}).catch(function(e){$('#view').innerHTML='<div class="empty">'+esc(errMsg(e))+'</div>'})}
function repRows(kind,items,labels){return items.map(function(it,i){return '<div class="rep" data-i="'+i+'">'+labels.map(function(l){return '<input type="text" data-k="'+l[0]+'" value="'+esc(it[l[0]]||'')+'" placeholder="'+esc(l[1])+'" aria-label="'+esc(l[1])+'">'}).join('')+'<div class="acts"><button type="button" class="mini" data-mv="-1">Subir</button><button type="button" class="mini" data-mv="1">Descer</button><button type="button" class="mini danger" data-rm>Remover</button></div></div>'}).join('')}
function drawEditor(isNew){
 var m=S.edit;
 var html='<h1>'+(isNew?'Nova matéria':'Editar matéria')+'</h1>'+
 '<div class="card2"><h3>Texto</h3><div class="fld"><label for="f-titulo">Título</label><input type="text" id="f-titulo" value="'+esc(m.titulo)+'" maxlength="180"></div><div class="fld"><label for="f-sub">Subtítulo</label><textarea id="f-sub" rows="2" maxlength="300">'+esc(m.subtitulo||'')+'</textarea></div>'+
 '<div class="fld"><span class="lbl">Corpo da reportagem</span><div class="rte-bar" id="bar"><button type="button" data-c="bold" aria-label="Negrito"><b>N</b></button><button type="button" data-c="italic" aria-label="Itálico"><i>I</i></button><button type="button" data-c="h2">Subtítulo</button><button type="button" data-c="p">Texto</button><button type="button" data-c="quote">Citação</button><button type="button" data-c="ul">Lista</button><button type="button" data-c="link">Link</button><button type="button" data-c="img">Imagem</button><button type="button" data-c="clear">Limpar</button></div><div class="rte" id="rte" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Corpo da reportagem"></div><p class="hint">Ao colar um texto, ele entra sem formatação. Use os botões para subtítulos, negrito, citações, links e imagens.</p></div></div>'+
 '<div class="card2"><h3>Capa</h3><div id="capa"></div></div>'+
 '<div class="card2"><h3>Publicação</h3><div class="cols"><div class="fld"><label for="f-cat">Categoria</label><select id="f-cat"><option value="">Sem categoria</option>'+S.cats.map(function(c){return '<option value="'+c.id+'"'+(m.categoria_id===c.id?' selected':'')+'>'+esc(c.nome)+'</option>'}).join('')+'</select></div><div class="fld"><label for="f-autor">Autor</label><input type="text" id="f-autor" value="'+esc(m.autor||'')+'"></div></div>'+
 '<div class="cols"><div class="fld"><label for="f-status">Estado</label><select id="f-status"><option value="rascunho"'+(m.status==='rascunho'?' selected':'')+'>Rascunho (não aparece no site)</option><option value="publicada"'+(m.status==='publicada'?' selected':'')+'>Publicada</option><option value="agendada"'+(m.status==='agendada'?' selected':'')+'>Agendada</option></select></div><div class="fld"><label for="f-data">Data e hora de publicação</label><input type="datetime-local" id="f-data" value="'+esc(toLocalInput(m.publicar_em))+'"><p class="hint" id="f-dhint"></p></div></div>'+
 '<div class="fld"><label style="display:flex;gap:10px;align-items:center;text-transform:none;letter-spacing:0;font-family:var(--f-body);font-size:1rem"><input type="checkbox" id="f-dest" style="width:22px;height:22px;accent-color:var(--red)"'+(m.destaque?' checked':'')+'> Destaque na página inicial</label></div></div>'+
 '<div class="card2"><h3>Imagens adicionais</h3><div id="imgs"></div><button type="button" class="abtn" id="add-img">Adicionar imagens</button></div>'+
 '<div class="card2"><h3>Fontes e referências</h3><div id="fontes"></div><button type="button" class="abtn" id="add-fonte">Adicionar fonte</button></div>'+
 '<div class="card2"><h3>Links externos</h3><div id="links"></div><button type="button" class="abtn" id="add-link">Adicionar link</button></div>'+
 '<div class="card2"><h3>SEO e compartilhamento</h3><div class="fld"><label for="f-st">Título SEO <span id="c-st"></span></label><input type="text" id="f-st" value="'+esc(m.seo_titulo||'')+'" maxlength="90"><p class="hint">Se ficar vazio, usa o título. Ideal: até 60 caracteres.</p></div><div class="fld"><label for="f-sd">Descrição SEO <span id="c-sd"></span></label><textarea id="f-sd" rows="3" maxlength="200">'+esc(m.seo_descricao||'')+'</textarea><p class="hint">Aparece no Google e na prévia do WhatsApp. Ideal: até 155 caracteres.</p></div><div class="fld"><label for="f-slug">Endereço da matéria</label><input type="text" id="f-slug" value="'+esc(m.slug||'')+'" placeholder="gerado a partir do título"><p class="hint">Só letras minúsculas, números e hífen. Depois de compartilhar, evite mudar.</p></div></div>'+
 '<div class="save-bar"><div class="in"><button class="abtn" id="b-save">Salvar</button><button class="abtn" id="b-prev">Prévia</button><button class="abtn red" id="b-pub">'+(eff(m)==='publicada'?'Atualizar':'Publicar')+'</button></div></div>';
 $('#view').innerHTML=html;
 var bar=$('.a-top');if(bar)document.documentElement.style.setProperty('--ab',bar.offsetHeight+'px');
 var rte=$('#rte');rte.innerHTML=L.sanitize(m.corpo)||'<p><br></p>';
 try{document.execCommand('defaultParagraphSeparator',false,'p')}catch(e){}
 drawCapa();drawReps();bindEditor();countSeo();hintDate();
 // aviso de saída
 rte.addEventListener('input',function(){S.dirty=true});$$('#view input,#view textarea,#view select').forEach(function(i){i.addEventListener('input',function(){S.dirty=true})})}
function drawCapa(){var m=S.edit;$('#capa').innerHTML=(m.capa_url?'<img class="thumb-up" src="'+esc(m.capa_url)+'" alt="">':'<p class="hint">Sem imagem de capa.</p>')+'<div class="acts" style="margin-bottom:12px"><button type="button" class="abtn" id="capa-up">'+(m.capa_url?'Trocar capa':'Enviar capa')+'</button>'+(m.capa_url?'<button type="button" class="mini danger" id="capa-rm">Remover</button>':'')+'</div><div class="cols"><div class="fld"><label for="f-cl">Legenda</label><input type="text" id="f-cl" value="'+esc(m.capa_legenda||'')+'"></div><div class="fld"><label for="f-cc">Crédito (fotógrafo ou fonte)</label><input type="text" id="f-cc" value="'+esc(m.capa_credito||'')+'"></div></div>';
 $('#capa-up').onclick=function(){collect();pick(function(u){S.edit.capa_url=u[0];S.dirty=true;drawCapa()})};
 var rm=$('#capa-rm');if(rm)rm.onclick=function(){collect();S.edit.capa_url='';S.dirty=true;drawCapa()}}
function drawReps(){var m=S.edit;
 $('#imgs').innerHTML=m.imagens.map(function(it,i){return '<div class="rep" data-i="'+i+'"><img class="thumb-up" src="'+esc(it.url)+'" alt=""><input type="text" data-k="legenda" value="'+esc(it.legenda||'')+'" placeholder="Legenda" aria-label="Legenda"><input type="text" data-k="credito" value="'+esc(it.credito||'')+'" placeholder="Crédito (quem fez a foto)" aria-label="Crédito"><div class="acts"><button type="button" class="mini" data-mv="-1">Subir</button><button type="button" class="mini" data-mv="1">Descer</button><button type="button" class="mini danger" data-rm>Remover</button></div></div>'}).join('');
 $('#fontes').innerHTML=repRows('fontes',m.fontes,[['nome','Nome da fonte (ex.: ACidade ON)'],['url','Link (opcional)']]);
 $('#links').innerHTML=repRows('links',m.links,[['nome','Texto do link'],['url','Endereço (https://...)']]);
 ['imgs','fontes','links'].forEach(function(k){var key=k==='imgs'?'imagens':k;var box=$('#'+k);
  $$('.rep',box).forEach(function(r){var i=+r.getAttribute('data-i');
   $$('input[data-k]',r).forEach(function(inp){inp.oninput=function(){S.edit[key][i][inp.getAttribute('data-k')]=inp.value;S.dirty=true}});
   $$('[data-mv]',r).forEach(function(b){b.onclick=function(){var j=i+(+b.getAttribute('data-mv'));if(j<0||j>=S.edit[key].length)return;collect();var a=S.edit[key];var t=a[i];a[i]=a[j];a[j]=t;S.dirty=true;drawReps()}});
   $('[data-rm]',r).onclick=function(){collect();S.edit[key].splice(i,1);S.dirty=true;drawReps()}})})}
function bindEditor(){
 var rte=$('#rte'),saved=null;
 document.addEventListener('selectionchange',function(){var s=window.getSelection();if(s.rangeCount&&rte&&rte.contains(s.anchorNode))saved=s.getRangeAt(0).cloneRange()});
 function restore(){rte.focus();if(saved){var s=window.getSelection();s.removeAllRanges();s.addRange(saved)}}
 function cmd(c,v){restore();document.execCommand(c,false,v||null);S.dirty=true}
 rte.addEventListener('paste',function(e){e.preventDefault();var t=(e.clipboardData||window.clipboardData).getData('text/plain');if(!t)return;var html=t.replace(/\r/g,'').split(/\n{1,}/).map(function(x){return x.trim()}).filter(Boolean).map(function(x){return '<p>'+esc(x)+'</p>'}).join('');document.execCommand('insertHTML',false,html);S.dirty=true});
 rte.addEventListener('click',function(e){var f=e.target.closest&&e.target.closest('figure');if(f&&rte.contains(f))confirmBox('Remover esta imagem do texto?',function(){f.remove();S.dirty=true},'Remover')});
 $$('#bar button').forEach(function(b){b.addEventListener('pointerdown',function(e){e.preventDefault()});b.addEventListener('click',function(){var c=b.getAttribute('data-c');
  if(c==='bold')cmd('bold');else if(c==='italic')cmd('italic');
  else if(c==='h2')cmd('formatBlock','h2');else if(c==='p')cmd('formatBlock','p');else if(c==='quote')cmd('formatBlock','blockquote');
  else if(c==='ul')cmd('insertUnorderedList');
  else if(c==='clear'){restore();document.execCommand('removeFormat');document.execCommand('formatBlock',false,'p');S.dirty=true}
  else if(c==='link'){var sel=saved;ask('Inserir link',[{label:'Endereço',value:'https://',type:'url'}],function(v){var u=L.safeUrl(v[0]);if(!u)return toast('Use um endereço que comece com https://',true);saved=sel;restore();if(sel&&sel.collapsed){document.execCommand('insertHTML',false,'<a href="'+esc(u)+'">'+esc(u)+'</a>')}else document.execCommand('createLink',false,u);S.dirty=true},'Inserir')}
  else if(c==='img'){var sel2=saved;pick(function(urls){ask('Legenda e crédito',[{label:'Legenda',ph:'O que a foto mostra'},{label:'Crédito',ph:'Quem fez a foto'}],function(v){saved=sel2;restore();var cap=(v[0]?esc(v[0]):'')+(v[1]?(v[0]?' ':'')+'Foto: '+esc(v[1])+'.':'');document.execCommand('insertHTML',false,'<figure><img src="'+esc(urls[0])+'" alt="'+esc(v[0]||'')+'">'+(cap?'<figcaption>'+cap+'</figcaption>':'')+'</figure><p><br></p>');S.dirty=true},'Inserir')})}})});
 $('#add-img').onclick=function(){collect();pick(function(urls){urls.forEach(function(u){S.edit.imagens.push({url:u,legenda:'',credito:''})});S.dirty=true;drawReps()},{multiple:true})};
 $('#add-fonte').onclick=function(){collect();S.edit.fontes.push({nome:'',url:''});drawReps()};
 $('#add-link').onclick=function(){collect();S.edit.links.push({nome:'',url:''});drawReps()};
 ['f-st','f-sd'].forEach(function(id){$('#'+id).addEventListener('input',countSeo)});$('#f-status').onchange=hintDate;$('#f-data').oninput=hintDate;
 $('#b-save').onclick=function(){save(false)};$('#b-prev').onclick=preview;$('#b-pub').onclick=function(){save(true)}}
function countSeo(){$('#c-st').textContent='('+$('#f-st').value.length+'/60)';$('#c-sd').textContent='('+$('#f-sd').value.length+'/155)'}
function hintDate(){var s=$('#f-status').value;$('#f-dhint').textContent=s==='agendada'?'A matéria aparece no site sozinha nesta data e hora.':s==='publicada'?'Deixe vazio para publicar agora.':'Rascunhos não aparecem no site.'}
function collect(){var m=S.edit;if(!$('#f-titulo'))return m;
 m.titulo=$('#f-titulo').value.trim();m.subtitulo=$('#f-sub').value.trim();m.corpo=L.sanitize($('#rte').innerHTML).replace(/^(<p><br><\/p>)+$/,'');
 m.categoria_id=$('#f-cat').value||null;m.autor=$('#f-autor').value.trim()||'Fora do Expediente';m.status=$('#f-status').value;m.publicar_em=fromLocalInput($('#f-data').value);
 m.destaque=$('#f-dest').checked;m.seo_titulo=$('#f-st').value.trim();m.seo_descricao=$('#f-sd').value.trim();var sv=$('#f-slug').value.trim();m.slug=sv?L.slug(sv):(m.slug||'');
 var cl=$('#f-cl'),cc=$('#f-cc');if(cl){m.capa_legenda=cl.value.trim();m.capa_credito=cc.value.trim()}
 return m}
function uniqueSlug(base,selfId){return sb.from('materias').select('id,slug').like('slug',base+'%').then(function(r){if(r.error)throw r.error;var used={};(r.data||[]).forEach(function(x){if(x.id!==selfId)used[x.slug]=1});var s=base,n=2;while(used[s])s=base+'-'+(n++);return s})}
function save(publish){
 var m=collect();
 if(!m.titulo)return toast('Escreva o título antes de salvar.',true);
 if(publish){m.status='publicada';if(!m.publicar_em||new Date(m.publicar_em)>new Date()&&$('#f-status').value!=='agendada')m.publicar_em=now()}
 if(m.status==='publicada'&&!m.publicar_em)m.publicar_em=now();
 if(m.status!=='rascunho'&&!L.stripTags(m.corpo))return toast('Escreva o corpo da reportagem antes de publicar.',true);
 if(m.status==='agendada'){if(!m.publicar_em)return toast('Escolha a data e a hora do agendamento.',true);if(new Date(m.publicar_em)<=new Date())return toast('O agendamento precisa ser no futuro.',true)}
 var btns=$$('.save-bar .abtn');btns.forEach(function(b){b.disabled=true});
 var base=m.slug||L.slug(m.titulo);
 uniqueSlug(base,m.id).then(function(slug){
  var row={slug:slug,titulo:m.titulo,subtitulo:m.subtitulo||null,categoria_id:m.categoria_id,autor:m.autor,status:m.status,publicar_em:m.publicar_em,capa_url:m.capa_url||null,capa_legenda:m.capa_legenda||null,capa_credito:m.capa_credito||null,corpo:m.corpo||'',imagens:m.imagens.filter(function(i){return i.url}),fontes:m.fontes.filter(function(f){return f.nome||f.url}),links:m.links.filter(function(l){return l.url}),seo_titulo:m.seo_titulo||null,seo_descricao:m.seo_descricao||null,destaque:m.destaque};
  var q=m.id?sb.from('materias').update(row).eq('id',m.id).select().single():sb.from('materias').insert(row).select().single();
  return q.then(function(r){if(r.error)throw r.error;return r.data})}).then(function(d){
  S.dirty=false;S.edit=d;toast(publish?'Matéria publicada':'Matéria salva');
  if(publish||d.status!=='rascunho')afterPublish(d);
  if(location.hash!=='#/materia/'+d.id){history.replaceState(null,'','#/materia/'+d.id)}
  drawEditor(false)}).catch(function(e){toast(errMsg(e),true)}).then(function(){btns.forEach(function(b){b.disabled=false})})}
function afterPublish(m){var share=siteUrl('m/'+m.slug+'.html'),now_=siteUrl('materia.html?s='+encodeURIComponent(m.slug));
 modal(m.status==='agendada'?'Matéria agendada':'Matéria publicada','<p>'+(m.status==='agendada'?'Ela entra no site sozinha em '+esc(L.fmtDateTime(m.publicar_em))+'.':'Já está no ar no site.')+'</p><div class="fld"><label>Link para compartilhar nas redes</label><input type="text" readonly value="'+esc(share)+'" id="sh1"><p class="hint">Este endereço tem a prévia bonita (foto e título) no WhatsApp e no Instagram. Fica pronto em até 10 minutos.</p></div><div class="fld"><label>Link imediato</label><input type="text" readonly value="'+esc(now_)+'" id="sh2"><p class="hint">Funciona na hora, mas a prévia da foto pode não aparecer.</p></div><div class="acts"><button class="abtn red" data-cp="sh1">Copiar link para redes</button><button class="abtn" data-cp="sh2">Copiar link imediato</button><button class="abtn" data-no>Fechar</button></div>',function(box,close){
  $('[data-no]',box).onclick=close;$$('[data-cp]',box).forEach(function(b){b.onclick=function(){var i=$('#'+b.getAttribute('data-cp'));i.select();var done=function(){toast('Link copiado')};if(navigator.clipboard)navigator.clipboard.writeText(i.value).then(done,function(){document.execCommand('copy');done()});else{document.execCommand('copy');done()}}})})}
function preview(){var m=collect();var cat=S.cats.filter(function(c){return c.id===m.categoria_id})[0];
 var v=document.createElement('div');v.className='pv';v.innerHTML='<div class="bar"><span>Prévia (não publicada)</span><button type="button">Fechar</button></div><article class="post wrap">'+L.renderArticle(Object.assign({},m,{publicar_em:m.publicar_em||now()}),cat)+'</article>';
 document.body.appendChild(v);$('button',v).onclick=function(){v.remove()}}
window.addEventListener('beforeunload',function(e){if(S.dirty){e.preventDefault();e.returnValue=''}});

/* ---------- edições do jornal ---------- */
function viewEdicoes(){
 shell('<p>Carregando...</p>');
 Promise.all([sb.from('edicoes').select('*,materias(titulo)').order('data',{ascending:false}).order('criado_em',{ascending:false}),loadMaterias()]).then(function(r){if(r[0].error)throw r[0].error;var es=r[0].data||[],ms=r[1];
  $('#view').innerHTML='<h1>Edições do jornal</h1><p>Cada edição é uma página do "Fora da Manchete" (a imagem do jornal). A mais recente aparece na página inicial do site.</p><p><button class="abtn red big" id="ne">Nova edição</button></p>'+(es.length?es.map(function(e){return '<div class="row" data-id="'+e.id+'">'+(e.imagem_url?'<img class="th" src="'+esc(e.imagem_url)+'" alt="">':'')+'<div class="t"><span class="badge '+(e.publicada?'pub':'ras')+'">'+(e.publicada?'Publicada':'Oculta')+'</span><b>'+esc((e.numero?e.numero+' · ':'')+e.titulo)+'</b><small>'+esc(L.fmtDate(e.data+'T12:00:00'))+(e.materias?' · liga à matéria "'+esc(e.materias.titulo)+'"':'')+'</small></div><div class="acts"><button class="mini" data-e="edit">Editar</button><button class="mini" data-e="tog">'+(e.publicada?'Ocultar':'Publicar')+'</button><button class="mini danger" data-e="del">Excluir</button></div></div>'}).join(''):'<div class="empty">Nenhuma edição cadastrada pelo painel. As páginas antigas continuam no site.</div>');
  $('#ne').onclick=function(){edForm(null,ms)};
  $$('.row[data-id]').forEach(function(row){var id=row.getAttribute('data-id');var e=es.filter(function(x){return x.id===id})[0];$$('[data-e]',row).forEach(function(b){b.onclick=function(){var a=b.getAttribute('data-e');
   if(a==='edit')edForm(e,ms);
   if(a==='tog')sb.from('edicoes').update({publicada:!e.publicada}).eq('id',id).then(function(r){if(r.error)return toast(errMsg(r.error),true);toast(e.publicada?'Edição ocultada':'Edição publicada');render()});
   if(a==='del')confirmBox('Excluir esta edição do jornal?',function(){sb.from('edicoes').delete().eq('id',id).then(function(r){if(r.error)return toast(errMsg(r.error),true);toast('Edição excluída');render()})},'Excluir')}})})}).catch(function(e){$('#view').innerHTML='<div class="empty">'+esc(errMsg(e))+'</div>'})}
function edForm(e,ms){e=e||{numero:'',titulo:'',data:new Date().toISOString().slice(0,10),imagem_url:'',pdf_url:'',materia_id:'',link_externo:'',publicada:true};
 var cur={img:e.imagem_url||'',pdf:e.pdf_url||''};
 modal(e.id?'Editar edição':'Nova edição','<div class="fld"><label for="e-n">Número</label><input type="text" id="e-n" value="'+esc(e.numero||'')+'" placeholder="Nº 4"></div><div class="fld"><label for="e-t">Título (manchete)</label><input type="text" id="e-t" value="'+esc(e.titulo)+'"></div><div class="fld"><label for="e-d">Data</label><input type="date" id="e-d" value="'+esc(e.data)+'"></div><div class="fld"><span class="lbl">Imagem da página do jornal</span><div id="e-im"></div></div><div class="fld"><span class="lbl">PDF (opcional)</span><div id="e-pd"></div></div><div class="fld"><label for="e-m">Matéria ligada</label><select id="e-m"><option value="">Nenhuma</option>'+ms.map(function(m){return '<option value="'+m.id+'"'+(m.id===e.materia_id?' selected':'')+'>'+esc(m.titulo)+'</option>'}).join('')+'</select></div><div class="fld"><label for="e-l">Ou link externo</label><input type="url" id="e-l" value="'+esc(e.link_externo||'')+'" placeholder="https://"></div><div class="fld"><label style="display:flex;gap:10px;align-items:center;text-transform:none;letter-spacing:0"><input type="checkbox" id="e-p" style="width:22px;height:22px"'+(e.publicada?' checked':'')+'> Publicada no site</label></div><div class="acts"><button class="abtn red" data-ok>Salvar edição</button><button class="abtn" data-no>Cancelar</button></div>',function(box,close){
  function dr(){$('#e-im',box).innerHTML=(cur.img?'<img class="thumb-up" src="'+esc(cur.img)+'" alt="">':'')+'<button type="button" class="mini" id="e-up">'+(cur.img?'Trocar imagem':'Enviar imagem')+'</button>';$('#e-pd',box).innerHTML=(cur.pdf?'<p class="hint">PDF enviado.</p>':'')+'<button type="button" class="mini" id="e-pu">'+(cur.pdf?'Trocar PDF':'Enviar PDF')+'</button>';
   $('#e-up',box).onclick=function(){pick(function(u){cur.img=u[0];dr()},{max:2000})};$('#e-pu',box).onclick=function(){pick(function(u){cur.pdf=u[0];dr()},{pdf:true})}}
  dr();$('[data-no]',box).onclick=close;
  $('[data-ok]',box).onclick=function(){var row={numero:$('#e-n',box).value.trim()||null,titulo:$('#e-t',box).value.trim(),data:$('#e-d',box).value,imagem_url:cur.img||null,pdf_url:cur.pdf||null,materia_id:$('#e-m',box).value||null,link_externo:L.safeUrl($('#e-l',box).value)||null,publicada:$('#e-p',box).checked};
   if(!row.titulo||!row.data)return toast('Preencha título e data.',true);if(!row.imagem_url)return toast('Envie a imagem da página.',true);
   var q=e.id?sb.from('edicoes').update(row).eq('id',e.id):sb.from('edicoes').insert(row);q.then(function(r){if(r.error)return toast(errMsg(r.error),true);close();toast('Edição salva');render()})}})}

/* ---------- categorias ---------- */
function viewCategorias(){
 shell('<p>Carregando...</p>');
 loadCats().then(function(){
  $('#view').innerHTML='<h1>Categorias</h1><p><button class="abtn red big" id="nc">Nova categoria</button></p>'+S.cats.map(function(c){return '<div class="row" data-id="'+c.id+'"><div class="t"><b>'+esc(c.nome)+'</b><small>Ordem '+c.ordem+' · endereço: '+esc(c.slug)+'</small></div><div class="acts"><button class="mini" data-c="ren">Renomear</button><button class="mini danger" data-c="del">Excluir</button></div></div>'}).join('')+'<p class="hint">Excluir uma categoria não apaga as matérias: elas ficam "sem categoria".</p>';
  $('#nc').onclick=function(){ask('Nova categoria',[{label:'Nome'}],function(v){if(!v[0])return;sb.from('categorias').insert({nome:v[0],slug:L.slug(v[0]),ordem:S.cats.length+1}).then(function(r){if(r.error)return toast(errMsg(r.error),true);toast('Categoria criada');render()})},'Criar')};
  $$('.row[data-id]').forEach(function(row){var id=row.getAttribute('data-id');var c=S.cats.filter(function(x){return x.id===id})[0];
   $('[data-c=ren]',row).onclick=function(){ask('Renomear categoria',[{label:'Nome',value:c.nome}],function(v){if(!v[0])return;sb.from('categorias').update({nome:v[0],slug:L.slug(v[0])}).eq('id',id).then(function(r){if(r.error)return toast(errMsg(r.error),true);toast('Categoria renomeada');render()})},'Salvar')};
   $('[data-c=del]',row).onclick=function(){confirmBox('Excluir a categoria "'+c.nome+'"?',function(){sb.from('categorias').delete().eq('id',id).then(function(r){if(r.error)return toast(errMsg(r.error),true);toast('Categoria excluída');render()})},'Excluir')}})}).catch(function(e){$('#view').innerHTML='<div class="empty">'+esc(errMsg(e))+'</div>'})}

/* ---------- imagens ---------- */
function viewMidias(){
 shell('<p>Carregando...</p>');
 sb.from('midias').select('*').order('criado_em',{ascending:false}).limit(200).then(function(r){if(r.error)throw r.error;var ms=r.data||[];
  $('#view').innerHTML='<h1>Imagens</h1><p><button class="abtn red big" id="mu">Enviar imagens</button></p>'+(ms.length?'<div class="grid-m">'+ms.map(function(m){return '<div class="gm" data-id="'+m.id+'">'+(/\.pdf$/i.test(m.caminho)?'<div style="aspect-ratio:1;display:grid;place-items:center;font-family:var(--f-display)">PDF</div>':'<img src="'+esc(m.url)+'" alt="" loading="lazy">')+'<div><button class="mini" data-m="cp">Copiar link</button><button class="mini danger" data-m="del">Excluir</button></div></div>'}).join('')+'</div>':'<div class="empty">Nenhuma imagem enviada pelo painel ainda.</div>')+'<p class="hint">As imagens enviadas dentro das matérias e das edições aparecem aqui. Excluir uma imagem que está em uso a faz sumir da matéria.</p>';
  $('#mu').onclick=function(){pick(function(){render()},{multiple:true})};
  $$('.gm').forEach(function(g){var id=g.getAttribute('data-id');var m=ms.filter(function(x){return x.id===id})[0];
   $('[data-m=cp]',g).onclick=function(){var done=function(){toast('Link copiado')};if(navigator.clipboard)navigator.clipboard.writeText(m.url).then(done,done);else done()};
   $('[data-m=del]',g).onclick=function(){confirmBox('Excluir esta imagem?',function(){sb.storage.from('imagens').remove([m.caminho]).then(function(){return sb.from('midias').delete().eq('id',id)}).then(function(){toast('Imagem excluída');render()}).catch(function(e){toast(errMsg(e),true)})},'Excluir')}})}).catch(function(e){$('#view').innerHTML='<div class="empty">'+esc(errMsg(e))+'</div>'})}
function viewMais(){shell('<h1>Mais</h1><div class="tools" style="grid-template-columns:1fr"><a class="abtn big" href="#/categorias">Categorias</a><a class="abtn big" href="#/midias">Imagens</a><a class="abtn big" href="index.html" target="_blank" rel="noopener">Ver o site</a><button class="abtn big" id="out3">Sair</button></div><p class="hint">Conectado como '+esc(S.user.email||'')+'</p>');$('#out3').onclick=logout}

/* ---------- roteador ---------- */
function render(){
 var r=route();
 if(r.name==='materia')return viewEditor(r.arg||'nova');
 if(r.name==='materias')return viewMaterias();
 if(r.name==='edicoes')return viewEdicoes();
 if(r.name==='categorias')return viewCategorias();
 if(r.name==='midias')return viewMidias();
 if(r.name==='mais')return viewMais();
 return viewPainel()}
window.addEventListener('hashchange',function(){if(S.skip){S.skip=false;return}if(S.user&&S.admin){if(S.dirty&&!window.confirm('Há alterações não salvas. Sair mesmo assim?')){S.skip=true;history.back();return}S.dirty=false;window.scrollTo(0,0);render()}});
function start(){
 sb.auth.getSession().then(function(r){var s=r.data&&r.data.session;if(!s){S.user=null;return loginView()}
  S.user=s.user;
  sb.from('admins').select('user_id').eq('user_id',s.user.id).then(function(a){if(a.error||!(a.data||[]).length){S.admin=false;return notAdminView(a.error)}
   S.admin=true;loadCats().then(render).catch(function(e){app.innerHTML='<div class="login"><h1>Erro</h1><p>'+esc(errMsg(e))+'</p></div>'})})}).catch(function(e){loginView(errMsg(e))})}
start();
})();
