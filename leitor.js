/* Leitor de matéria: usado por materia.html e pelas páginas geradas em m/ */
(function(){
var L=window.CMSLIB,C=window.CMS_CONFIG||{},art=document.getElementById('art');
if(!art)return;
var slug=(location.search.match(/[?&]s=([^&]+)/)||[])[1];
if(!slug){var mm=location.pathname.match(/\/m\/([^\/]+)\.html$/);slug=mm&&mm[1]}
slug=slug?decodeURIComponent(slug):'';
function meta(sel,attr,val){var e=document.querySelector(sel);if(!e){e=document.createElement('meta');var k=sel.match(/\[(\w+(?::\w+)?)="([^"]+)"\]/);e.setAttribute(k[1],k[2]);document.head.appendChild(e)}e.setAttribute(attr,val)}
function setSeo(m,cat){
 var t=m.seo_titulo||m.titulo,d=m.seo_descricao||m.subtitulo||L.stripTags(m.corpo).slice(0,155);
 document.title=t+' | Fora do Expediente';
 meta('meta[name="description"]','content',d);meta('meta[property="og:title"]','content',m.titulo);meta('meta[property="og:description"]','content',d);meta('meta[property="og:type"]','content','article');
 if(m.capa_url){meta('meta[property="og:image"]','content',m.capa_url);meta('meta[name="twitter:image"]','content',m.capa_url);meta('meta[name="twitter:card"]','content','summary_large_image')}}
function show(m,cat){
 setSeo(m,cat);
 var url=(C.SITE_URL||'').replace(/\/$/,'')+'/m/'+encodeURIComponent(m.slug)+'.html';
 var wa='https://wa.me/?text='+encodeURIComponent(m.titulo+' '+url);
 art.innerHTML=L.renderArticle(m,cat)+'<div class="share"><a class="btn red" target="_blank" rel="noopener" href="'+wa+'">Compartilhar no WhatsApp</a><button class="btn ghost" type="button" id="cp">Copiar link</button></div><p class="back"><a class="btn ghost" href="materias.html">Todas as matérias</a></p>';
 var b=document.getElementById('cp');if(b)b.onclick=function(){var done=function(){b.textContent='Link copiado'};if(navigator.clipboard)navigator.clipboard.writeText(url).then(done,done);else done()}}
function notFound(){art.innerHTML='<header class="post-head"><h1>Matéria não encontrada</h1><p class="deck">Ela pode ter sido despublicada ou o endereço está incorreto.</p></header><p class="back"><a class="btn" href="materias.html">Ver as matérias</a></p>'}
if(!slug){notFound();return}
if(!window.CMS||!window.CMS.ok){notFound();return}
window.CMS.api('materias?select=*,categorias(nome,slug)&slug=eq.'+encodeURIComponent(slug)+'&limit=1').then(function(r){if(!r.length)return notFound();show(r[0],r[0].categorias)}).catch(notFound);
})();
