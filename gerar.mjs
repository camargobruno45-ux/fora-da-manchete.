// Gera uma página estática para cada matéria publicada (m/<endereço>.html) com título, descrição e foto para
// a prévia do WhatsApp/Instagram/Google, e o sitemap.xml. Roda sozinho no GitHub Actions (veja .github/workflows).
// Só lê conteúdo PÚBLICO (publicado) do Supabase usando a chave anon. Rascunhos nunca saem do banco.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const here=path.dirname(new URL(import.meta.url).pathname);
const root=fs.existsSync(path.join(here,'lib.js'))?here:path.resolve(here,'..');
const L=require(path.join(root,'lib.js'));
const cfgSrc=fs.readFileSync(path.join(root,'config.js'),'utf8');
const C=new Function('window',cfgSrc+';return window.CMS_CONFIG')({});
if(!C.SUPABASE_URL||!C.SUPABASE_ANON_KEY){console.log('Supabase não configurado em config.js; nada a gerar.');process.exit(0)}
const site=(C.SITE_URL||'').replace(/\/$/,'');
const e=L.esc;
async function api(p){const r=await fetch(C.SUPABASE_URL+'/rest/v1/'+p,{headers:(/^eyJ/.test(C.SUPABASE_ANON_KEY)?{apikey:C.SUPABASE_ANON_KEY,Authorization:'Bearer '+C.SUPABASE_ANON_KEY}:{apikey:C.SUPABASE_ANON_KEY})});if(!r.ok)throw new Error('Supabase respondeu '+r.status+' em '+p);return r.json()}
const mats=await api('materias?select=*,categorias(nome,slug)&order=publicar_em.desc.nullslast&limit=1000');
const dir=path.join(root,'m');fs.mkdirSync(dir,{recursive:true});
const keep=new Set();
for(const m of mats){
 const file=m.slug.replace(/[^a-z0-9-]/g,'')+'.html';keep.add(file);
 const title=m.seo_titulo||m.titulo,desc=m.seo_descricao||m.subtitulo||L.stripTags(m.corpo).slice(0,155);
 const url=`${site}/m/${file}`,img=m.capa_url||`${site}/assets/materias/brasilcenter-og.png`;
 const ld={'@context':'https://schema.org','@type':'NewsArticle',headline:m.titulo,description:desc,datePublished:m.publicar_em||m.criado_em,dateModified:m.atualizado_em,image:[img],inLanguage:'pt-BR',articleSection:m.categorias?.nome||'Matérias',author:{'@type':'Organization',name:m.autor||'Fora do Expediente'},publisher:{'@type':'Organization',name:'Fora do Expediente'},mainEntityOfPage:url};
 const html=`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<base href="../">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(title)} | Fora do Expediente</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${e(url)}">
<meta property="og:type" content="article"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Fora do Expediente">
<meta property="og:url" content="${e(url)}"><meta property="og:title" content="${e(m.titulo)}"><meta property="og:description" content="${e(desc)}"><meta property="og:image" content="${e(img)}">
<meta property="article:published_time" content="${e(m.publicar_em||m.criado_em)}"><meta property="article:section" content="${e(m.categorias?.nome||'Matérias')}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(desc)}"><meta name="twitter:image" content="${e(img)}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;700&family=Oswald:wght@500;600&display=swap">
<link rel="stylesheet" href="style.css">
</head>
<body data-page="materias.html">
<div id="top"></div>
<main id="main"><article class="post wrap" id="art">${L.renderArticle(m,m.categorias)}</article></main>
<div id="foot"></div>
<script src="config.js"></script>
<script src="lib.js"></script>
<script src="data.js"></script>
<script src="cms.js"></script>
<script src="app.js"></script>
<script src="leitor.js"></script>
<script data-goatcounter="https://foradamanchete.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body>
</html>
`;
 fs.writeFileSync(path.join(dir,file),html);
}
for(const f of fs.readdirSync(dir)){if(f.endsWith('.html')&&!keep.has(f))fs.unlinkSync(path.join(dir,f))}
// sitemap
const pages=['index.html','jornal.html','materias.html','carrosseis.html','denuncie.html'];
const urls=pages.map(p=>`${site}/${p}`).concat(['materia-brasilcenter-escalas.html','materia-barragem-santa-tereza.html','materia-terceirizados-educacao.html','materia-pregao-211-zeladoria.html'].map(p=>`${site}/${p}`)).concat([...keep].map(f=>`${site}/m/${f}`));
fs.writeFileSync(path.join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${e(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(root,'robots.txt'),`User-agent: *\nDisallow: /admin.html\nDisallow: /studio.html\nSitemap: ${site}/sitemap.xml\n`);
console.log(`Geradas ${keep.size} página(s) de matéria.`);
