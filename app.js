(function(){
function boot(){
var S=window.SITE||{};
var LIVE=!!S.endpoint;
var WA="https://wa.me/"+S.whatsapp+"?text="+encodeURIComponent("Olá, quero enviar uma informação ao Fora do Expediente.");
var PAGES=[["index.html","Início"],["jornal.html","Jornal"],["materias.html","Matérias"],["carrosseis.html","Carrosséis"]].concat(LIVE?[["fiscaliza.html","Fiscaliza"]]:[]).concat([["denuncie.html","Denuncie"]]);
var cur=(location.pathname.split('/').pop()||'index.html');
if(!/\.html$/.test(cur))cur='index.html';
var cp=document.body.getAttribute('data-page')||cur;
var h=document.getElementById('top');
if(h){h.className='top';h.innerHTML='<div class="wrap"><a class="brand" href="index.html"><img src="assets/studio_logo_sol.png" alt="" width="46" height="46"><span><b>Fora do Expediente</b><small>Ribeirão Preto</small></span></a><nav aria-label="Principal">'+PAGES.map(function(p){var c=p[0]==cp?' aria-current="page"':'';var k=p[0]=='denuncie.html'?' class="cta"':'';return '<a href="'+p[0]+'"'+c+k+'>'+p[1]+'</a>'}).join('')+'</nav></div>'}
var f=document.getElementById('foot');
if(f){f.innerHTML='<footer><div class="wrap"><div><h5>Fora do Expediente</h5><p>Informação, fiscalização e cidadania.</p><small>Conteúdo jornalístico e de opinião. Todo fato publicado cita a fonte, e quem é citado tem espaço para responder.</small></div><div><h5>Canais</h5><p><a href="'+S.youtube+'" target="_blank" rel="noopener">YouTube</a><br><a href="'+S.instagram+'" target="_blank" rel="noopener">Instagram</a></p></div>'+(LIVE?'<div><h5>Participe</h5><p><a href="denuncie.html">Enviar uma denúncia</a><br><a href="fiscaliza.html#cadastro">Ser fiscalizador</a><br><a href="fiscaliza.html#regimento">Regimento</a></p></div>':'<div><h5>Denuncie</h5><p><a href="denuncie.html">Mande pelo WhatsApp</a><br>'+S.whatsappTexto+'<br><small>A identidade de quem fala é preservada.</small></p></div>')+'</div></footer>'}
function fmt(d){try{if(/T/.test(d))return window.CMSLIB.fmtDate(d);var p=d.split('-');return new Date(p[0],p[1]-1,p[2]).toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})}catch(e){return d}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
// jornal
var J=document.getElementById('edicoes');
if(J){var lim=parseInt(J.getAttribute('data-limit')||'99',10);J.innerHTML=(S.edicoes||[]).slice(0,lim).map(function(e){
 var secs=Object.keys(e.secoes).map(function(k){return '<div class="sec"><h4>'+esc(k)+'</h4>'+e.secoes[k].map(function(a){return '<article><b>'+(a.l?'<a href="'+a.l+'">'+esc(a.t)+'</a>':esc(a.t))+'</b><p>'+esc(a.d||'')+(a.f?' <small>Fonte: '+esc(a.f)+'</small>':'')+'</p></article>'}).join('')+'</div>'}).join('');
 return '<div class="ed"><div class="ed-head"><h3>'+esc(e.titulo)+'</h3><time datetime="'+e.data+'">'+fmt(e.data)+'</time></div>'+(e.video?'<p><a class="btn red" href="'+esc(e.video)+'" target="_blank" rel="noopener">Assistir ao programa</a></p>':'')+'<div class="secs">'+secs+'</div></div>'}).join('')}
// destaque (última manchete)
var DST=document.getElementById('destaque');
if(DST&&(S.hero||(S.paginas||[]).length)){var u=S.hero||S.paginas[0];DST.innerHTML='<div class="dst-txt"><span class="label">Última manchete · '+esc(u.n)+' · '+fmt(u.data)+'</span><h1>'+esc(u.t)+'</h1><p class="lead">'+esc(u.d||'')+'</p><div class="btns"><a class="btn red" href="'+u.l+'">Ler a matéria</a><a class="btn ghost" href="jornal.html">Ver o jornal</a></div></div><a class="dst-img" href="'+u.l+'"><img src="'+u.img+'" alt="Página do jornal: '+esc(u.t)+'" width="1080" height="1350"></a>'}
// páginas do jornal
var P=document.getElementById('paginas');
if(P){var lp=parseInt(P.getAttribute('data-limit')||'99',10);P.innerHTML=(S.paginas||[]).slice(0,lp).map(function(p){return '<a class="thumb" href="'+(p.l||p.img)+'"><img src="'+p.img+'" alt="Página do jornal: '+esc(p.t)+'" loading="lazy"><span>'+esc(p.t)+'</span><small>'+esc(p.n)+' · '+fmt(p.data)+'</small></a>'}).join('')}
// botões de WhatsApp
Array.prototype.forEach.call(document.querySelectorAll('a.wa'),function(x){x.href=WA;x.target='_blank';x.rel='noopener'});
// canais em implantação
if(!LIVE&&/fiscaliza\.html$/.test(location.pathname)){var mm=document.getElementById('main');if(mm)mm.innerHTML='<section class="s"><div class="wrap"><div class="shead"><span class="label">Em breve</span><h2>Canal em implantação</h2><p>Enquanto o formulário não está no ar, envie sua informação pelo <a href="'+WA+'" target="_blank" rel="noopener">WhatsApp</a>. A identidade de quem fala é preservada.</p></div><a class="btn" href="index.html">Voltar ao início</a></div></section>'}
// matérias
var M=document.getElementById('materias');
var qc=(location.search.match(/[?&]c=([^&]+)/)||[])[1];qc=qc?decodeURIComponent(qc):'';
var CH=document.getElementById('cats');
if(CH){var seen={},cl=[];(S.materias||[]).forEach(function(m){if(m.cs&&!seen[m.cs]){seen[m.cs]=1;cl.push([m.cs,m.c])}});
 CH.innerHTML=cl.length>1?'<a class="chip'+(qc?'':' on')+'" href="materias.html">Todas</a>'+cl.map(function(c){return '<a class="chip'+(qc==c[0]?' on':'')+'" href="materias.html?c='+encodeURIComponent(c[0])+'">'+esc(c[1])+'</a>'}).join(''):'';
 var T=document.getElementById('mtitle');if(T&&qc){var f1=cl.filter(function(c){return c[0]==qc})[0];if(f1)T.textContent=f1[1]}}
if(M){var lm=parseInt(M.getAttribute('data-limit')||'99',10);var ML=(S.materias||[]);if(qc&&M.getAttribute('data-limit')==null)ML=ML.filter(function(m){return m.cs==qc});M.innerHTML=(ML.length?ML:[]).slice(0,lm).map(function(m){return '<a class="mat" href="'+m.href+'"><img src="'+m.img+'" alt="" loading="lazy"><div><span class="label">'+esc(m.c)+'</span><b>'+esc(m.t)+'</b><time datetime="'+m.data+'">'+fmt(m.data)+'</time></div></a>'}).join('')||'<p>Nenhuma matéria nesta categoria ainda.</p>'}
// carrosséis
var C=document.getElementById('carrosseis');
if(C){var lc=parseInt(C.getAttribute('data-limit')||'99',10);C.innerHTML=(S.carrosseis||[]).slice(0,lc).map(function(c){return '<a class="thumb" href="'+S.instagram+'" target="_blank" rel="noopener"><img src="'+c.img+'" alt="Capa: '+esc(c.t)+'" loading="lazy"><span>'+esc(c.t)+'</span><small>'+esc(c.m)+'</small></a>'}).join('')}
// forms
function protocolo(){var a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';for(var i=0;i<8;i++)s+=a[Math.floor(Math.random()*a.length)];return s.slice(0,4)+'-'+s.slice(4)}
function strip(file){return new Promise(function(res){if(!/^image\/(jpeg|png|webp)$/.test(file.type)){res(file);return}
 var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var c=document.createElement('canvas');var m=2400,r=Math.min(1,m/Math.max(img.width,img.height));c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(function(b){URL.revokeObjectURL(u);res(b?new File([b],file.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):file)},'image/jpeg',.9)};img.onerror=function(){res(file)};img.src=u})}
function wire(id,kind){var form=document.getElementById(id);if(!form)return;
 var okbox=document.getElementById(id+'-ok');var msg=document.getElementById(id+'-err');
 var files=form.querySelector('input[type=file]');var list=form.querySelector('.files');
 if(files&&list)files.addEventListener('change',function(){list.innerHTML=Array.prototype.map.call(files.files,function(f){return '<li>'+esc(f.name)+' ('+Math.round(f.size/1024)+' KB)</li>'}).join('')});
 var ident=form.querySelectorAll('input[name=modo]');var idb=form.querySelector('.ident');
 function tog(){if(!idb)return;var v=form.querySelector('input[name=modo]:checked');idb.hidden=!(v&&v.value=='identificado')}
 Array.prototype.forEach.call(ident,function(r){r.addEventListener('change',tog)});tog();
 form.addEventListener('submit',function(ev){ev.preventDefault();msg.textContent='';
  if(!form.checkValidity()){form.reportValidity();return}
  var btn=form.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='Enviando...';
  var prot=protocolo();var done=function(demo){form.hidden=true;okbox.hidden=false;okbox.querySelector('code').textContent=kind=='denuncia'?prot:'';okbox.querySelector('.demo').hidden=!demo;window.scrollTo({top:okbox.offsetTop-90,behavior:'smooth'})};
  if(!S.endpoint){done(true);return}
  var fd=new FormData(form);fd.delete('arquivos');fd.append('protocolo',prot);fd.append('tipo',kind);
  var fl=files?Array.prototype.slice.call(files.files):[];
  Promise.all(fl.map(strip)).then(function(out){out.forEach(function(f,i){fd.append('arquivos',f,f.name||('arquivo'+i))});return fetch(S.endpoint,{method:'POST',body:fd})}).then(function(r){if(!r.ok)throw 0;done(false)}).catch(function(){btn.disabled=false;btn.textContent='Enviar';msg.textContent='Não foi possível enviar agora. Tente de novo em instantes.'})})}
wire('f-denuncia','denuncia');wire('f-fiscal','cadastro');
}
(window.CMS_READY||Promise.resolve()).then(boot,boot);
})();
