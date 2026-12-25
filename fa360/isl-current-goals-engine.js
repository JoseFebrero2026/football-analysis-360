// FA360 · Evidencias de gol oficiales 2026/27. Nunca inferir coordenadas.
export const LEAGUE="IND_1_super-league",SEASON="2026/27";
export const BINS=Object.freeze(["1–15","16–30","31–45+","46–60","61–75","76–90+"]);
const int=n=>Number.isSafeInteger(n)&&n>=0;
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const name=s=>typeof s==="string"&&s.trim().length>0&&s.length<=150;
const aliases=new Map([["FC GOA","FC Goa"],["Churchill Brothers","Churchill Brothers SC"],["Inter Kashi FC","Inter Kashi"]]);
const club=s=>aliases.get(s)||s;
const key=(d,h,a)=>JSON.stringify([d,club(h),club(a)]);
export function validateOfficialGoals(snapshot){
 if(snapshot?.schema!=="fa360.isl-official-goals-v1"||snapshot.competition!==LEAGUE||snapshot.season!==SEASON||!day(snapshot.checkedOn)||!Array.isArray(snapshot.matches)||!snapshot.matches.length)throw Error("Instantánea ISL incompatible.");
 const ids=new Set(),keys=new Set();
 for(const m of snapshot.matches){
  const k=key(m?.date,m?.home,m?.away);
  if(!m||typeof m.id!=="string"||!/^\d{5,12}$/.test(m.id)||ids.has(m.id)||keys.has(k)||!day(m.date)||m.date>snapshot.checkedOn||!name(m.home)||!name(m.away)||club(m.home)===club(m.away)||m.status!=="FT"||!int(m.homeGoals)||!int(m.awayGoals)||m.source!=="https://www.indiansuperleague.com/matchcentre/"+m.id||!Array.isArray(m.goals)||m.goals.length!==m.homeGoals+m.awayGoals)throw Error("Ficha no válida o duplicada.");
  ids.add(m.id);keys.add(k);
  let prev=-1;
  for(const g of m.goals){
   if(!g||!["home","away"].includes(g.side)||!int(g.minute)||g.minute<1||g.minute>90||!int(g.added)||g.added>30||g.added>0&&![45,90].includes(g.minute)||!name(g.scorer)||typeof g.ownGoal!=="boolean")throw Error("Cronología no válida: "+m.id);
   const order=g.minute*100+g.added;if(order<prev)throw Error("Cronología desordenada: "+m.id);prev=order;
  }
  if(m.goals.filter(g=>g.side==="home").length!==m.homeGoals||m.goals.filter(g=>g.side==="away").length!==m.awayGoals)throw Error("Goles no conciliados con marcador: "+m.id);
 }
 if(!snapshot.next||!day(snapshot.next.date)||snapshot.next.date<=snapshot.checkedOn||!name(snapshot.next.home)||!name(snapshot.next.away)||snapshot.next.home===snapshot.next.away||snapshot.next.source!=="https://www.indiansuperleague.com/schedule-fixtures")throw Error("Próximo encuentro no válido.");
 if(snapshot.fixtures!==undefined){
  const fixtures=snapshot.fixtures;
  if(!Array.isArray(fixtures)||!fixtures.length||fixtures[0]?.id!==snapshot.next.id||
   fixtures.some((f,i)=>!day(f?.date)||f.date<=snapshot.checkedOn||(i&&f.date<fixtures[i-1].date)||
    !name(f.home)||!name(f.away)||club(f.home)===club(f.away)||f.source!==snapshot.next.source||!name(f.venue)))
   throw Error("Calendario ISL incoherente.");
 }
 return snapshot;
}
/**
 * Solo el encuentro expresamente documentado que afecta al club elegido.
 * Si el corte no contiene su próximo partido (o ya pasó), no se infiere nada.
 */
export function nextFixtureForClub(snapshot,team,asOf){
 const s=validateOfficialGoals(snapshot);
 if(!name(team))return null;
 const current=day(asOf)?asOf:new Date().toISOString().slice(0,10);
 // The snapshot has a date but no validated kickoff or live match status.
  // On that same day we cannot claim the fixture is still upcoming; fail closed.
  const next=(s.fixtures||[s.next]).find(f=>[club(f.home),club(f.away)].includes(club(team)));
  return next && next.date>current ? next : null;
}
export function goalBin(g){return Math.min(5,Math.floor((g.minute-1)/15))}
export function clubGoalSummary(snapshot,team){
 const s=validateOfficialGoals(snapshot),t=club(team);
 const matches=s.matches.filter(m=>[club(m.home),club(m.away)].includes(t)).sort((a,b)=>a.date.localeCompare(b.date));
 if(!matches.length)return null;
 const bins=BINS.map(label=>({label,for:0,against:0})),scorers=new Map();
 let wins=0,draws=0,losses=0,gf=0,ga=0,ownGoals=0,firstScored=0,firstConceded=0,noGoals=0;
 for(const m of matches){
  const side=club(m.home)===t?"home":"away",f=side==="home"?m.homeGoals:m.awayGoals,a=side==="home"?m.awayGoals:m.homeGoals;
  gf+=f;ga+=a;if(f>a)wins++;else if(f===a)draws++;else losses++;
  if(!m.goals.length)noGoals++;else if(m.goals[0].side===side)firstScored++;else firstConceded++;
  for(const g of m.goals){
   const b=bins[goalBin(g)];
   if(g.side===side){b.for++;if(g.ownGoal)ownGoals++;else scorers.set(g.scorer,(scorers.get(g.scorer)||0)+1)}
   else b.against++;
  }
 }
 return {team:t,matches,wins,draws,losses,points:3*wins+draws,gf,ga,bins,ownGoals,firstScored,firstConceded,noGoals,scorers:[...scorers].map(([name,goals])=>({name,goals})).sort((a,b)=>b.goals-a.goals||a.name.localeCompare(b.name))};
}
export function reconcileGoalArchive(archive,snapshot){
 const s=validateOfficialGoals(snapshot);
 if(archive?.schema!=="fa360.league-v1"||archive.competition!==LEAGUE||archive.season!==SEASON||!Array.isArray(archive.matches))throw Error("Archivo de marcadores de otro ámbito.");
 const map=new Map(),ids=new Set();
 for(const m of archive.matches){
  if(m.league!==LEAGUE||m.season!==SEASON||!day(m.date)||!name(m.home)||!name(m.away)||club(m.home)===club(m.away)||!int(m.home_goals)||!int(m.away_goals))throw Error("Marcador de archivo no válido.");
  if(m.date>s.checkedOn)continue;
  const k=key(m.date,m.home,m.away);
  if(map.has(k)||m.id&&ids.has(m.id))throw Error("Marcador de archivo duplicado.");
  if(m.id)ids.add(m.id);
  map.set(k,{date:m.date,home:club(m.home),away:club(m.away),homeGoals:m.home_goals,awayGoals:m.away_goals,origin:"archive",officialId:null});
 }
 const archived=map.size,conflicts=[],matched=[],added=[];
 for(const m of s.matches){
  const k=key(m.date,m.home,m.away),a=map.get(k);
  if(a&&(a.homeGoals!==m.homeGoals||a.awayGoals!==m.awayGoals)){conflicts.push({date:m.date,home:m.home,away:m.away,officialId:m.id});continue}
  if(a)matched.push(m.id);else added.push(m.id);
  map.set(k,{date:m.date,home:club(m.home),away:club(m.away),homeGoals:m.homeGoals,awayGoals:m.awayGoals,origin:a?"archive+official":"official",officialId:m.id,source:m.source});
 }
 // Discrepancies block any merged total. Never overwrite the archive.
 return {archived,matched,added,conflicts,total:conflicts.length?null:map.size,rows:conflicts.length?null:[...map.values()],cut:s.checkedOn,archiveUpdatedAt:archive.updated_at||null};
}
export function referenceMatches(summary,reference){
 if(!summary||!reference||summary.team!==reference.club||!["played","wins","draws","losses","goalsFor","goalsAgainst","points"].every(k=>int(reference[k])))return false;
 return summary.matches.length===reference.played&&summary.wins===reference.wins&&summary.draws===reference.draws&&summary.losses===reference.losses&&summary.gf===reference.goalsFor&&summary.ga===reference.goalsAgainst&&summary.points===reference.points;
}
