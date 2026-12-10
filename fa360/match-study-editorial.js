// Optional analyst questions accompany one verified case. The common study does
// not require an editorial profile; all other validated matches use its data view.
const GOA=Object.freeze({
 officialId:"194669",providerId:"m_2FQjQr",date:"2026-11-29",
 homeId:"t_2KWKFi",awayId:"t_2DvCDD",score:[2,3],
 players:["p_0irspC","p_3DlFFr"],
 videoManifest:"./data/media/goa-kerala-video-references.json",
 chronicleUrl:"https://www.indiansuperleague.com/news/kerala-blasters-hold-off-goa-to-secure-3-2-win",
 goalComparison:[{id:"s_1y72I1",playerId:"p_0irspC",name:"Nemil"},{id:"s_0r5BuC",playerId:"p_3DlFFr",name:"Chiki"}],
 questions:[
  {title:"Nemil · antes y después",ids:["s_4WoYe7","s_1y72I1"],question:"¿Qué opciones de pase y qué presión había antes del tiro de 65′? ¿Cómo se alcanza la posición de remate de 67′? Comparar la preparación de ambas acciones, sin asumir la causa del cambio."},
  {title:"Vallejo · remate dentro del área",ids:["s_0MVU5p"],question:"¿Cómo se genera el remate de 74′ y qué apoyos y opciones había en ese momento? Revisar el origen, el pase previo y la oposición antes de proponer una tarea."},
  {title:"Nemil · segunda ocasión",ids:["s_1zKU3m"],question:"¿La acción de 75′ repite un mecanismo de la de 67′ o responde a una situación diferente? Contrastar las secuencias antes de hablar de un patrón ofensivo."}
 ]
});
const EXPECTED_ACTIONS=[
 ["s_4WoYe7","p_0irspC",65,false],["s_1y72I1","p_0irspC",67,true],
 ["s_0MVU5p","p_19elqT",74,false],["s_1zKU3m","p_0irspC",75,false],
 ["s_0r5BuC","p_3DlFFr",90,true]
];
export function matchStudyEditorial(model){
 const m=model?.match;
 if(!m||m.islId!==GOA.officialId||m.id!==GOA.providerId||m.date!==GOA.date||m.competition!=="IND_1_super-league"||m.season!=="2026/27"||JSON.stringify(m.score)!==JSON.stringify(GOA.score)||model.teams?.[0]?.id!==GOA.homeId||model.teams?.[1]?.id!==GOA.awayId||!model.capabilities?.periods.available||!model.capabilities?.playerLinks.available)return null;
 if(!model.events.some(event=>event.id==="s_0MVU5p"&&event.inside))return null;
 if(EXPECTED_ACTIONS.some(([id,playerId,minute,goal])=>!model.events.some(event=>event.id===id&&event.playerId===playerId&&event.teamId===GOA.homeId&&event.minute===minute&&event.goal===goal)))return null;
 return GOA;
}
