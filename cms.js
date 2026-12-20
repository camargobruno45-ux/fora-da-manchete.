/* Leitura pública do conteúdo do painel (Supabase) e união com o conteúdo que já existia em data.js.
   Se o Supabase não estiver configurado (config.js vazio) ou estiver fora do ar, o site continua igual, só com o conteúdo antigo. */
(function(){
var C=window.CMS_CONFIG||{},S=window.SITE||(window.SITE={}),L=window.CMSLIB;
var ok=!!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY);
function api(p){return fetch(C.SUPABASE_URL+'/rest/v1/'+p,{headers:(/^eyJ/.test(C.SUPABASE_ANON_KEY)?{apikey:C.SUPABASE_ANON_KEY,Authorization:'Bearer '+C.SUPABASE_ANON_KEY}:{apikey:C.SUPABASE_ANON_KEY})}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})}
window.CMS={ok:ok,api:api};
var base=Date.parse('2026-12-19T21:00:00-03:00');
function prep(){
 (S.materias||[]).forEach(function(m,i){m.ts=m.ts||base-i*60000;m.cs=m.cs||L.slug(m.c||'');m.d=m.d||'';m.estatica=true});
 (S.paginas||[]).forEach(function(p,i){p.ts=p.ts||base-i*60000});
}
function merge(mats,eds,cats){
 var dyn=mats.map(function(m){var c=m.categorias||{};var ts=Date.parse(m.publicar_em||m.criado_em);
  return {id:m.id,t:m.titulo,c:c.nome||'Matérias',cs:c.slug||'',data:m.publicar_em||m.criado_em,ts:ts,img:m.capa_url||'assets/logo.png',href:'materia.html?s='+m.slug,d:m.subtitulo||'',destaque:m.destaque,slug:m.slug}});
 var dp=eds.map(function(e){var mt=e.materias||null;
  return {t:e.titulo,n:e.numero||'',c:'',data:e.data,ts:Date.parse(e.criado_em),img:e.imagem_url||'assets/logo.png',l:mt?'materia.html?s='+mt.slug:(e.link_externo||e.pdf_url||e.imagem_url),d:mt?(mt.subtitulo||''):'',mid:e.materia_id}});
 S.categorias=cats;
 // hero: matéria mais nova marcada como destaque (ou a mais nova); usa a página do jornal ligada a ela, se existir
 if(dyn.length){
  var h=dyn.filter(function(x){return x.destaque})[0]||dyn[0];
  var ed=eds.filter(function(e){return e.materia_id===h.id&&e.imagem_url})[0];
  S.hero={t:h.t,n:ed?(ed.numero||''):h.c,c:h.c,data:h.data,img:ed?ed.imagem_url:h.img,l:h.href,d:h.d,cover:!ed}}
 S.materias=dyn.concat(S.materias||[]).sort(function(a,b){return b.ts-a.ts});
 S.paginas=dp.concat(S.paginas||[]);
 // edição em texto "Últimas notícias", agrupada por categoria
 if(dyn.length){var secoes={};dyn.slice(0,12).forEach(function(m){(secoes[m.c]=secoes[m.c]||[]).push({t:m.t,d:m.d,l:m.href})});
  S.edicoes=[{titulo:'Últimas notícias',data:dyn[0].data,video:'',secoes:secoes}].concat(S.edicoes||[])}
}
function load(){
 return Promise.all([
  api('materias?select=id,slug,titulo,subtitulo,capa_url,destaque,publicar_em,criado_em,categorias(nome,slug)&order=publicar_em.desc.nullslast,criado_em.desc&limit=200'),
  api('edicoes?select=*,materias(slug,subtitulo)&order=data.desc,criado_em.desc&limit=100'),
  api('categorias?select=nome,slug,ordem&order=ordem.asc')
 ]).then(function(r){merge(r[0],r[1],r[2])})
}
prep();
S.categorias=S.categorias||[];
window.CMS_READY=ok?Promise.race([load().catch(function(e){console.warn('Painel indisponível, mostrando conteúdo local',e)}),new Promise(function(res){setTimeout(res,4000)})]):Promise.resolve();
})();
