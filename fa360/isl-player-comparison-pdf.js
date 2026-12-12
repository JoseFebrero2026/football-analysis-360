/* FOOTBALL ANALYSIS 360° — PDF nativo de la comparativa ISL.
 * Funciona en iPhone/WebView sin window.print(), librerías remotas ni servidor.
 * Reproduce la captura validada, con barras, notas y enlaces a fuentes oficiales.
 */
const W=842, H=595, L=46, R=46, BOTTOM=54, PETROL="#124b59";
const INK="#102f40", MUTED="#526775", LINE="#cfdddf", PALE="#edf4f4";
const COLORS=["#124b59","#b18422","#54778d","#557c65","#826d91"];
const CP1252={"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"˜":152,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159};
function printable(value){
 return String(value??"").replace(/\r/g,"").replace(/\t/g," ").replace(/[\u0000-\u001f]/g," ").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g,"").replace(/[\u2190-\u21ff]/g," -> ").replace(/\u2032/g,"'").replace(/[^\u0020-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g,"?");
}
function literal(s){
 let out="(";
 for(const char of printable(s)){
  let n=CP1252[char]??char.charCodeAt(0);
  if(char==="("||char===")"||char==="\\")out+="\\"+char;
  else if(n<32||n>126)out+="\\"+n.toString(8).padStart(3,"0");
  else out+=char;
 }
 return out+")";
}
function rgb(hex){
 const n=parseInt(String(hex).replace("#",""),16);
 return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255].map(n=>n.toFixed(3)).join(" ");
}
const stamp=s=>{
 if(typeof s!=="string"||!Number.isFinite(Date.parse(s)))return "N/D";
 return new Intl.DateTimeFormat("es-ES",{timeZone:"Europe/Madrid",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(s))+" Madrid";
};
const measure=(number,basis)=>number==null?"N/D":basis==="per_appearance"?new Intl.NumberFormat("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2}).format(number):String(number);
function wrap(text,max){
 const words=printable(text).split(/\s+/),lines=[];let line="";
 for(const raw of words){
  if(!raw)continue;
  const pieces=[];for(let i=0;i<raw.length;i+=max)pieces.push(raw.slice(i,i+max));
  for(const word of pieces){
   if(line && line.length+word.length+1>max){lines.push(line);line="";}
   line+=(line?" ":"")+word;
  }
 }
 if(line)lines.push(line);
 return lines.length?lines:[""];
}
class Pdf {
 constructor(){this.pages=[];this.page=null;this.y=110;this.section="";}
 rect(x,top,w,h,color,stroke){
  if(w<=0||h<=0)return;
  const p=this.page.commands;
  if(color)p.push(rgb(color)+" rg "+x+" "+(H-top-h).toFixed(2)+" "+w+" "+h+" re f");
  if(stroke)p.push(rgb(stroke)+" RG 0.7 w "+x+" "+(H-top-h).toFixed(2)+" "+w+" "+h+" re S");
 }
 text(x,top,size,text,{bold=false,color=INK}={}){
  this.page.commands.push("BT /"+(bold?"F2":"F1")+" "+size+" Tf "+rgb(color)+" rg 1 0 0 1 "+x.toFixed(2)+" "+(H-top-size).toFixed(2)+" Tm "+literal(text)+" Tj ET");
 }
 start(section){
  this.section=section;this.page={section,commands:[],links:[]};this.pages.push(this.page);this.y=111;
  this.rect(0,0,W,H,"#ffffff");this.rect(0,0,W,82,PETROL);
  this.rect(0,82,W,4,"#b18422");
  this.text(L,14,9,"FOOTBALL ANALYSIS 360°  /  CUERPO TÉCNICO",{bold:true,color:"#e5f1f0"});
  this.text(L,34,23,section,{bold:true,color:"#ffffff"});
 }
 ensure(height){
  if(this.y+height>H-BOTTOM)this.start(this.section+" / continuación");
 }
 label(text){this.ensure(32);this.text(L,this.y,14,text,{bold:true,color:PETROL});this.y+=25;}
 paragraph(text,{size=10,color=INK,width=W-L-R,gap=8,bold=false,x=L,leading=size*1.52}={}){
  const max=Math.max(14,Math.floor(width/(size*(bold?.54:.49))));
  const lines=wrap(text,max);for(const line of lines){this.ensure(leading+3);this.text(x,this.y,size,line,{bold,color});this.y+=leading;}
  this.y+=gap;
 }
 rowValue(label,value){
  this.ensure(23);this.rect(L,this.y,W-L-R,22,PALE);this.text(L+8,this.y+4,10,label,{bold:true});this.text(W-R-185,this.y+4,10,value,{bold:true});this.y+=28;
 }
 link(text,url){
  if(!/^https:\/\/[^ ]+$/i.test(url||""))return this.paragraph(text+" · enlace no disponible");
  const width=W-L-R,lines=wrap(text,Math.floor(width/5.05));
  for(const line of lines){
   this.ensure(15);
   this.text(L+8,this.y,9,line,{color:PETROL});
   this.page.links.push({url,box:[L+6,H-this.y-13,W-R,H-this.y+3]});
   this.y+=14;
  }
  this.y+=5;
 }
 metric(metric,players,basis){
  const h=35+players.length*23+30;this.ensure(Math.min(h,H-150));
  this.rect(L,this.y,W-L-R,26,PALE);
  this.text(L+9,this.y+5,12,metric.label+(basis==="per_appearance"?" / PJ":"")+(metric.key===this.primary?" · Foco seleccionado":""),{bold:true,color:PETROL});
  this.y+=32;
  metric.values.forEach((v,i)=>{
   this.ensure(23);
   const name=players[i].name.length>27?players[i].name.slice(0,25)+"…":players[i].name;
   this.text(L+6,this.y+2,9,name);
   this.rect(L+221,this.y+6,286,9,"#e6eded");
   if(v.available && Number.isFinite(v.barRatio))this.rect(L+221,this.y+6,286*v.barRatio,9,COLORS[i]);
   this.text(L+522,this.y+2,10,measure(v.measuredValue,basis),{bold:true});
   const label=v.available?(basis==="per_appearance"?v.value+" total · ":"")+v.appearances+" PJ":"PJ N/D";
   this.text(L+603,this.y+3,8,label,{color:MUTED});
   this.y+=23;
  });
  this.paragraph(metric.source?"Fuente ISL · consulta "+stamp(metric.source.checked_at):"Categoría sin datos incorporados · N/D",{size:8,color:MUTED,gap:12});
 }
 build(){
  const pagesId=1,font=2,bold=3,objects=[null,null,
   "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
   "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const add=obj=>{objects.push(obj);return objects.length-1;};
  const pageIds=[];
  this.pages.forEach((page,i)=>{
   const cmds=[...page.commands];
   cmds.push("0.70 0.77 0.78 RG 0.6 w "+L+" 38 m "+(W-R)+" 38 l S");
   const saved=this.page;this.page={commands:cmds};
   this.text(L,H-32,8,"FA360 · ISL 2026/27 · Datos publicados / interpretación separada",{color:MUTED});
   this.text(W-R-96,H-32,8,"Página "+(i+1)+" / "+this.pages.length,{color:MUTED});
   this.page=saved;
   const content=cmds.join("\n")+"\n";
   const contentId=add("<< /Length "+content.length+" >>\nstream\n"+content+"endstream");
   const annotationIds=page.links.map(a=>add("<< /Type /Annot /Subtype /Link /Rect ["+a.box.map(n=>n.toFixed(1)).join(" ")+"] /Border [0 0 0] /A << /S /URI /URI "+literal(a.url)+" >> >>"));
   const id=add("<< /Type /Page /Parent "+pagesId+" 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 "+font+" 0 R /F2 "+bold+" 0 R >> >> /Contents "+contentId+" 0 R /Annots ["+annotationIds.map(i=>i+" 0 R").join(" ")+"] >>");
   pageIds.push(id);
  });
  objects[pagesId]="<< /Type /Pages /Kids ["+pageIds.map(id=>id+" 0 R").join(" ")+"] /Count "+pageIds.length+" >>";
  const catalog=add("<< /Type /Catalog /Pages "+pagesId+" 0 R >>");
  let output="%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", offsets=[0];
  for(let i=1;i<objects.length;i++){offsets[i]=output.length;output+=i+" 0 obj\n"+objects[i]+"\nendobj\n";}
  const xref=output.length;
  output+="xref\n0 "+objects.length+"\n0000000000 65535 f \n";
  for(let i=1;i<objects.length;i++)output+=String(offsets[i]).padStart(10,"0")+" 00000 n \n";
  output+="trailer\n<< /Size "+objects.length+" /Root "+catalog+" 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
  const bytes=new Uint8Array(output.length);
  for(let i=0;i<output.length;i++)bytes[i]=output.charCodeAt(i)&255;
  return bytes;
 }
}
/** Regenera un PDF al pulsar el botón, con las notas que haya escrito el analista. */
export function createCurrentPlayerComparisonPdf(model,notes=[]){
 if(model?.schema!=="fa360.isl.current-player-comparison-report-v1"||model.season!=="2026/27"||!Array.isArray(model.players)||model.players.length<2||model.players.length>5||!Array.isArray(model.metrics)||!Array.isArray(model.sources)||!Array.isArray(model.limits)||!Array.isArray(model.reading?.cards))throw Error("La captura del informe no permite generar un PDF seguro.");
 const pdf=new Pdf(),basis=model.basis,players=model.players,perPJ=basis==="per_appearance";pdf.primary=model.primaryMetric;
 const sample=perPJ?"Por PJ publicado":"Totales publicados";
 pdf.start("Comparación para el cuerpo técnico");
 pdf.paragraph("Indian Super League · "+model.season+" · "+players.length+" jugadores seleccionados · "+sample,{size:11,bold:true});
 pdf.paragraph("Instantánea "+model.snapshotDate+" · Recopilación "+stamp(model.checkedAt)+" · Informe "+stamp(model.generatedAt),{size:9,color:MUTED});
 pdf.paragraph(model.resultsCutoff?"Corte de partidos declarado: "+model.resultsCutoff+". Cada categoría mantiene su fecha.":"Corte común de partidos NO acreditado. La fecha de recopilación no significa que todas las métricas incluyan los mismos encuentros.",{size:9});
 if(model.sourceDatesDiffer)pdf.paragraph("Fuentes consultadas en momentos diferentes. No se presupone una actualización conjunta.",{size:9,color:MUTED});
 pdf.label("Jugadores seleccionados");
 players.forEach((p,i)=>{
  pdf.ensure(25);pdf.rect(L,pdf.y,5,21,COLORS[i]);
  pdf.text(L+13,pdf.y+3,11,p.name+" · "+p.club_name,{bold:true});
  pdf.text(W-R-194,pdf.y+4,8,(p.position?.value||"Posición N/D")+" · ISL "+p.isl_player_id,{color:MUTED});
  pdf.y+=25;
 });
 pdf.label("Indicadores medidos / barras descriptivas");
 pdf.paragraph(perPJ?"Cada tasa = total dividido por los PJ publicados para ESA métrica. No equivale a una tasa por 90 minutos.":"Cada indicador representa el total observado en la fuente; las exposiciones pueden variar.",{size:9,color:MUTED});
 const ordered=[...model.metrics].sort((a,b)=>Number(b.key===model.primaryMetric)-Number(a.key===model.primaryMetric));
 ordered.forEach(m=>pdf.metric(m,players,basis));
 pdf.start("Lectura técnica / comparativa");
 pdf.paragraph("Un dato no publicado es N/D y no cero. Cada gráfico tiene su propia escala. En ausencia de minutos no se calculan tasas por 90'.",{size:10});
 pdf.label("Valores originales y exposición");
 model.metrics.forEach(m=>{
  pdf.ensure(35);pdf.rect(L,pdf.y,W-L-R,21,PALE);pdf.text(L+8,pdf.y+3,10,m.label+" · "+(perPJ?"por PJ":"total"),{bold:true});
  pdf.y+=26;
  m.values.forEach((v,i)=>{
   pdf.ensure(18);pdf.text(L+10,pdf.y,9,players[i].name);
   const value=v.available?(perPJ?measure(v.measuredValue,basis)+" / PJ · "+v.value+" total · "+v.appearances+" PJ":v.value+" total · "+v.appearances+" PJ"):"N/D";
   pdf.text(L+365,pdf.y,9,value,{bold:true});pdf.y+=17;
  });
  pdf.y+=8;
 });
 pdf.label("Interpretación y preguntas para el visionado");
 for(const c of model.reading.cards){
  pdf.paragraph(c.title,{size:11,bold:true,gap:3});
  pdf.paragraph("Qué observar: "+c.question,{size:9,gap:3});
  pdf.paragraph("Aplicación condicionada: "+c.application,{size:9,gap:12});
 }
 pdf.start("Notas, límites y fuentes");
 pdf.paragraph("Las notas son valoraciones del analista, no estadísticas publicadas. El PDF se genera localmente y conserva el contenido escrito antes de compartir.",{size:10});
 const labels=["Interpretación a contrastar","Decisión / siguiente paso","Criterio de seguimiento"];
 labels.forEach((label,i)=>{
  pdf.label(label);
  pdf.paragraph(String(notes[i]||"").slice(0,1200).trim()||"Sin valoración incorporada.",{size:9});
 });
 pdf.label("Límites de interpretación");
 model.limits.forEach(limit=>pdf.paragraph("• "+limit,{size:9,gap:3}));
 pdf.paragraph("Alcance del corte: "+model.cutoffNote,{size:9,color:MUTED});
 pdf.label("Fuentes oficiales por métrica");
 model.sources.forEach(src=>{
  pdf.paragraph(src.label+" · Consulta: "+stamp(src.checkedAt),{size:9,bold:true,gap:2});
  pdf.link(src.url,src.url);
  if(src.coverageNote)pdf.paragraph(src.coverageNote,{size:8,color:MUTED,gap:5});
 });
 pdf.label("Identidades y fuentes de posición");
 model.players.forEach(p=>{
  pdf.paragraph(p.name+" · "+p.club_name+" · ISL "+p.isl_player_id+" · "+(p.position?.value||"Posición N/D"),{size:9,bold:true,gap:2});
  pdf.link(p.profile_url,p.profile_url);
  if(p.position)pdf.link(p.position.source_url,p.position.source_url);
 });
 return pdf.build();
}
