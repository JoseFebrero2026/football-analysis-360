/* FOOTBALL ANALYSIS 360° — Motor DAFO automático, v1 (CSU 4).
 * Produce lecturas táctico-estadísticas y propuestas CONDICIONADAS por evidencias;
 * los comportamientos de juego no observados nunca se presentan como hechos.
 * Función pura: sin red, sin credenciales, sin invención de xG ni vídeo.
 */
(function(root,factory){
 const moduleApi=factory();
 if(typeof module==="object"&&module.exports)module.exports=moduleApi;
 if(root)root.FA360AutoDAFO=moduleApi;
})(typeof window!=="undefined"?window:undefined,function(){
"use strict";
const VERSION="1.0.0";
const finite=x=>typeof x==="number"&&Number.isFinite(x)?x:null;
const rate=(n,p)=>finite(n)!==null&&finite(p)!==null&&p>0?n/p:null;
const fmt=(n,d=2)=>n===null||n===undefined||!Number.isFinite(n)?"s/d":Number(n).toFixed(d).replace(".",",");
const compare=(a,b)=>a!==null&&b!==null&&Number.isFinite(a)&&Number.isFinite(b)&&b>0?a/b:null;
const cap=(text,n=800)=>String(text||"").slice(0,n);
const signed=(a,b)=>fmt(a-b)+" p.p.";
const officialSource="https://www.indiansuperleague.com/standings";
const basicSource="https://github.com/oladeeayo/open-matchday";
const SOURCE_TYPES={performance:"Muestra de resultados",advanced:"Estadística avanzada",context:"Clasificación oficial",video:"Catálogo audiovisual"};
const typeLevels={observed:"Datos públicos",inferred:"Inferencia estadística",unverified:"No verificado en vídeo"};
function main({leagueId,own,opponent,statsOwn,statsOpp,leagueStats=[],advancedSnapshot=null,events=null}={}){
 const safeName=cap(opponent||"Rival sin seleccionar",90),safeOwn=cap(own||"Equipo de estudio",90);
 if(!leagueId||!opponent||!statsOpp)throw Error("Faltan competición, rival o estadísticas para generar el DAFO");
 const league=Array.isArray(leagueStats)?leagueStats.filter(s=>s&&s.p>=3):[];
 const avg=field=>{
  const values=league.map(s=>finite(s[field])).filter(x=>x!==null);
  return values.length?values.reduce((sum,n)=>sum+n,0)/values.length:null;
 };
 const r=statsOpp,o=statsOwn||{},p=finite(r.p)||0,op=finite(o.p)||0;
 const leaguePpg=avg("ppg"),leagueGF=avg("gf90"),leagueGA=avg("ga90");
 const advanced=advancedSnapshot?.competition===leagueId?advancedSnapshot.advanced?.find(x=>x.team===opponent&&x.games>=4):null;
 const ownAdvanced=advancedSnapshot?.competition===leagueId?advancedSnapshot.advanced?.find(x=>x.team===own&&x.games>=4):null;
 const actual=advancedSnapshot?.competition===leagueId?advancedSnapshot.current_context?.find(x=>x.team===opponent):null;
 const official=actual?.source_id==="isl-official-table-2026"?actual:null;
 const advancedSrc=advancedSnapshot?.sources?.find(x=>x.id===advanced?.source_id);
 const officialSrc=advancedSnapshot?.sources?.find(x=>x.id===official?.source_id);
 const advancedBase={provider:advancedSrc?.name||"Proveedor de datos avanzados",url:advancedSrc?.url||"",asOf:advanced?.as_of||"",sample:advanced?.games||0,kind:"advanced"};
 const officialBase={provider:officialSrc?.name||"Liga oficial",url:officialSrc?.url||officialSource,asOf:official?.as_of||"",sample:official?.games||0,kind:"context"};
 const basicBase={provider:"open-matchday · resultados públicos",url:basicSource,asOf:advancedSnapshot?.captured_at||"2026-12-05",sample:p,kind:"performance"};
 const allSources=[basicBase];
 if(advanced)allSources.push(advancedBase);
 if(official)allSources.push(officialBase);
 const sections={fortalezas:[],debilidades:[],oportunidades:[],amenazas:[]},recommendations=[],phases=[];
 function add(kind,title,evidence,implication,action,source=basicBase,certainty="indicio",priority="media"){
  const item={id:kind+"-"+sections[kind].length,kind,title,evidence,interpretation:implication,action,priority,certainty,source:{...source},videoValidated:false};
  sections[kind].push(item);
  if(action)recommendations.push({id:item.id,category:kind,title:cap(action,300),priority,source:source.provider,videoValidated:false});
  return item;
 }
 const gf=rate(finite(r.gf),p),ga=rate(finite(r.ga),p);
 const gfLeague=leagueGF??1.25,gaLeague=leagueGA??1.25;
 if(p>=4 && r.ppg!==null&&r.ppg!==undefined && leaguePpg!==null){
  if(r.ppg>=leaguePpg+0.25)add("fortalezas","Resultados competitivos por encima de la muestra de liga",
    fmt(r.ppg)+" puntos/partido frente a "+fmt(leaguePpg)+" de referencia ("+p+" PJ).",
    "El rival está convirtiendo sus partidos en puntos con más frecuencia que la media de la muestra.",
    "Preparar un plan para sostener el resultado y reducir concesiones sin perder equilibrio.",basicBase,"indicio","alta");
  if(r.ppg<=leaguePpg-0.25)add("debilidades","Rendimiento de resultados inferior a la muestra de liga",
    fmt(r.ppg)+" puntos/partido frente a "+fmt(leaguePpg)+" de referencia ("+p+" PJ).",
    "No está transformando sus partidos en puntos al ritmo de los equipos de referencia. No identifica la causa táctica.",
    "Priorizar el estudio de cómo se producen los goles encajados y los tramos de resultado adverso.",basicBase,"indicio","media");
 }
 if(p>=4&&gf!==null&&leagueGF!==null){
  if(gf>=gfLeague*1.14)add("fortalezas","Producción goleadora elevada",
    fmt(gf)+" goles por partido, referencia de liga "+fmt(leagueGF)+" ("+p+" PJ).",
    "El volumen de goles observados aconseja especial atención a los mecanismos de finalización.",
    "Preparar la defensa del área y estudiar sus rematadores con vídeo, sin suponer rutas de ataque.",basicBase,"indicio","alta");
  if(gf<=gfLeague*.78)add("debilidades","Producción goleadora baja",
    fmt(gf)+" goles por partido, referencia de liga "+fmt(leagueGF)+" ("+p+" PJ).",
    "Sus resultados ofrecen pocas finalizaciones convertidas; no implica que cree pocas oportunidades.",
    "Revisar las ocasiones generadas antes de decidir el grado de riesgo permitido.",basicBase,"indicio","media");
 }
 if(p>=4&&ga!==null&&leagueGA!==null){
  if(ga<=gaLeague*.78)add("fortalezas","Baja frecuencia de goles encajados",
    fmt(ga)+" goles recibidos/partido frente a "+fmt(leagueGA)+" de referencia ("+p+" PJ).",
    "Hay solidez de marcador, pero no información suficiente para definir la altura de su bloque.",
    "Diversificar situaciones de finalización y revisar las pocas concesiones disponibles.",basicBase,"indicio","media");
  if(ga>=gaLeague*1.17)add("debilidades","Concede goles con frecuencia",
    fmt(ga)+" goles encajados por partido frente a "+fmt(leagueGA)+" de referencia ("+p+" PJ).",
    "El dato justifica buscar en vídeo desajustes de organización o transición, pero no localiza una zona débil.",
    "Seleccionar goles y ocasiones recibidas de los últimos encuentros para localizar patrones repetidos.",basicBase,"indicio","alta");
 }

 // Señales colectivas de remate y ABP derivadas de la muestra de partidos.
 // Solo se calculan si al menos el 60 % de encuentros contienen el indicador.
 const enough=(num)=>p>=5 && finite(num)!==null && num>=Math.ceil(p*.6);
 const leagueShots=avg("shotsAvg"),leagueShotsAgainst=avg("shotsAgainstAvg"),leagueTarget=avg("targetAvg"),leagueCorners=avg("cornersAvg");
 if(enough(r.shotsN)&&finite(r.shotsAvg)!==null&&leagueShots!==null&&leagueShots>0){
  if(r.shotsAvg>=leagueShots*1.16)add("fortalezas","Generación de remates superior a los rivales de liga",
    fmt(r.shotsAvg)+" tiros/partido, frente a "+fmt(leagueShots)+" de referencia, en "+r.shotsN+" partidos con cobertura.",
    "El dato indica mayor volumen de finalizaciones, no su ubicación ni calidad.",
    "Priorizar el control del remate, las segundas acciones y los rechaces; revisar su procedencia en vídeo.",basicBase,"indicio","alta");
  if(r.shotsAvg<=leagueShots*.78)add("debilidades","Volumen ofensivo de remates limitado",
    fmt(r.shotsAvg)+" tiros/partido, frente a "+fmt(leagueShots)+" de referencia ("+r.shotsN+" partidos).",
    "El equipo genera menos remates, pero sin xG no se puede afirmar que sus ocasiones sean peores.",
    "Contrastar si limita sus posesiones o selecciona remates de mayor valor antes de modificar el bloque.",basicBase,"indicio","media");
 }
 if(enough(r.shotsAgainstN)&&finite(r.shotsAgainstAvg)!==null&&leagueShotsAgainst!==null&&leagueShotsAgainst>0){
  if(r.shotsAgainstAvg>=leagueShotsAgainst*1.15){
   add("debilidades","El rival concede un número elevado de remates",
    fmt(r.shotsAgainstAvg)+" tiros recibidos/partido frente a "+fmt(leagueShotsAgainst)+" de referencia, en "+r.shotsAgainstN+" partidos.",
    "Existe una señal de posible vulnerabilidad en la protección de la finalización; sin coordenadas no puede determinarse dónde.",
    "Preparar ocupación del área, llegada de segunda línea y vigilancia de rechaces; verificar los espacios que realmente concede.",basicBase,"indicio","alta");
   add("oportunidades","Posibilidad de aumentar el volumen de finalizaciones propias",
    fmt(r.shotsAgainstAvg)+" remates recibidos/partido en la muestra disponible.",
    "El volumen de tiros que permite abre una oportunidad potencial, pero no garantiza calidad ni goles.",
    "Seleccionar partidos completos para localizar cómo llegan esos tiros y ensayar patrones repetibles.",basicBase,"indicio","media");
  }
  if(r.shotsAgainstAvg<=leagueShotsAgainst*.77)add("fortalezas","Baja exposición a remates contrarios",
   fmt(r.shotsAgainstAvg)+" tiros recibidos/partido, frente a "+fmt(leagueShotsAgainst)+" de referencia.",
   "El rival está limitando el volumen de finalizaciones; no permite deducir si defiende alto, medio o bajo.",
   "Valorar circulación y cambio de orientación para construir ocasiones, contrastando comportamientos con vídeo.",basicBase,"indicio","alta");
 }
 if(enough(r.targetN)&&finite(r.targetAvg)!==null&&leagueTarget!==null&&leagueTarget>0&&r.targetAvg>=leagueTarget*1.18){
  add("amenazas","Frecuencia alta de tiros entre palos",
   fmt(r.targetAvg)+" tiros a puerta/partido en "+r.targetN+" encuentros; referencia "+fmt(leagueTarget)+".",
   "La tasa de remate al arco sugiere que las intervenciones defensivas y del portero pueden ser frecuentes.",
   "Evitar remates sin oposición y preparar gestión de rechaces.",basicBase,"indicio","alta");
 }
 if(enough(r.cornersN)&&finite(r.cornersAvg)!==null&&leagueCorners!==null&&leagueCorners>0&&r.cornersAvg>=leagueCorners*1.22){
  add("amenazas","Genera acciones de córner por encima de la referencia",
   fmt(r.cornersAvg)+" córners/partido frente a "+fmt(leagueCorners)+" de media en partidos con dato.",
   "Aumenta la exposición a ABP en contra. No prueba eficacia de remate, bloqueos ni rutinas específicas.",
   "Revisar rutinas de córner del rival y preparar coberturas para los cinco perfiles de envío más recientes.",basicBase,"indicio","media");
 }

 if(official?.games>=5){
  const ogf=rate(official.goals_for,official.games),oga=rate(official.goals_against,official.games);
  if(official.wins===0)add("debilidades","Sin victorias en la clasificación oficial",
    "0 victorias en "+official.games+" partidos; "+official.draws+" empates y "+official.losses+" derrotas.",
    "El estado competitivo reciente apunta a una dificultad para cerrar partidos con ventaja. No prueba problemas de estructura.",
    "Estudiar los momentos de cambio de marcador para identificar oportunidades tácticas reales.",officialBase,"dato oficial","alta");
  if(oga!==null&&oga>=1.55)add("oportunidades","Atacar a un rival que está recibiendo goles",
    official.goals_against+" goles en "+official.games+" partidos ("+fmt(oga)+" por partido).",
    "Existe una oportunidad de producción ofensiva; la forma de aprovecharla requiere contrastar dónde concede.",
    "Revisar los últimos goles recibidos y priorizar los mecanismos que se repitan.",officialBase,"dato oficial","alta");
  if(ogf!==null&&ogf<=.8)add("debilidades","Pocos goles marcados en el balance oficial",
    official.goals_for+" goles en "+official.games+" partidos ("+fmt(ogf)+" por partido).",
    "El registro goleador es bajo, pero debe interpretarse junto a xG y tiros para valorar el peligro latente.",
    "Ajustar la protección del área según calidad y volumen de oportunidades, no solo por goles marcados.",officialBase,"dato oficial","media");
 }
 const tacticalContext=advancedSnapshot?.competition===leagueId?advancedSnapshot.team_context?.find(x=>x.team===opponent):null;
 if(tacticalContext){
  const contextualSource=advancedSnapshot.sources?.find(x=>x.id===tacticalContext.source_id);
  const contextualBase={provider:contextualSource?.name||"Crónica oficial de la competición",url:contextualSource?.url||"",asOf:tacticalContext.as_of||"",sample:1,kind:"context"};
  add("amenazas",tacticalContext.tag+" · incertidumbre en el modelo",
   tacticalContext.fact,
   tacticalContext.interpretation,
   tacticalContext.action,contextualBase,"dato oficial","media");
  allSources.push(contextualBase);
 }
 if(advanced){
  const per90=rate(advanced.shots,advanced.games),onTarget=rate(advanced.shots_on_target,advanced.games);
  const xg90=rate(advanced.xg,advanced.games),xgShot=rate(advanced.xg,advanced.shots);
  const ownShots=ownAdvanced?rate(ownAdvanced.shots,ownAdvanced.games):null;
  const ownXgShot=ownAdvanced?rate(ownAdvanced.xg,ownAdvanced.shots):null;
  const ownXg90=ownAdvanced?rate(ownAdvanced.xg,ownAdvanced.games):null;
  const bigPerMatch=rate(advanced.big_chances,advanced.games);

  if(bigPerMatch!==null&&bigPerMatch>=1.8)add("fortalezas","Crea situaciones claras de forma recurrente",
   advanced.big_chances+" ocasiones claras en "+advanced.games+" partidos ("+fmt(bigPerMatch)+" por encuentro).",
   "Dispone de ocasiones catalogadas como claras, aunque sin su localización o secuencia de origen no puede describirse un patrón.",
   "Identificar rematadores y las acciones previas a estas ocasiones para reducir su frecuencia.",advancedBase,"dato de proveedor","alta");
  if(ownXg90!==null&&xg90!==null&&ownXg90>=xg90*1.16){
   add("oportunidades","Ventaja ofensiva potencial por expectativa de gol",
    "El equipo de estudio promedia "+fmt(ownXg90)+" xG/partido frente a "+fmt(xg90)+" xG/partido del rival; muestras de "+ownAdvanced.games+" y "+advanced.games+" encuentros.",
    "Los remates propios han tenido mayor expectativa acumulada; esta ventaja no garantiza un patrón táctico ni un resultado.",
    "Mantener la generación de remates de calidad y revisar cómo se llega a situaciones de mayor probabilidad.",advancedBase,"indicio","media");
  }
  if(xgShot!==null&&ownXgShot!==null&&xgShot<=ownXgShot*.85){
   add("debilidades","Menor expectativa media por tiro que el equipo de estudio",
    fmt(xgShot,3)+" xG/tiro del rival frente a "+fmt(ownXgShot,3)+" propios.",
    "La calidad media estimada de sus tiros es menor en estas muestras, aunque sin ubicaciones no es posible localizar un mecanismo ofensivo débil.",
    "Comprobar de dónde se originan sus remates de baja probabilidad y cómo limitar el acceso a situaciones más valiosas.",advancedBase,"indicio","media");
  }
  if(per90!==null && per90>=12)add("fortalezas","Genera un volumen apreciable de remates",
    advanced.shots+" tiros en "+advanced.games+" partidos ("+fmt(per90)+" por partido).",
    "Implica exposición frecuente a finalizaciones. El dato no identifica la zona de remate.",
    "Preparar protección de área, rechaces y segundas acciones; comprobarlo con partidos completos.",advancedBase,"dato de proveedor","alta");
  if(onTarget!==null&&onTarget>=4)add("amenazas","Capacidad de finalizar entre los tres palos",
    advanced.shots_on_target+" remates a puerta en "+advanced.games+" partidos ("+fmt(onTarget)+" por partido).",
    "El peligro de remate es mayor del que sugieren únicamente los goles convertidos.",
    "Limitar tiros francos y organizar el bloque de protección en la zona de remate.",advancedBase,"dato de proveedor","alta");
  if(xg90!==null&&xg90>=1.15)add("amenazas","Ocasiones con expectativa de gol relevante",
    fmt(advanced.xg)+" xG acumulados en "+advanced.games+" partidos ("+fmt(xg90)+" xG/partido).",
    "La generación de oportunidades merece atención aunque el marcador reciente no lo refleje.",
    "Revisar la secuencia previa a los remates de mayor xG para preparar respuestas específicas.",advancedBase,"indicio","alta");
  if(advanced.shots>0&&ownAdvanced&&ownXgShot!==null&&xgShot!==null&&xgShot>ownXgShot*1.18)add("amenazas","Mayor xG medio por remate que el equipo de estudio",
    fmt(xgShot,3)+" xG/tiro del rival frente a "+fmt(ownXgShot,3)+" del equipo propio en sus muestras respectivas.",
    "La expectativa media por disparo es superior. No implica una superioridad táctica automática.",
    "Revisar situaciones de alto xG para anticipar las zonas reales de remate.",advancedBase,"indicio","media");
  const delta=finite(advanced.xg)!==null&&finite(advanced.goals)!==null?advanced.goals-advanced.xg:null;
  if(delta!==null&&advanced.xg>=3 && delta <= -1.5){
    add("debilidades","Conversión por debajo de los goles esperados",
      advanced.goals+" goles para "+fmt(advanced.xg)+" xG (diferencia "+fmt(delta)+"), en "+advanced.games+" partidos.",
      "Los goles han quedado por debajo de la expectativa de sus tiros. Puede deberse a variación de muestra o eficacia; no demuestra mala técnica.",
      "No confiarse por los pocos goles; proteger la calidad de remate y estudiar la frecuencia de grandes ocasiones.",advancedBase,"indicio","alta");
    add("amenazas","Peligro latente pese a la baja conversión",
      fmt(advanced.xg)+" xG generados frente a "+advanced.goals+" goles realizados.",
      "Su eficacia podría fluctuar hacia la expectativa; el riesgo ofensivo no desaparece por una racha de conversión baja.",
      "Gestionar distancias defensivas y evitar regalar finalizaciones de alta probabilidad.",advancedBase,"hipótesis","alta");
  }
  if(ownShots!==null&&per90!==null&&ownShots>=per90*1.12)
    add("oportunidades","El equipo propio registra más tiros por encuentro",
      fmt(ownShots)+" frente a "+fmt(per90)+" remates/partido, en muestras de "+ownAdvanced.games+" y "+advanced.games+" partidos respectivamente.",
      "Existe una ventaja de volumen estadístico para el equipo de estudio, no una garantía de ocasiones de calidad.",
      "Diseñar mecanismos que conviertan volumen en remates de calidad y revisar su defensa de área.",advancedBase,"indicio","media");
  if(advanced.possession>=54)add("fortalezas","Mayor tiempo medio con balón",
      fmt(advanced.possession,0)+"% de posesión declarada en "+advanced.games+" encuentros.",
      "Puede obligarnos a gestionar más fases sin balón. El porcentaje por sí solo no describe salida ni juego interior.",
      "Preparar escenarios de defensa organizada y transiciones, sujetos a revisión del estilo mediante vídeo.",advancedBase,"indicio","media");
  else if(advanced.possession<=46)add("amenazas","Capacidad de competir con posesión limitada",
      fmt(advanced.possession,0)+"% de posesión declarada en "+advanced.games+" encuentros.",
      "No puede deducirse que contraataque. Comprobar si sus recuperaciones generan ataques rápidos.",
      "Identificar el primer pase tras recuperación y los posibles receptores de transición.",advancedBase,"hipótesis","media");
  phases.push({
   name:"Momentos con balón",
   status:"Lectura estadística (no observación de vídeo)",
   summary:"En "+advanced.games+" partidos, "+fmt(advanced.possession,0)+"% de posesión y "+fmt(per90)+" tiros/partido; "+fmt(xg90)+" xG/partido. La estructura de inicio, progresión y finalización está por verificar.",
   tacticalCheck:"Ver 3–5 secuencias de progresión y las ocasiones de mayor xG; registrar alturas, receptores y ruta de finalización.",
   source:advancedBase
  });
  phases.push({
   name:"Momentos sin balón",
   status:"Datos de resultado, sin tracking",
   summary:"Datos de goles encajados: "+(official?official.goals_against+" en "+official.games+" partidos oficiales":fmt(r.ga)+" en "+p+" resultados archivados")+". No se conocen alturas, PPDA ni zonas de presión.",
   tacticalCheck:"Revisar goles recibidos y pérdidas bajo presión antes de describir bloque alto, medio o bajo.",
   source:official?officialBase:basicBase
  });
 }else{
  phases.push({
   name:"Momentos con balón",
   status:"Datos limitados",
   summary:""+p+" partidos de resultados; "+fmt(gf)+" goles/partido. Sin coordenadas de tiros ni cadenas de pases, no se puede afirmar cómo construye ataques.",
   tacticalCheck:"Localizar un partido completo del rival y revisar primeras dos fases ofensivas.",
   source:basicBase
  });
  phases.push({
   name:"Momentos sin balón",
   status:"Datos limitados",
   summary:fmt(ga)+" goles recibidos por encuentro en "+p+" resultados disponibles. No hay información sobre pressing o altura defensiva.",
   tacticalCheck:"Seleccionar tres secuencias defensivas y sus goles encajados antes de planificar mecanismos específicos.",
   source:basicBase
  });
 }
 phases.push({
  name:"Transiciones",
  status:"Pendiente de eventos o vídeo con identificación de recuperaciones",
  summary:"Los resultados agregados no identifican presión tras pérdida, duración de transición, carriles o primer pase tras robo.",
  tacticalCheck:"Analizar 5–10 pérdidas y recuperaciones en vídeo etiquetado antes de afirmar patrones.",
  source:basicBase
 });
 const cornersCoverage=(finite(r.cornersN)||0)/(p||1);
 phases.push({
  name:"Acciones a balón parado",
  status:cornersCoverage>=.8?"Solo volumen de córners, no estrategia":"No hay eventos de ABP suficientes",
  summary:cornersCoverage>=.8?"Promedio "+fmt(rate(r.corners,r.cornersN))+" córners a favor en "+r.cornersN+" partidos. Sin mapas de zonas ni patrones de bloqueo.":"Sin muestra consistente de córners ni vídeo sincronizado; no se puede identificar marcaje, saques cerrados ni bloqueos.",
  tacticalCheck:"Revisar al menos cinco córners a favor y cinco en contra para elaborar un verdadero informe ABP.",
  source:basicBase
 });
 const goals=events?.match?.home_team&&events?.events?.filter(e=>e?.event_type==="goal")||[];
 const eventWindow=goals.length && [events?.match?.home_team,events?.match?.away_team].some(t=>t&&t.toLowerCase()===opponent.toLowerCase())?goals:[];
 if(eventWindow.length)phases.push({name:"Eventos recientes",status:"Reportados por proveedor; pendientes de vídeo",
  summary:"Registro de "+events.events.length+" eventos, de ellos "+eventWindow.length+" goles reportados. No se asigna patrón táctico desde su mera presencia.",
  tacticalCheck:"Contrastar vídeo oficial y minuta de cada evento antes de clasificar fases.",
  source:{provider:"Archivo de eventos aportado por el usuario",url:"",asOf:events.match.date||"",sample:events.events.length,kind:"eventing"}});
 const fill=(kind,text)=>{
  if(sections[kind].length===0)sections[kind].push({id:kind+"-insufficient",kind,
    title:"Sin conclusión táctica sostenible con esta cobertura",evidence:text,
    interpretation:"La plataforma no ha encontrado un indicador que permita emitir una inferencia específica sin inventar.",action:"Revisar partidos completos y métricas de eventos de esta dimensión.",
    priority:"pendiente",certainty:"sin evidencia",source:{...basicBase},videoValidated:false});
 };
 fill("fortalezas","No se dispone de suficiente evidencia comparativa para certificar fortalezas individuales/colectivas.");
 fill("debilidades","No se dispone de suficiente evidencia para identificar un déficit concreto en el comportamiento de juego.");
 fill("oportunidades","No se ha demostrado una ventaja del equipo propio ni un déficit explotable del rival en esta muestra.");
 fill("amenazas","No existe evidencia para atribuir un mecanismo ofensivo/defensivo concreto al rival.");
 const quality={
 baseMatches:p,
 advancedMatches:advanced?.games||0,
 hasAdvanced:!!advanced,
 officialContext:!!official,
 videoReviewed:false,
 eventsReviewed:0,
 level:advanced?"Datos avanzados + inferencias tácticas por confirmar":p>=5?"Resultados suficientes para orientar investigación; táctica por confirmar":"Cobertura limitada: no hay base para atribuir estilo de juego",
 note:"Este DAFO se genera automáticamente a partir de datos contrastables. Las inferencias tácticas son hipótesis, no observaciones directas de vídeo. No se muestran xG ni ABP inexistentes."
 };
 const top=recommendations.filter(x=>x.priority==="alta").slice(0,4);
 return {version:VERSION,leagueId,team:safeOwn,rival:safeName,season:"2026/27",dataDate:advancedSnapshot?.captured_at||"2026-12-05",
  sections,phases,quality,topRecommendations:top.length?top:recommendations.slice(0,3),
  sourceList:allSources,advanced:advanced?{games:advanced.games,xg:advanced.xg,goals:advanced.goals,shots:advanced.shots,shotsOnTarget:advanced.shots_on_target,bigChances:advanced.big_chances,poss:advanced.possession,xgPerShot:rate(advanced.xg,advanced.shots)}:null,
  ownAdvanced:ownAdvanced?{games:ownAdvanced.games,xg:ownAdvanced.xg,goals:ownAdvanced.goals,shots:ownAdvanced.shots,poss:ownAdvanced.possession}:null,
  official:official?{games:official.games,for:official.goals_for,against:official.goals_against,wins:official.wins}:null,
  notes:"Informe preliminar automático. El videoanálisis de posesión, presión, coberturas y ABP continúa siendo necesario para validar rasgos tácticos."};
}
return {generate:main,VERSION,SOURCE_TYPES,typeLevels};
});
