// MG Indian Super League, 2026/27. Official broadcast IDs, not downloaded media.
export const broadcasts={
 194639:"8VoKMQAmAbo",194641:"DdsyDa5Tils",194647:"UN8rjv2Azyw",194658:"b8JRpEc1BUc",
 194669:"mqe2MK5Flw0",194673:"zaCl5zbZmfc",194675:"sZXF1bHiSnY",194676:"ybWT1gaPtJw",
 194677:"dQ6H61GRvTI",194678:"PijlGBF_zV4",194680:"Xf6exBSRGvw",194681:"briFPwg1lTA",
 194682:"UBD9EnaK9jE",194683:"wtxmWOcBcDo",194684:"BFg89hcudy4",194685:"qg-2RG0C8Ck",194686:"tdUFnS9v_ws"
};
export const kinds={FromCorner:"Córner",ThrowInSetPiece:"Saque de banda",FreeKick:"Falta directa",SetPiece:"Otra ABP",Penalty:"Penalti"};
// Cue times in the English YouTube transcripts, checked 2026-12-17.
// These are viewing windows around commentary, never frame-verified edits.
export const windows={
 194639:{s_3yY9Pp:[2810,2840]},
 194669:{s_2K2FGk:[1483,1509],s_1gn7AT:[2610,2638],s_2PeLTy:[3199,3228],s_3KixQo:[3368,3397],s_3fQrOP:[5230,5259],s_37QGgf:[6288,6317]},
 194675:{s_3p7Ckk:[5736,5766],s_3pi9ti:[6476,6506]},
 194685:{s_3L8BSr:[2806,2836],s_4f1kmQ:[3519,3549],s_1oz3Xj:[6594,6621],s_10lkik:[6653,6682],
 s_1Dl1tZ:[6880,6909],s_2JFZT3:[7581,7610],s_3EWtsW:[7645,7675],s_3GYXLV:[8333,8362],s_4Iouip:[8468,8498]}
};
// No shot or match minute attributed to these independently narrated restarts.
const restarts=[
 ["194675","506","ThrowInSetPiece",2585,2607,"Saque de banda de Mumbai"],
 ["194675","506","FromCorner",2625,2653,"Córner de Mumbai y falta en el área"],
 ["194675","496","FromCorner",3717,3747,"Córner de Goa despejado"]
];
export function actions(matches,team,kind="",side=""){
 const out=[];
 for(const m of matches){
  if(![m.home.id,m.away.id].includes(team))continue;
  const add=(shot,times)=>{
   const direction=shot.teamId===team?"for":"against";
   if(!Object.hasOwn(kinds,shot.situation)||kind&&kind!==shot.situation||side&&side!==direction)return;
   out.push({...shot,match:m,side:direction,key:m.id+"-"+shot.id,video: broadcasts[m.id],times});
  };
  for(const s of m.shots||[])add(s,windows[m.id]?.[s.id]);
  for(const [id,teamId,situation,start,end,description] of restarts)
   if(id===m.id)add({teamId,situation,id:"cue"+start,description},[start,end]);
 }
 return out;
}
export function playlist(rows){
 return rows.filter(r=>r.video&&r.times).sort((a,b)=>a.match.date.localeCompare(b.match.date)||a.times[0]-b.times[0]);
}
export function link(r){
 return "https://www.youtube.com/watch?v="+r.video+(r.times?"&t="+r.times[0]+"s":"");
}
