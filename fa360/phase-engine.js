// FA360: rule-based segmentation from an authorized, video-synchronized possession feed.
// No computer vision. No invented observations. Intervals must use the original video's clock.
export function classifyPhases(feed, video) {
  if (!feed || feed.schema !== "fa360-possession-v1" || feed.video !== video ||
      typeof feed.source !== "string" || !feed.source.trim() || feed.source.length > 300 ||
      !Array.isArray(feed.teams) || feed.teams.length !== 2 ||
      feed.teams.some(t => typeof t !== "string" || !t.trim() || t.length > 100) ||
      new Set(feed.teams).size !== 2 || !Array.isArray(feed.intervals) || feed.intervals.length > 3000)
    throw Error("Archivo de posesiones no válido o no sincronizado con este vídeo.");
  let previousEnd = 0;
  const clips = [];
  function add(a,b,team,phase,fact) {
    if (b <= a) return;
    clips.push({video,start:a,end:b,team,phase,fact,
      interpretation:"Propuesta automática según reglas de posesión. Pendiente de validación técnica.",
      origin:"FA360 rules v0.1",source:feed.source});
  }
  for(const x of feed.intervals) {
    if (!x || !Number.isSafeInteger(x.start) || !Number.isSafeInteger(x.end) ||
      x.start < previousEnd || x.end <= x.start || x.end > 3600000 ||
      !feed.teams.includes(x.team) || !["turnover","set_piece","open_play","unknown"].includes(x.kind))
      throw Error("Intervalo inválido: comprueba equipos, tiempos, orden y tipo de inicio.");
    previousEnd=x.end;
    if(x.kind==="unknown") continue;
    const other=feed.teams.find(t=>t!==x.team);
    let a=x.start;
    if(x.kind==="turnover" || x.kind==="set_piece"){
      const b=Math.min(x.end,a+(x.kind==="turnover"?8:10));
      const fact=(x.kind==="turnover"?"Cambio de posesión declarado":"Reinicio a balón parado declarado")+" en los datos de origen. Ventana heurística.";
      add(a,b,x.team,x.kind==="turnover"?"Transición ofensiva":"ABP ofensiva",fact);
      add(a,b,other,x.kind==="turnover"?"Transición defensiva":"ABP defensiva",fact);
      a=b;
    }
    const fact="Intervalo de posesión declarado; clasificación orientativa por continuidad, no por observación de estructuras.";
    add(a,x.end,x.team,"Organización ofensiva",fact);
    add(a,x.end,other,"Organización defensiva",fact);
  }
  return clips;
}
