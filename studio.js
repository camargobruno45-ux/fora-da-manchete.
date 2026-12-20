(function(){
"use strict";
var A="Anton, Impact, sans-serif",O="Oswald, 'Arial Narrow', sans-serif",L="Lora, Georgia, serif",I="Inter, Arial, sans-serif";
var RED="#D60408",GOLD="#FACD1E";
var THEMES={
 papel:{bg:"#F3EEE3",fg:"#0B0B0B",hl:RED,mut:"#5b554c",dark:false},
 preto:{bg:"#0B0B0B",fg:"#F3EEE3",hl:GOLD,mut:"#a69f92",dark:true},
 vermelho:{bg:"#C20A0E",fg:"#FFFFFF",hl:GOLD,mut:"#f6cfc9",dark:true}
};
var LOGOS={sol:"assets/studio_logo_sol.png",circulo:"assets/studio_logo_circulo.png",horizontal:"assets/studio_logo_horizontal.png"};
var LOGOIMG={};
var POS=["tl","tc","tr","ml","mc","mr","bl","bc","br"];

/* ---------- texto ---------- */
function tokens(s,upper){
 if(upper)s=s.toUpperCase();
 var out=[],hl=false;
 s.split("\n").forEach(function(line,li){
  if(li>0)out.push({br:1});
  var prevEnd=true;
  line.split("*").forEach(function(p,i){
   if(i>0)hl=!hl;
   var startsSp=/^ /.test(p),first=true;
   p.split(/ +/).forEach(function(w){
    if(!w)return;
    out.push({w:w,hl:hl,glue:first&&!startsSp&&!prevEnd&&i>0});first=false;
   });
   if(p.length)prevEnd=/ $/.test(p);
  });
 });
 return out;
}
function layout(ctx,toks,maxW,font){
 ctx.font=font;var sp=ctx.measureText(" ").width;
 var lines=[{ws:[],w:0}],cur=lines[0];
 toks.forEach(function(t){
  if(t.br){cur={ws:[],w:0};lines.push(cur);return}
  var w=ctx.measureText(t.w).width;
  if(cur.ws.length&&!t.glue&&cur.w+sp+w>maxW){cur={ws:[],w:0};lines.push(cur)}
  cur.w+=(cur.ws.length&&!t.glue?sp:0)+w;cur.ws.push({w:t.w,hl:t.hl,width:w,glue:t.glue});
 });
 return {lines:lines,sp:sp};
}
/* desenha texto; o.max => ajusta o tamanho. retorna {h,size} */
function text(ctx,s,o){
 s=String(s==null?"":s);if(!s.trim())return {h:0,size:0};
 var toks=tokens(s,o.upper),fam=o.fam,wt=o.wt||"",st=o.style||"";
 var size=o.size||o.max,lay,lh=o.lh||1.1;
 var mk=function(z){return (st?st+" ":"")+(wt?wt+" ":"")+z+"px "+fam};
 if(o.max){
  for(size=o.max;size>=o.min;size-=2){
   lay=layout(ctx,toks,o.maxW,mk(size));
   var mw=0;lay.lines.forEach(function(l){if(l.w>mw)mw=l.w});
   if(lay.lines.length*size*lh<=o.maxH&&mw<=o.maxW)break;
  }
  if(size<o.min)size=o.min;
 }
 lay=layout(ctx,toks,o.maxW,mk(size));
 var font=mk(size);ctx.font=font;ctx.textBaseline="top";
 var h=lay.lines.length*size*lh;
 var y0=o.y;if(o.valign==="bottom")y0=o.y-h;
 if(!o.measure){
  lay.lines.forEach(function(ln,i){
   var x=o.x;if(o.align==="center")x=o.x+(o.maxW-ln.w)/2;else if(o.align==="right")x=o.x+o.maxW-ln.w;
   var y=y0+i*size*lh+(size*(lh-1))/2;
   ln.ws.forEach(function(w){
    ctx.fillStyle=w.hl?o.hl:o.fg;ctx.fillText(w.w,x,y);var nx=ln.ws[ln.ws.indexOf(w)+1];x+=w.width+(nx&&nx.glue?0:lay.sp);
   });
  });
 }
 return {h:h,size:size,y:y0};
}
function label(ctx,s,x,y,o){ /* texto simples de uma linha */
 ctx.font=(o.style?o.style+" ":"")+(o.wt?o.wt+" ":"")+o.size+"px "+o.fam;
 ctx.textBaseline="top";ctx.fillStyle=o.fg;
 try{ctx.letterSpacing=(o.ls||0)+"px"}catch(e){}
 var t=o.upper?s.toUpperCase():s;var w=ctx.measureText(t).width;
 var xx=x;if(o.align==="right")xx=x-w;else if(o.align==="center")xx=x-w/2;
 ctx.fillText(t,xx,y);
 try{ctx.letterSpacing="0px"}catch(e){}
 return w;
}

/* ---------- formas ---------- */
function star(ctx,cx,cy,r,col){
 ctx.fillStyle=col;ctx.beginPath();
 for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.4:r;ctx.lineTo(cx+rr*Math.cos(a),cy+rr*Math.sin(a))}
 ctx.closePath();ctx.fill();
}
function sunburst(ctx,x,y,w,h,c1,c2){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 ctx.fillStyle=c1;ctx.fillRect(x,y,w,h);
 var cx=x+w/2,cy=y+h*1.02,n=28,R=Math.hypot(w,h)*1.1;
 ctx.fillStyle=c2;
 for(var i=0;i<n;i++){
  var a0=Math.PI+(i/n)*Math.PI,a1=a0+Math.PI/n*0.5;
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+R*Math.cos(a0),cy+R*Math.sin(a0));ctx.lineTo(cx+R*Math.cos(a1),cy+R*Math.sin(a1));ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
function cover(ctx,img,x,y,w,h,foco){
 var r=Math.max(w/img.width,h/img.height),sw=w/r,sh=h/r;
 var sx=(img.width-sw)/2,sy=(img.height-sh)/2;
 if(foco==="topo")sy=0;else if(foco==="base")sy=img.height-sh;
 ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
}
function photo(P,key,x,y,w,h){
 var ctx=P.ctx,img=P.imgs[key];
 if(img)cover(ctx,img,x,y,w,h,P.d.foco||"centro");
 else sunburst(ctx,x,y,w,h,"#C20A0E","#D8332F");
 if(P.d.ilus){
  var t="IMAGEM ILUSTRATIVA";ctx.font="600 22px "+O;try{ctx.letterSpacing="2px"}catch(e){}
  var tw=ctx.measureText(t).width+28;ctx.fillStyle="#0B0B0B";ctx.fillRect(x+16,y+h-52,tw,36);
  ctx.fillStyle="#fff";ctx.textBaseline="top";ctx.fillText(t,x+30,y+h-46);try{ctx.letterSpacing="0px"}catch(e){}
 }
}
function tag(P,s,x,y,col,fg){
 var ctx=P.ctx;ctx.font="600 30px "+O;try{ctx.letterSpacing="3px"}catch(e){}
 var w=ctx.measureText(s.toUpperCase()).width+44;
 ctx.fillStyle=col||RED;ctx.fillRect(x,y,w,54);
 ctx.fillStyle=fg||"#fff";ctx.textBaseline="top";ctx.fillText(s.toUpperCase(),x+22,y+9);try{ctx.letterSpacing="0px"}catch(e){}
 return {w:w,h:54};
}

/* ---------- logo e rodapé ---------- */
function drawLogo(P){
 var L0=P.st.logo;if(L0.pos==="none")return;
 var img=LOGOIMG[L0.ver];if(!img||!img.complete||!img.naturalWidth)return;
 var k=L0.size/100,h=(L0.ver==="horizontal"?100:150)*k,w=h*img.naturalWidth/img.naturalHeight;
 var S=P.safe,c=L0.pos.charAt(1),r=L0.pos.charAt(0);
 var x=c==="l"?S.x0:c==="r"?S.x1-w:(S.x0+S.x1-w)/2;
 var y=r==="t"?S.y0:r==="b"?S.y1-h:(S.y0+S.y1-h)/2;
 var ctx=P.ctx;
 if(L0.ver==="horizontal"&&P.th.dark){ctx.fillStyle="#F3EEE3";ctx.fillRect(x-14,y-10,w+28,h+20)}
 ctx.drawImage(img,x,y,w,h);
}
function footer(P,fonte){
 var ctx=P.ctx,S=P.safe,mid=S.y1-75;
 if(fonte){
  label(ctx,"Fonte: "+fonte,S.x0,mid-38,{fam:I,wt:"600",size:24,fg:P.th.mut});
  label(ctx,P.st.handle,S.x0,mid,{fam:O,wt:"500",size:30,fg:P.th.fg});
 }else label(ctx,P.st.handle,S.x0,mid-16,{fam:O,wt:"500",size:30,fg:P.th.fg});
}
function bgfill(P){P.ctx.fillStyle=P.th.bg;P.ctx.fillRect(0,0,P.W,P.H)}

/* ---------- modelos de slide ---------- */
var DRAW={};

DRAW.noticia=function(P,v){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,S=P.safe;
 bgfill(P);
 var pH=v==="feed"?700:v==="story"?880:820,px=64;
 if(v!=="reels"){photo(P,"foto",0,0,W,pH)}
 var y=pH+ (d.credito&&v!=="reels"?44:24);
 if(d.credito&&v!=="reels")label(ctx,d.credito,W-px,pH+10,{fam:I,style:"italic",size:20,fg:th.mut,align:"right"});
 if(d.editoria){var t=tag(P,d.editoria,px,y);y+=t.h+26}
 var limit=S.y1-150-24,rem=limit-y;
 var tH=d.apoio?rem*0.62:rem;
 var r=text(ctx,d.titulo,{fam:A,max:116,min:54,lh:1.04,maxW:W-2*px,maxH:tH,x:px,y:y,fg:th.fg,hl:th.hl});
 y+=r.h+20;
 if(d.apoio)text(ctx,d.apoio,{fam:L,wt:"500",max:38,min:26,lh:1.38,maxW:W-2*px,maxH:limit-y,x:px,y:y,fg:th.fg,hl:th.hl});
 footer(P,d.fonte);
 if(v==="reels")ctx.clearRect(0,0,W,pH);
};

DRAW.jcapa=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64;
 bgfill(P);
 label(ctx,d.edicao||"",px,64,{fam:O,wt:"600",size:30,fg:th.fg,ls:2});
 label(ctx,d.data||"",W-px,64,{fam:O,wt:"600",size:30,fg:th.fg,align:"right",ls:2});
 label(ctx,"JORNAL",px,180,{fam:O,wt:"600",size:30,fg:th.mut,ls:8});
 var n=text(ctx,d.nome,{fam:A,upper:true,max:170,min:70,lh:1,maxW:W-2*px,maxH:200,x:px,y:250,fg:th.fg,hl:th.hl});
 var y=250+n.h+22;
 ctx.fillStyle=th.fg;ctx.fillRect(px,y,W-2*px,7);ctx.fillRect(px,y+13,W-2*px,2);
 y+=34;
 if(d.frase){
  var fs=text(ctx,d.frase,{fam:O,wt:"600",upper:true,size:30,lh:1.1,maxW:W-2*px-160,x:px+80,y:y,fg:th.fg,hl:th.hl,align:"center",measure:true});
  ctx.font="600 30px "+O;
  text(ctx,d.frase,{fam:O,wt:"600",upper:true,size:30,lh:1.1,maxW:W-2*px-160,x:px+80,y:y,fg:th.fg,hl:th.hl,align:"center"});
  star(ctx,px+26,y+17,20,GOLD);star(ctx,W-px-26,y+17,20,GOLD);
  y+=fs.h+16;
 }
 ctx.fillStyle=th.fg;ctx.fillRect(px,y,W-2*px,3);y+=26;
 var barY=H-96,smallY=barY-56,credY=smallY-40,phB=credY-12,phH=340,phT=phB-phH;
 text(ctx,d.manchete,{fam:A,max:122,min:56,lh:1.02,maxW:W-2*px,maxH:phT-y-24,x:px,y:y,fg:th.fg,hl:th.hl});
 photo(P,"foto",px,phT,W-2*px,phH);
 if(d.credito)label(ctx,d.credito,px,credY+10,{fam:I,style:"italic",size:20,fg:th.mut});
 if(d.sub)text(ctx,d.sub,{fam:L,style:"italic",wt:"500",max:30,min:22,lh:1.2,maxW:W-2*px,maxH:44,x:px,y:smallY+4,fg:th.fg,hl:th.hl});
 ctx.fillStyle="#0B0B0B";ctx.fillRect(0,barY,W,96);
 label(ctx,d.rodape||"",px,barY+30,{fam:O,wt:"600",size:32,fg:"#F3EEE3",ls:2});
 label(ctx,P.st.handle,W-px,barY+30,{fam:O,wt:"600",size:32,fg:GOLD,align:"right"});
};


DRAW.jpagina=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64;
 bgfill(P);
 label(ctx,d.edicao||"",px,56,{fam:O,wt:"600",size:28,fg:th.fg,ls:2});
 label(ctx,d.data||"",W-px,56,{fam:O,wt:"600",size:28,fg:th.fg,align:"right",ls:2});
 label(ctx,"JORNAL",px,126,{fam:O,wt:"600",size:26,fg:th.mut,ls:7});
 var n=text(ctx,d.nome,{fam:A,upper:true,max:120,min:60,lh:1,maxW:W-2*px,maxH:130,x:px,y:192,fg:th.fg,hl:th.hl});
 var y=192+n.h+12;
 ctx.fillStyle=th.fg;ctx.fillRect(px,y,W-2*px,6);ctx.fillRect(px,y+11,W-2*px,2);y+=28;
 if(d.frase){
  var fw=label(ctx,d.frase,W/2,y,{fam:O,wt:"600",size:26,fg:th.fg,align:"center",upper:true,ls:2});
  star(ctx,W/2-fw/2-34,y+15,15,GOLD);star(ctx,W/2+fw/2+34,y+15,15,GOLD);
  y+=44;
 }
 ctx.fillStyle=th.fg;ctx.fillRect(px,y,W-2*px,3);y+=22;
 if(d.editoria){var t=tag(P,d.editoria,px,y);y+=t.h+16}
 var hh=text(ctx,d.manchete,{fam:A,max:92,min:48,lh:1.02,maxW:W-2*px,maxH:200,x:px,y:y,fg:th.fg,hl:th.hl});
 y+=hh.h+12;
 if(d.sub){var sb=text(ctx,d.sub,{fam:L,style:"italic",wt:"500",max:28,min:20,lh:1.3,maxW:W-2*px,maxH:84,x:px,y:y,fg:th.fg,hl:th.hl});y+=sb.h+14}
 ctx.fillStyle=th.fg;ctx.fillRect(px,y,W-2*px,2);y+=16;
 var barY=H-84,bot=barY-20,two=!!P.imgs.foto2;
 var cw=(W-2*px-44)/2;
 function credit(s,x,yy,w){if(s)text(ctx,s,{fam:I,style:"italic",wt:"500",size:18,lh:1.2,maxW:w,x:x,y:yy,fg:th.mut,hl:th.hl})}
 if(two){
  var ph=205;
  photo(P,"foto",px,y,cw,ph);photo(P,"foto2",px+cw+44,y,cw,ph);
  credit(d.credito,px,y+ph+4,cw);credit(d.credito2,px+cw+44,y+ph+4,cw);
  y+=ph+32;
  ctx.fillStyle=th.fg;ctx.fillRect(px+cw+21,y,2,bot-y);
  text(ctx,d.texto,{fam:L,wt:"500",max:26,min:19,lh:1.36,maxW:cw,maxH:bot-y,x:px,y:y,fg:th.fg,hl:th.hl});
  text(ctx,d.texto2,{fam:L,wt:"500",max:26,min:19,lh:1.36,maxW:cw,maxH:bot-y,x:px+cw+44,y:y,fg:th.fg,hl:th.hl});
 }else{
  ctx.fillStyle=th.fg;ctx.fillRect(px+cw+21,y,2,bot-y);
  text(ctx,d.texto,{fam:L,wt:"500",max:28,min:18,lh:1.38,maxW:cw,maxH:bot-y,x:px,y:y,fg:th.fg,hl:th.hl});
  var x2=px+cw+44,ph2=Math.min(260,(bot-y)*0.5),y2;
  if(P.imgs.foto||!d.destaque){photo(P,"foto",x2,y,cw,ph2);credit(d.credito,x2,y+ph2+4,cw);y2=y+ph2+(d.credito?32:12)}
  else{
   ctx.fillStyle="#0B0B0B";ctx.fillRect(x2,y,cw,ph2);ctx.fillStyle=GOLD;ctx.fillRect(x2,y,8,ph2);
   if(d.destaque_rot)label(ctx,d.destaque_rot,x2+32,y+22,{fam:O,wt:"600",size:22,fg:GOLD,upper:true,ls:3});
   text(ctx,d.destaque,{fam:A,max:56,min:28,lh:1.08,maxW:cw-60,maxH:ph2-80,x:x2+32,y:y+58,fg:"#F3EEE3",hl:GOLD});
   y2=y+ph2+18;
  }
  text(ctx,d.texto2,{fam:L,wt:"500",max:24,min:18,lh:1.36,maxW:cw,maxH:bot-y2,x:x2,y:y2,fg:th.fg,hl:th.hl});
 }
 ctx.fillStyle="#0B0B0B";ctx.fillRect(0,barY,W,84);
 label(ctx,d.fonte?"Fonte: "+d.fonte:"",px,barY+27,{fam:I,wt:"600",size:22,fg:"#F3EEE3"});
 label(ctx,P.st.handle,W-px,barY+24,{fam:O,wt:"600",size:30,fg:GOLD,align:"right"});
};

DRAW.jnoticia=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64,S=P.safe;
 bgfill(P);
 label(ctx,"FORA DA MANCHETE",px,64,{fam:O,wt:"600",size:28,fg:th.fg,ls:4});
 label(ctx,"PÁG. "+(P.idx+1)+"/"+P.total,W-px,64,{fam:O,wt:"600",size:28,fg:th.mut,align:"right",ls:2});
 var topLogo=P.st.logo.pos.charAt(0)==="t",hy=topLogo?190:108;
 ctx.fillStyle=th.fg;ctx.fillRect(px,hy,W-2*px,4);
 var y=hy+40;
 if(d.editoria){var t=tag(P,d.editoria,px,y);y+=t.h+28}
 var limit=S.y1-150-24;
 var r=text(ctx,d.titulo,{fam:A,max:100,min:52,lh:1.04,maxW:W-2*px,maxH:300,x:px,y:y,fg:th.fg,hl:th.hl});
 y+=r.h+24;
 if(P.imgs.foto){
  var ph=Math.min(340,(limit-y)*0.45);photo(P,"foto",px,y,W-2*px,ph);y+=ph+8;
  if(d.credito)label(ctx,d.credito,px,y,{fam:I,style:"italic",size:20,fg:th.mut});
  y+=34;
 }
 text(ctx,d.texto,{fam:L,wt:"500",max:38,min:24,lh:1.45,maxW:W-2*px,maxH:limit-y,x:px,y:y,fg:th.fg,hl:th.hl});
 footer(P,d.fonte);
};

DRAW.jfim=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64,S=P.safe;
 bgfill(P);
 sunburst(ctx,0,H*0.52,W,H*0.48,th.bg,th.dark?"rgba(250,205,30,.18)":"rgba(214,4,8,.14)");
 var r=text(ctx,d.chamada,{fam:A,max:150,min:60,lh:1.02,maxW:W-2*px,maxH:640,x:px,y:230,fg:th.fg,hl:th.hl,upper:true});
 if(d.sub)text(ctx,d.sub,{fam:L,wt:"500",style:"italic",max:44,min:28,lh:1.35,maxW:W-2*px,maxH:200,x:px,y:230+r.h+30,fg:th.fg,hl:th.hl});
 footer(P);
};

DRAW.frase=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=72,S=P.safe;
 bgfill(P);
 label(ctx,"\u201C",px-6,110,{fam:A,size:400,fg:th.hl});
 var limit=S.y1-150-24;
 var r=text(ctx,d.texto,{fam:O,wt:"600",max:104,min:44,lh:1.16,maxW:W-2*px,maxH:limit-480-190,x:px,y:480,fg:th.fg,hl:th.hl});
 var y=480+r.h+34;
 ctx.fillStyle=th.hl;ctx.fillRect(px,y,110,8);y+=30;
 var a=text(ctx,d.autor,{fam:A,upper:true,max:50,min:30,lh:1.1,maxW:W-2*px,maxH:120,x:px,y:y,fg:th.fg,hl:th.hl});
 y+=a.h+8;
 if(d.obra)text(ctx,d.obra,{fam:I,wt:"500",max:28,min:20,lh:1.3,maxW:W-2*px,maxH:90,x:px,y:y,fg:th.mut,hl:th.hl});
 footer(P);
};

DRAW.dado=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64,S=P.safe;
 bgfill(P);
 var y=130;
 if(d.chamada){var t=text(ctx,d.chamada,{fam:O,wt:"600",upper:true,max:44,min:28,lh:1.15,maxW:W-2*px,maxH:130,x:px,y:y,fg:th.hl,hl:th.fg});y+=t.h+70}
 var n=text(ctx,d.numero,{fam:A,max:520,min:120,lh:1,maxW:W-2*px,maxH:520,x:px,y:y,fg:th.fg,hl:th.hl});
 y+=n.h+20;
 ctx.fillStyle=th.hl;ctx.fillRect(px,y,110,8);y+=30;
 var limit=S.y1-150-24;
 text(ctx,d.legenda,{fam:O,wt:"600",max:64,min:32,lh:1.18,maxW:W-2*px,maxH:limit-y,x:px,y:y,fg:th.fg,hl:th.hl});
 footer(P,d.fonte);
};

DRAW.evento=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64,S=P.safe;
 bgfill(P);
 var cx=px,cy=130,cw=470,ch=520;
 ctx.fillStyle="#0B0B0B";ctx.fillRect(cx+16,cy+16,cw,ch);
 ctx.fillStyle="#FFFDF7";ctx.fillRect(cx,cy,cw,ch);
 ctx.fillStyle=RED;ctx.fillRect(cx,cy,cw,128);
 label(ctx,d.mes||"",cx+cw/2,cy+30,{fam:O,wt:"600",size:62,fg:"#fff",align:"center",upper:true,ls:6});
 var dd=text(ctx,d.dia,{fam:A,max:270,min:120,lh:1,maxW:cw-40,maxH:270,x:cx+20,y:cy+185,fg:"#0B0B0B",hl:RED,align:"center"});
 if(d.semana)label(ctx,d.semana,cx+cw/2,cy+ch-70,{fam:O,wt:"600",size:44,fg:"#0B0B0B",align:"center",upper:true,ls:4});
 var x2=cx+cw+56,w2=W-px-x2;
 if(d.hora)text(ctx,d.hora,{fam:O,wt:"600",max:84,min:40,lh:1.1,maxW:w2,maxH:110,x:x2,y:cy+20,fg:th.hl,hl:th.fg});
 if(d.local)text(ctx,d.local,{fam:I,wt:"700",max:36,min:22,lh:1.3,maxW:w2,maxH:300,x:x2,y:cy+150,fg:th.fg,hl:th.hl});
 var y=cy+ch+70,limit=S.y1-150-24;
 text(ctx,d.titulo,{fam:A,max:110,min:50,lh:1.04,maxW:W-2*px,maxH:limit-y,x:px,y:y,fg:th.fg,hl:th.hl});
 footer(P);
};

DRAW.rcapa=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,S=P.safe;
 ctx.fillStyle="#0B0B0B";ctx.fillRect(0,0,W,H);
 if(P.imgs.foto)cover(ctx,P.imgs.foto,0,0,W,H,d.foco||"centro");else sunburst(ctx,0,0,W,H,"#C20A0E","#D8332F");
 var g=ctx.createLinearGradient(0,H*0.38,0,H*0.86);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.88)");
 ctx.fillStyle=g;ctx.fillRect(0,H*0.38,W,H*0.62);
 if(d.ilus){
  var t="IMAGEM ILUSTRATIVA";ctx.font="600 24px "+O;try{ctx.letterSpacing="2px"}catch(e){}
  var tw=ctx.measureText(t).width+28;ctx.fillStyle="#0B0B0B";ctx.fillRect(S.x0,S.y0+80,tw,38);
  ctx.fillStyle="#fff";ctx.textBaseline="top";ctx.fillText(t,S.x0+14,S.y0+87);try{ctx.letterSpacing="0px"}catch(e){}
 }
 if(d.tag)tag(P,d.tag,S.x0,S.y0+8);
 var bottom=S.y1-150-30;
 text(ctx,d.titulo,{fam:A,upper:true,max:170,min:70,lh:1.02,maxW:S.x1-S.x0,maxH:700,x:S.x0,y:bottom,valign:"bottom",fg:"#fff",hl:GOLD});
};

DRAW.ccapa=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64,S=P.safe;
 bgfill(P);
 if(P.imgs.foto){cover(ctx,P.imgs.foto,0,0,W,H,d.foco||"centro");ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(0,0,W,H);th={bg:"#000",fg:"#fff",hl:GOLD,mut:"#ddd",dark:true};P.th=th}
 else sunburst(ctx,0,H*0.5,W,H*0.5,th.bg,th.dark?"rgba(250,205,30,.16)":"rgba(214,4,8,.13)");
 label(ctx,"ARRASTE",W-px-34,66,{fam:O,wt:"600",size:28,fg:th.fg,align:"right",ls:4});
 ctx.fillStyle=th.hl;ctx.beginPath();ctx.moveTo(W-px-22,62);ctx.lineTo(W-px,76);ctx.lineTo(W-px-22,90);ctx.closePath();ctx.fill();
 var limit=S.y1-150-24;
 var r=text(ctx,d.titulo,{fam:A,max:170,min:64,lh:1.02,maxW:W-2*px,maxH:640,x:px,y:230,fg:th.fg,hl:th.hl});
 if(d.sub)text(ctx,d.sub,{fam:L,wt:"500",style:"italic",max:44,min:28,lh:1.35,maxW:W-2*px,maxH:limit-(230+r.h+34),x:px,y:230+r.h+34,fg:th.fg,hl:th.hl});
 footer(P);
};
DRAW.cslide=function(P){
 var ctx=P.ctx,W=P.W,H=P.H,d=P.d,th=P.th,px=64,S=P.safe;
 bgfill(P);
 label(ctx,(P.idx+1)+" / "+P.total,W-px,66,{fam:O,wt:"600",size:30,fg:th.mut,align:"right",ls:3});
 var y=140,limit=S.y1-150-24;
 var r=text(ctx,d.titulo,{fam:A,max:108,min:52,lh:1.04,maxW:W-2*px,maxH:360,x:px,y:y,fg:th.fg,hl:th.hl});
 y+=r.h+26;ctx.fillStyle=th.hl;ctx.fillRect(px,y,110,8);y+=40;
 text(ctx,d.texto,{fam:L,wt:"500",max:44,min:26,lh:1.45,maxW:W-2*px,maxH:limit-y,x:px,y:y,fg:th.fg,hl:th.hl});
 footer(P,d.fonte);
};

/* ---------- campos ---------- */
function T(k,l,def,ph){return {k:k,l:l,t:"text",def:def||"",ph:ph}}
function AR(k,l,def,note){return {k:k,l:l,t:"area",def:def||"",note:note}}
function IMG(k,l){return {k:k,l:l||"Foto",t:"img"}}
var FOTO=[IMG("foto","Foto"),T("credito","Crédito da foto","Foto: "),{k:"foco",l:"Enquadramento da foto",t:"sel",opts:[["centro","Centro"],["topo","Topo"],["base","Base"]],def:"centro"},{k:"ilus",l:"Marcar como imagem ilustrativa (gerada por IA)",t:"chk",def:false}];
function hoje(){try{return new Date().toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric"}).toUpperCase()}catch(e){return ""}}
var HINT="Use *asteriscos* em volta de uma palavra para destacá-la.";

var TYPES={
 noticia:{n:"Notícia",f:[T("editoria","Editoria","Ribeirão"),AR("titulo","Título","Título da notícia com *destaque*",HINT)].concat([AR("apoio","Linha de apoio","Uma frase que explica o essencial da notícia."),T("fonte","Fonte","")],FOTO)},
 jcapa:{n:"Capa",f:[T("nome","Nome do jornal","Fora da Manchete"),T("edicao","Edição","Nº 1"),T("data","Data",hoje()),T("frase","Frase entre as estrelas","Informação, fiscalização e cidadania"),AR("manchete","Manchete da capa","A manchete da semana com *destaque*",HINT),T("sub","Texto pequeno embaixo","Leia a edição completa nas próximas páginas."),T("rodape","Rodapé preto (esquerda)","EDIÇÃO SEMANAL")].concat(FOTO)},
 jnoticia:{n:"Notícia",f:[T("editoria","Editoria","Ribeirão"),AR("titulo","Título","Título da notícia",HINT),AR("texto","Texto","Resumo da notícia em poucas linhas. Cite o fato, o contexto e a fonte."),T("fonte","Fonte","")].concat(FOTO)},
 jpagina:{n:"Página",f:[T("nome","Nome do jornal","Fora da Manchete"),T("edicao","Edição","Nº 1"),T("data","Data",hoje()),T("frase","Frase entre as estrelas","Informação, fiscalização e cidadania"),T("editoria","Editoria","Ribeirão Preto"),AR("manchete","Manchete","Manchete da *matéria*",HINT),AR("sub","Subtítulo","Uma frase que resume o fato."),AR("texto","Texto (coluna da esquerda)","Primeiro bloco do texto. Use uma linha em branco entre parágrafos."),AR("texto2","Texto (coluna da direita)","Segundo bloco do texto."),IMG("foto","Foto 1"),T("credito","Crédito da foto 1","Foto: "),IMG("foto2","Foto 2 (opcional: com duas fotos, o layout muda)"),T("credito2","Crédito da foto 2","Foto: "),T("fonte","Fonte (rodapé)",""),{k:"foco",l:"Enquadramento das fotos",t:"sel",opts:[["centro","Centro"],["topo","Topo"],["base","Base"]],def:"centro"},T("destaque_rot","Rótulo do destaque (usado sem foto)","Prazo informado"),AR("destaque","Destaque (usado sem foto)","Frase ou dado em *destaque*")]},
 jfim:{n:"Fim",f:[AR("chamada","Chamada final","Assista ao *programa* completo",HINT),AR("sub","Texto de apoio","Todo fato publicado cita a fonte.")]},
 frase:{n:"Frase",f:[AR("texto","Frase","A frase vai aqui, com uma palavra em *destaque*.",HINT),T("autor","Autor(a)",""),T("obra","Obra ou fonte (opcional)","")]},
 dado:{n:"Dado",f:[T("chamada","Chamada acima do número","Você sabia?"),T("numero","Número","42%"),AR("legenda","Legenda","o que esse número significa, em uma frase",HINT),T("fonte","Fonte","")]},
 evento:{n:"Evento",f:[T("dia","Dia","15"),T("mes","Mês","Jan"),T("semana","Dia da semana (opcional)","Quarta"),T("hora","Horário","19h"),AR("local","Local","Nome do local\nEndereço"),AR("titulo","Título do evento","Título do *evento*",HINT)]},
 rcapa:{n:"Capa",f:[T("tag","Etiqueta (opcional)","Ribeirão"),AR("titulo","Título","O título da *capa*",HINT)].concat([IMG("foto","Foto de fundo"),{k:"foco",l:"Enquadramento da foto",t:"sel",opts:[["centro","Centro"],["topo","Topo"],["base","Base"]],def:"centro"},{k:"ilus",l:"Marcar como imagem ilustrativa (gerada por IA)",t:"chk",def:false}])},
 ccapa:{n:"Capa",f:[AR("titulo","Título","Título da capa do *carrossel*",HINT),AR("sub","Subtítulo","Uma linha que convida a ler."),IMG("foto","Foto de fundo (opcional)"),{k:"foco",l:"Enquadramento da foto",t:"sel",opts:[["centro","Centro"],["topo","Topo"],["base","Base"]],def:"centro"}]},
 cslide:{n:"Slide",f:[AR("titulo","Título","Título do slide",HINT),AR("texto","Texto","Texto do slide."),T("fonte","Fonte","")]},
 cfim:{n:"Fecho",f:[AR("chamada","Chamada final","Siga, *compartilhe* e envie sua denúncia",HINT),AR("sub","Texto de apoio","Fora do Expediente. Informação, fiscalização e cidadania.")]}
};
DRAW.cfim=DRAW.jfim;

var TPL=[
 {id:"jornal",n:"Jornal Fora da Manchete",d:"capa, notícias e fim",grp:"Feed 1080×1350",W:1080,H:1350,multi:true,add:"jnoticia",slides:["jcapa","jnoticia","jnoticia","jfim"],logo:"tc",lsize:70,reserve:150},
 {id:"jpagina",n:"Página de jornal",d:"manchete, duas colunas e fotos",grp:"Feed 1080×1350",W:1080,H:1350,slides:["jpagina"],logo:"tc",lsize:60,reserve:150},
 {id:"carrossel",n:"Carrossel",d:"capa, slides e fecho",grp:"Feed 1080×1350",W:1080,H:1350,multi:true,add:"cslide",slides:["ccapa","cslide","cslide","cfim"],logo:"br",lsize:100,reserve:150},
 {id:"noticia_feed",n:"Notícia",d:"foto, título e apoio",grp:"Feed 1080×1350",W:1080,H:1350,slides:["noticia"],variant:"feed",logo:"br",lsize:100},
 {id:"frase",n:"Frase e citação",d:"aspas grandes e autor",grp:"Feed 1080×1350",W:1080,H:1350,slides:["frase"],logo:"br",lsize:100},
 {id:"dado",n:"Dado ou número",d:"um número gigante",grp:"Feed 1080×1350",W:1080,H:1350,slides:["dado"],logo:"br",lsize:100},
 {id:"evento",n:"Aviso de evento",d:"data em bloco de calendário",grp:"Feed 1080×1350",W:1080,H:1350,slides:["evento"],logo:"br",lsize:100},
 {id:"rcapa",n:"Capa de Reels",d:"foto de fundo e título",grp:"Stories e Reels 1080×1920",W:1080,H:1920,slides:["rcapa"],logo:"bc",lsize:100,safe:{x0:64,y0:285,x1:1016,y1:1635}},
 {id:"noticia_story",n:"Notícia · story",d:"capa de jornal 9:16",grp:"Stories e Reels 1080×1920",W:1080,H:1920,slides:["noticia"],variant:"story",logo:"br",lsize:100,safe:{x0:64,y0:250,x1:1016,y1:1670}},
 {id:"noticia_reels",n:"Notícia · Reels",d:"vídeo no topo (área transparente)",grp:"Stories e Reels 1080×1920",W:1080,H:1920,slides:["noticia"],variant:"reels",logo:"br",lsize:100,safe:{x0:64,y0:250,x1:1016,y1:1670}}
];
function tplById(id){for(var i=0;i<TPL.length;i++)if(TPL[i].id===id)return TPL[i];return TPL[0]}
function drawFor(type,tpl){
 if(type==="noticia")return function(P){DRAW.noticia(P,tpl.variant||"feed")};
 return DRAW[type];
}

/* ---------- estado ---------- */
var KEY="fde_studio_v1";
var st={tpl:"jornal",bg:"papel",handle:"@canalforadoexpediente",logo:{pos:"tc",ver:"sol",size:70},proj:{}};
function newSlide(type){var d={};TYPES[type].f.forEach(function(f){if(f.t!=="img")d[f.k]=f.def});return {type:type,d:d,imgs:{}}}
function projOf(id){
 if(!st.proj[id]){var t=tplById(id);st.proj[id]={idx:0,slides:t.slides.map(newSlide)}}
 return st.proj[id];
}
function save(){
 try{
  var o={tpl:st.tpl,bg:st.bg,handle:st.handle,logo:st.logo,proj:{}};
  Object.keys(st.proj).forEach(function(k){o.proj[k]={idx:st.proj[k].idx,slides:st.proj[k].slides.map(function(s){return {type:s.type,d:s.d}})}});
  localStorage.setItem(KEY,JSON.stringify(o));
 }catch(e){}
}
function load(){
 try{
  var o=JSON.parse(localStorage.getItem(KEY)||"null");if(!o)return;
  st.tpl=tplById(o.tpl).id;st.bg=THEMES[o.bg]?o.bg:"papel";st.handle=o.handle||st.handle;st.logo=o.logo||st.logo;
  Object.keys(o.proj||{}).forEach(function(k){
   if(!TPL.some(function(t){return t.id===k}))return;
   var p=o.proj[k];if(!p||!p.slides||!p.slides.length)return;
   st.proj[k]={idx:Math.min(p.idx||0,p.slides.length-1),slides:p.slides.filter(function(s){return TYPES[s.type]}).map(function(s){var n=newSlide(s.type);for(var q in s.d)n.d[q]=s.d[q];return n})};
   if(!st.proj[k].slides.length)delete st.proj[k];
  });
 }catch(e){}
}

/* ---------- renderização ---------- */
function render(canvas,tpl,proj,i){
 canvas.width=tpl.W;canvas.height=tpl.H;
 var ctx=canvas.getContext("2d"),s=proj.slides[i];
 ctx.clearRect(0,0,tpl.W,tpl.H);
 var safe=tpl.safe||{x0:56,y0:56,x1:tpl.W-56,y1:tpl.H-56};
 if(!tpl.safe)safe={x0:64,y0:56,x1:tpl.W-64,y1:tpl.H-56};
 var P={ctx:ctx,W:tpl.W,H:tpl.H,d:s.d,imgs:s.imgs,th:THEMES[st.bg],st:st,idx:i,total:proj.slides.length,safe:safe};
 if(s.type==="jfim"||s.type==="cfim"||s.type==="jcapa"){}
 var fn=drawFor(s.type,tpl);
 try{fn(P)}catch(e){console.error(e)}
 drawLogo(P);
 if(tpl.variant==="reels")ctx.clearRect(0,0,tpl.W,820);
}

/* ---------- zip (sem compressão) ---------- */
var CRC=(function(){var t=[],c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){var c=0xFFFFFFFF;for(var i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){
 var enc=new TextEncoder(),parts=[],cd=[],off=0;
 files.forEach(function(f){
  var nm=enc.encode(f.name),crc=crc32(f.data),h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,0,true);h.setUint16(12,0x21,true);
  h.setUint32(14,crc,true);h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
  parts.push(new Uint8Array(h.buffer),nm,f.data);
  var c=new DataView(new ArrayBuffer(46));
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,0,true);c.setUint16(14,0x21,true);
  c.setUint32(16,crc,true);c.setUint32(20,f.data.length,true);c.setUint32(24,f.data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
  cd.push(new Uint8Array(c.buffer),nm);
  off+=30+nm.length+f.data.length;
 });
 var cdSize=0;cd.forEach(function(p){cdSize+=p.length});
 var e=new DataView(new ArrayBuffer(22));
 e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdSize,true);e.setUint32(16,off,true);
 return new Blob(parts.concat(cd,[new Uint8Array(e.buffer)]),{type:"application/zip"});
}
function save2(blob,name){
 var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);
}
function toBlob(c){return new Promise(function(r){c.toBlob(r,"image/png")})}

/* ---------- interface ---------- */
var $=function(id){return document.getElementById(id)};
var cv,pending=false;
function redraw(){
 if(pending)return;pending=true;
 requestAnimationFrame(function(){pending=false;var t=tplById(st.tpl),p=projOf(st.tpl);render(cv,t,p,p.idx);save()});
}
function el(tag,attrs,kids){
 var e=document.createElement(tag);
 for(var k in (attrs||{})){if(k==="text")e.textContent=attrs[k];else if(k==="class")e.className=attrs[k];else e.setAttribute(k,attrs[k])}
 (kids||[]).forEach(function(c){e.appendChild(c)});return e;
}
function buildTemplates(){
 var box=$("tpls");box.innerHTML="";var last="";
 TPL.forEach(function(t){
  if(t.grp!==last){box.appendChild(el("h3",{class:"grp",text:t.grp}));last=t.grp;var g=el("div",{class:"tgrid"});box.appendChild(g)}
  var g2=box.lastChild;
  var b=el("button",{type:"button",class:"tp"+(t.id===st.tpl?" on":""),"data-id":t.id},[el("b",{text:t.n}),el("small",{text:t.d})]);
  b.addEventListener("click",function(){
   st.tpl=t.id;st.logo.pos=t.logo;st.logo.size=t.lsize;projOf(t.id);buildAll();
  });
  g2.appendChild(b);
 });
}
function buildSlides(){
 var t=tplById(st.tpl),p=projOf(st.tpl),box=$("slidebar");box.innerHTML="";
 if(!t.multi){box.hidden=true;return}
 box.hidden=false;
 var tabs=el("div",{class:"tabs"});
 p.slides.forEach(function(s,i){
  var b=el("button",{type:"button",class:"tab"+(i===p.idx?" on":""),text:(i+1)+" · "+TYPES[s.type].n});
  b.addEventListener("click",function(){p.idx=i;buildSlides();buildFields();redraw()});tabs.appendChild(b);
 });
 box.appendChild(tabs);
 var row=el("div",{class:"srow"});
 function btn(txt,fn){var b=el("button",{type:"button",class:"mini",text:txt});b.addEventListener("click",fn);row.appendChild(b)}
 btn("+ Slide",function(){
  var ns=newSlide(t.add),at=p.slides.length-1;p.slides.splice(at,0,ns);p.idx=at;buildSlides();buildFields();redraw();
 });
 btn("← Mover",function(){if(p.idx>1&&p.idx<p.slides.length-1){var x=p.slides.splice(p.idx,1)[0];p.slides.splice(p.idx-1,0,x);p.idx--;buildSlides();redraw()}});
 btn("Mover →",function(){if(p.idx>0&&p.idx<p.slides.length-2){var x=p.slides.splice(p.idx,1)[0];p.slides.splice(p.idx+1,0,x);p.idx++;buildSlides();redraw()}});
 btn("Remover",function(){
  if(p.idx===0||p.idx===p.slides.length-1)return;
  p.slides.splice(p.idx,1);p.idx=Math.min(p.idx,p.slides.length-1);buildSlides();buildFields();redraw();
 });
 box.appendChild(row);
}
function buildFields(){
 var p=projOf(st.tpl),s=p.slides[p.idx],box=$("fields");box.innerHTML="";
 TYPES[s.type].f.forEach(function(f,n){
  var id="fld"+n,wrap=el("div",{class:"fld"});
  if(f.t==="chk"){
   var c=el("input",{type:"checkbox",id:id});c.checked=!!s.d[f.k];
   c.addEventListener("change",function(){s.d[f.k]=c.checked;redraw()});
   wrap.appendChild(el("label",{class:"chk",for:id},[c,el("span",{text:" "+f.l})]));
  }else{
   wrap.appendChild(el("label",{for:id,text:f.l}));
   var inp;
   if(f.t==="area"){inp=el("textarea",{id:id,rows:"3"});inp.value=s.d[f.k]||"";inp.addEventListener("input",function(){s.d[f.k]=inp.value;redraw()})}
   else if(f.t==="sel"){inp=el("select",{id:id});f.opts.forEach(function(o){var op=el("option",{value:o[0],text:o[1]});inp.appendChild(op)});inp.value=s.d[f.k];inp.addEventListener("change",function(){s.d[f.k]=inp.value;redraw()})}
   else if(f.t==="img"){
    var fi=el("input",{type:"file",id:id,accept:"image/jpeg,image/png,image/webp"});inp=fi;
    fi.addEventListener("change",function(){
     var file=fi.files[0];if(!file)return;var im=new Image(),u=URL.createObjectURL(file);
     im.onload=function(){s.imgs[f.k]=im;redraw()};im.src=u;
    });
    wrap.appendChild(fi);
    var rm=el("button",{type:"button",class:"mini",text:"Tirar foto"});rm.addEventListener("click",function(){delete s.imgs[f.k];fi.value="";redraw()});
    wrap.appendChild(rm);inp=null;
   }else{inp=el("input",{type:"text",id:id,autocomplete:"off"});inp.value=s.d[f.k]||"";inp.addEventListener("input",function(){s.d[f.k]=inp.value;redraw()})}
   if(inp)wrap.appendChild(inp);
   if(f.note)wrap.appendChild(el("small",{class:"hint",text:f.note}));
  }
  box.appendChild(wrap);
 });
}
function buildStyle(){
 var bb=$("bgs");bb.innerHTML="";
 [["papel","Papel"],["preto","Preto"],["vermelho","Vermelho"]].forEach(function(o){
  var b=el("button",{type:"button",class:"seg"+(st.bg===o[0]?" on":""),text:o[1]});
  b.addEventListener("click",function(){st.bg=o[0];buildStyle();redraw()});bb.appendChild(b);
 });
 var g=$("lpos");g.innerHTML="";
 POS.forEach(function(p){
  var b=el("button",{type:"button",class:"pp"+(st.logo.pos===p?" on":""),"aria-label":"Logo na posição "+p});
  b.addEventListener("click",function(){st.logo.pos=p;buildStyle();redraw()});g.appendChild(b);
 });
 var none=$("lnone");none.className="seg"+(st.logo.pos==="none"?" on":"");
 var vs=$("lver");vs.innerHTML="";
 [["sol","Sol nascente"],["circulo","Antigo"],["horizontal","Antigo com nome"]].forEach(function(o){
  var b=el("button",{type:"button",class:"seg"+(st.logo.ver===o[0]?" on":""),text:o[1]});
  b.addEventListener("click",function(){st.logo.ver=o[0];buildStyle();redraw()});vs.appendChild(b);
 });
 $("lsize").value=st.logo.size;$("handle").value=st.handle;
}
function buildAll(){buildTemplates();buildSlides();buildFields();buildStyle();var t=tplById(st.tpl);$("tname").textContent=t.n+" · "+t.W+"×"+t.H;$("cwrap").className="cwrap"+(t.variant==="reels"?" alpha":"");redraw()}

function init(){
 cv=$("cv");load();
 Object.keys(LOGOS).forEach(function(k){var im=new Image();im.onload=redraw;im.src=LOGOS[k];LOGOIMG[k]=im});
 $("lnone").addEventListener("click",function(){st.logo.pos="none";buildStyle();redraw()});
 $("lsize").addEventListener("input",function(){st.logo.size=+this.value;redraw()});
 $("handle").addEventListener("input",function(){st.handle=this.value;redraw()});
 $("dl").addEventListener("click",function(){
  var t=tplById(st.tpl),p=projOf(st.tpl),c=document.createElement("canvas");
  render(c,t,p,p.idx);toBlob(c).then(function(b){save2(b,"fora-do-expediente-"+t.id+"-"+(p.idx+1)+".png")});
 });
 $("dlzip").addEventListener("click",function(){
  var t=tplById(st.tpl),p=projOf(st.tpl),out=[],chain=Promise.resolve();
  p.slides.forEach(function(s,i){
   chain=chain.then(function(){var c=document.createElement("canvas");render(c,t,p,i);return toBlob(c)}).then(function(b){return b.arrayBuffer()}).then(function(ab){out.push({name:"slide-"+(i<9?"0":"")+(i+1)+".png",data:new Uint8Array(ab)})});
  });
  chain.then(function(){save2(zip(out),"fora-do-expediente-"+t.id+".zip")});
 });
 $("reset").addEventListener("click",function(){
  if(!confirm("Voltar este modelo ao texto de exemplo?"))return;
  var t=tplById(st.tpl);st.proj[st.tpl]={idx:0,slides:t.slides.map(newSlide)};buildAll();
 });
 var fonts=["Anton","Oswald","Lora","Inter"];
 var go=function(){buildAll()};
 buildAll();
 if(document.fonts&&document.fonts.load){
  Promise.all(["400 40px Anton","600 40px Oswald","500 40px Oswald","500 30px Lora","italic 500 30px Lora","500 30px Inter","700 30px Inter","600 30px Inter"].map(function(f){return document.fonts.load(f,"Aãçé")})).then(redraw,redraw);
  if(document.fonts.ready)document.fonts.ready.then(redraw);
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
