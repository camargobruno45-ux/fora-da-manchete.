/* Funções compartilhadas: painel, site público e gerador de páginas. */
(function(root){
var L={};
L.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
L.slug=function(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'materia'};
L.fmtDate=function(iso){try{var d=new Date(iso);return d.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'})}catch(e){return ''}};
L.fmtDateTime=function(iso){try{var d=new Date(iso);return d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})}catch(e){return ''}};
/* Lista de tags e atributos permitidos no corpo da matéria. */
var OK={P:1,H2:1,H3:1,STRONG:1,B:1,EM:1,I:1,BLOCKQUOTE:1,A:1,UL:1,OL:1,LI:1,BR:1,FIGURE:1,IMG:1,FIGCAPTION:1};
function safeUrl(u,img){u=String(u||'').trim();if(/^https:\/\//i.test(u)||(!img&&/^(mailto:|http:\/\/)/i.test(u))||/^(assets|capas|m)\//.test(u))return u;return ''}
L.safeUrl=safeUrl;
L.sanitize=function(html){
 if(typeof DOMParser==='undefined'){return String(html||'').replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi,'').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'').replace(/javascript:/gi,'')}
 var doc=new DOMParser().parseFromString('<body>'+String(html||'')+'</body>','text/html');
 function walk(n){Array.prototype.slice.call(n.childNodes).forEach(function(c){
  if(c.nodeType===3)return;
  if(c.nodeType!==1){c.remove();return}
  if(!OK[c.tagName]){ // desembrulha tags não permitidas, mantendo o texto
   if(/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|FORM|INPUT|BUTTON|SVG)$/.test(c.tagName)){c.remove();return}
   walk(c);while(c.firstChild)c.parentNode.insertBefore(c.firstChild,c);c.remove();return}
  var keep={};
  if(c.tagName==='A'){var h=safeUrl(c.getAttribute('href'));keep.href=h;if(h){keep.target='_blank';keep.rel='noopener noreferrer'}}
  if(c.tagName==='IMG'){keep.src=safeUrl(c.getAttribute('src'),true);keep.alt=c.getAttribute('alt')||'';keep.loading='lazy'}
  Array.prototype.slice.call(c.attributes).forEach(function(a){c.removeAttribute(a.name)});
  Object.keys(keep).forEach(function(k){if(keep[k]!==''||k==='alt')c.setAttribute(k,keep[k])});
  if(c.tagName==='IMG'&&!c.getAttribute('src')){c.remove();return}
  walk(c)})}
 walk(doc.body);return doc.body.innerHTML};
L.stripTags=function(h){return String(h||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()};
L.readMin=function(h){return Math.max(1,Math.round(L.stripTags(h).split(' ').length/200))};
/* Matéria -> HTML da página (usado no site, na pré-visualização e no gerador) */
L.renderArticle=function(m,cat){
 var e=L.esc,d=m.publicar_em||m.criado_em||new Date().toISOString();
 var h='<header class="post-head"><a class="label" href="'+(cat?'materias.html?c='+e(cat.slug):'materias.html')+'">'+e(cat?cat.nome:'Matérias')+'</a><h1>'+e(m.titulo)+'</h1>'+(m.subtitulo?'<p class="deck">'+e(m.subtitulo)+'</p>':'')+'<p class="byline">Por <b>'+e(m.autor||'Fora do Expediente')+'</b> · <time datetime="'+e(d)+'">'+L.fmtDate(d)+'</time> · '+L.readMin(m.corpo)+' min de leitura</p></header>';
 if(safeUrl(m.capa_url,true))h+='<figure class="post-fig"><img src="'+e(safeUrl(m.capa_url,true))+'" alt="'+e(m.capa_legenda||m.titulo)+'">'+((m.capa_legenda||m.capa_credito)?'<figcaption>'+e(m.capa_legenda||'')+(m.capa_credito?' Foto: '+e(m.capa_credito)+'.':'')+'</figcaption>':'')+'</figure>';
 h+='<div class="post-body">'+L.sanitize(m.corpo)+'</div>';
 var im=(m.imagens||[]).filter(function(i){return safeUrl(i.url,true)});
 if(im.length)h+='<div class="post-gal">'+im.map(function(i){return '<figure class="post-fig"><img src="'+e(safeUrl(i.url,true))+'" alt="'+e(i.legenda||'')+'" loading="lazy">'+((i.legenda||i.credito)?'<figcaption>'+e(i.legenda||'')+(i.credito?' Foto: '+e(i.credito)+'.':'')+'</figcaption>':'')+'</figure>'}).join('')+'</div>';
 var lk=(m.links||[]).filter(function(l){return safeUrl(l.url)});
 var fs=(m.fontes||[]).filter(function(f){return f.nome||f.url});
 if(lk.length)h+='<div class="post-body"><h2>Links</h2><ul class="refs">'+lk.map(function(l){return '<li><a href="'+e(safeUrl(l.url))+'" target="_blank" rel="noopener noreferrer">'+e(l.nome||l.url)+'</a></li>'}).join('')+'</ul></div>';
 if(fs.length)h+='<div class="post-body"><h2>Fontes e referências</h2><ul class="refs">'+fs.map(function(f){var u=safeUrl(f.url);return '<li>'+(u?'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(f.nome||f.url)+'</a>':e(f.nome))+'</li>'}).join('')+'</ul></div>';
 return h};
if(typeof module!=='undefined'&&module.exports)module.exports=L;else root.CMSLIB=L;
})(typeof window!=='undefined'?window:globalThis);
