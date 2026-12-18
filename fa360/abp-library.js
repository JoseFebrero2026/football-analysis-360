// MG Indian Super League, 2026/27. Official broadcast IDs, not downloaded media.
export const broadcasts={
 194634:"gDI508P5F3g",
 194636:"wsysXETXWxA",
 194637:"ug5A-PvAtuE",
 194638:"r7fCiGAMU3w",
 194640:"tKhQ8hzCMxE",
 194644:"fp_7X3VWIuA",
 194645:"WvHLJt16eyE",
 194646:"WSGHeZmbNds",
 194648:"tadc1bC4AGE",
 194650:"tN69WAzTwJI",
 194652:"dNbGWuWcG5Y",
 194653:"raS61rqsQQI",
 194654:"nZ8rESpcRTU",
 194655:"gWexbVfNmFo",
 194657:"tYRs4yoQGpo",
 194660:"iQEyDUAbJUA",
 194661:"TXFuTctMNss",
 194662:"xVLnRfZ2Mh0",
 194663:"QT3j7GEOoFk",
 194664:"oUfIZcRyKBw",
 194666:"WCpIrGN_dxs",
 194667:"76Xm55SAFj4",
 194668:"POSwbb7cqEE",
 194670:"Dz8xmnFSQJs",
 194671:"xwF77FCduk4",
 194672:"5axKMopyqOw",
 194674:"rU8gyfRF1ig",
 "IND_1_super-league_25d0456c2c38f4294fb1":"KVUAljrrIPs",
 "IND_1_super-league_7b05fe823a9b9bc4bf7b":"UwwIxk0DsfU",
 194635:"cEK6dPHN9LQ",194651:"Ay1gYmJoFMk",194656:"k178PJ6DfII",
 194659:"Pk5JUphLm5o",194665:"KDvN0-x_IeM",194679:"JTWVWk4gnXU",
 194642:"0XReoY9GNr4",194643:"b4Xo33p3SXo",194649:"FgVvdqYDmW4",
 194639:"8VoKMQAmAbo",194641:"DdsyDa5Tils",194647:"tTd6cg2yZ78",194658:"b8JRpEc1BUc",
 194669:"mqe2MK5Flw0",194673:"zaCl5zbZmfc",194675:"sZXF1bHiSnY",194676:"ybWT1gaPtJw",
 194677:"dQ6H61GRvTI",194678:"PijlGBF_zV4",194680:"Xf6exBSRGvw",194681:"briFPwg1lTA",
 194682:"UBD9EnaK9jE",194683:"wtxmWOcBcDo",194684:"BFg89hcudy4",194685:"qg-2RG0C8Ck",194686:"tdUFnS9v_ws"
};
export const kinds={FromCorner:"Córner",ThrowInSetPiece:"Saque de banda",FreeKick:"Falta directa",SetPiece:"Otra ABP",Penalty:"Penalti"};
// Cue times in the English YouTube transcripts, checked 2026-12-17.
// These are viewing windows around commentary, never frame-verified edits.
// Second value is a commentary cue near the finish, not a measured contact time.
export function cut(start,cue){
 if(!Number.isFinite(start)||start<0||!Number.isFinite(cue)||cue<start||cue>=start+30)throw Error("Intervalo ABP inválido");
 return [start,Math.min(start+30,cue+8)];
}
export const windows={
 // English commentary, 10–14 December. Multiple attempts after the same
 // restart share one interval. The opening goal of 194682 is at 9′ in the ISL feed.
 194681:{s_393jRR:cut(4055,4075),s_2E91ph:cut(6535,6554),s_1VSGjU:cut(6671,6689)},
 194682:{s_2QrFDY:cut(1425,1444),s_43qkwX:cut(2739,2760)},
 194683:{s_37lbYj:cut(3744,3762),s_3Ia7WE:cut(5750,5766),s_2vdvI4:cut(5960,5977),s_3jqggR:cut(5986,6008),s_0R2tKu:cut(7246,7264)},
 194684:{s_27bfDG:cut(2497,2516),s_0HAW4U:cut(2770,2789),s_2mQQLd:cut(5821,5840),s_0OHYcs:cut(6709,6730)},
 // Official English replay clocks, cross-checked against the separate Hindi
 // broadcasts wSlqW9VBdec, U1_pCu910Ps and B_2U_UrRayI (clock offsets differ).
 194635:{s_46NMgw:cut(1778,1795),s_4OmJrN:cut(1988,2005),s_2FBtE7:cut(7914,7931)},
 194651:{s_0xwYGR:cut(3312,3328),s_191fbi:cut(7809,7826),s_3Eidu2:cut(8311,8333)},
 194656:{s_2rRWHP:cut(5735,5753),s_4g42br:cut(7089,7106)},
 // One window for both Embalo attempts from the same restart.
 194659:{s_0oLQ5l:cut(8796,8814),s_0ZfOmg:cut(3180,3200),s_1V8FQL:cut(8080,8098)},
 194665:{s_3Fr6DT:cut(2981,2998),s_2g8kss:cut(5909,5930)},
 194679:{s_3wiVnh:cut(2969,2985),s_2JaVwl:cut(3793,3812)},
 194642:{s_1IFZdl:cut(1491,1506),s_1UkrMC:cut(3310,3329),s_1QUctn:cut(3394,3414)},
 // 18 Dec: horizontal English replay FgVvdqYDmW4, cross-checked against
 // _fsWOwZIdSg (Hindi). Do not reuse the vertical broadcast clock.
 // Two attempts follow Luna's delivery at 40′. Only the first starts a clip.
 194649:{s_28Hq6i:cut(1631,1647),s_0M7vM9:cut(2838,2856),
  s_4c2aDU:cut(3836,3852),s_1384x0:cut(6061,6078),s_05MNIX:cut(6836,6856)},
 194639:{s_3yY9Pp:cut(2810,2830),s_1XsBya:cut(6652,6671)},
 194641:{s_3XN6Ye:cut(6210,6228)},
 194658:{s_4WiIeg:cut(2176,2197),s_11H5rU:cut(2366,2384),s_0cgg4m:cut(2845,2864),s_3rVoEy:cut(7404,7424)},
 194673:{s_0pXglo:cut(1136,1155),s_0Dr48Q:cut(2499,2518),s_32eym7:cut(6480,6499)},
 194669:{s_2K2FGk:cut(1483,1496),s_1gn7AT:cut(2610,2629),s_2PeLTy:cut(3199,3210),s_3KixQo:cut(3368,3382),s_3fQrOP:cut(5230,5242),s_37QGgf:cut(6288,6301)},
 194675:{s_3p7Ckk:cut(5736,5753),s_3pi9ti:cut(6476,6494)},
 194686:{s_2i5Ae5:cut(6429,6450),s_17tGJH:cut(4526,4541)},
 194685:{s_3L8BSr:cut(2806,2820),s_4f1kmQ:cut(3519,3533),s_1oz3Xj:cut(6594,6613),s_10lkik:cut(6653,6667),
 s_1Dl1tZ:cut(6880,6892),s_2JFZT3:cut(7581,7598),s_3EWtsW:cut(7645,7660),s_3GYXLV:cut(8333,8354),s_4Iouip:cut(8468,8484)}
};
export function goalLabel(r){
 if(!r.goal&&!r.resultingOwnGoal)return "";
 return ((r.side==="for")!==Boolean(r.ownGoal))?"GOL A FAVOR":"GOL EN CONTRA";
}
// No inferred shot is added for independently narrated restarts.
const restarts=[
 ["194649","498","FromCorner",2263,2278,"14′ · Córner de Kerala · Adrián Luna"],
 ["194649","498","FromCorner",2359,2378,"16′ · Córner de Kerala · Adrián Luna"],
 ["194649","498","FromCorner",2535,2550,"19′ · Córner de Kerala · Adrián Luna"],
 ["194649","506","FromCorner",3540,3556,"35′ · Córner de Mumbai · Otormín"],
 ["194649","506","FromCorner",7834,7850,"88′ · Córner de Mumbai · Sergio Llamas"],
 // Mumbai City match 194684: Puipuia, Majcen shot on target, Puipuia.
 // English feed BFg89hcudy4 around 5861 s, Hindi feed PshbaHKFSnA around 3382 s.
 ["194684","506","FromCorner",5850,5869,"49′ · Segundo córner de Mumbai · Puipuia"],
 // The save and the rebound came after the second delivery.
 ["194686","498","FromCorner",6396,6413,"58′ · Primer córner de Kerala en este minuto"],
 // Other commentary references: NCtgjRNkH_M, MJysVtEtgSU, PshbaHKFSnA,
 // l82WipgdM3M and KE1X7o5UkGY. Clock values refer to the English broadcasts.
 ["194681","498","FromCorner",2388,2408,"9′ · Córner de Kerala"],
 ["194681","498","FromCorner",3530,3549,"28′ · Córner de Kerala"],
 ["194681","498","FromCorner",6587,6606,"60′ · 2.º · Córner de Kerala"],
 ["194681","3234","FromCorner",2848,2869,"16′ · Córner de Sporting Club Delhi"],
 ["194681","3234","FromCorner",4486,4505,"44′ · Córner de Sporting Club Delhi"],
 ["194681","3234","FromCorner",4762,4779,"45+3′ · Córner de Sporting Club Delhi"],
 ["194681","3234","FromCorner",6881,6899,"65′ · Córner de Sporting Club Delhi"],
 ["194681","3234","FromCorner",8347,8368,"90′ · Córner de Sporting Club Delhi"],
 ["194682","505","FromCorner",2410,2427,"26′ · Córner de Chennaiyin"],
 ["194682","505","FromCorner",5111,5128,"52′ · Córner de Chennaiyin"],
 ["194682","1101","FromCorner",3493,3509,"45′ · 1.º · Córner de Churchill Brothers"],
 ["194682","1101","FromCorner",3524,3542,"45′ · 2.º · Córner de Churchill Brothers"],
 ["194682","1101","FromCorner",3787,3804,"45+2′ · Córner de Churchill Brothers"],
 ["194682","1101","FromCorner",7327,7343,"90′ · 1.º · Córner de Churchill Brothers"],
 ["194682","1101","FromCorner",7353,7369,"90′ · 2.º · Córner de Churchill Brothers"],
 ["194683","504","FromCorner",5427,5445,"53′ · Córner de NorthEast United"],
 ["194683","504","FromCorner",5778,5793,"61′ · 2.º · Córner de NorthEast United"],
 ["194684","1102","FromCorner",2804,2821,"17′ · Córner de East Bengal"],
 ["194684","1102","FromCorner",8281,8301,"90′ · Córner de East Bengal"],
 ["194686","498","FromCorner",8712,8729,"90+6′ · Córner de Kerala"],
 ["194686","498","FromCorner",8738,8754,"90+7′ · Córner de Kerala"],
 ["IND_1_super-league_25d0456c2c38f4294fb1","505","FromCorner",2184,2205,"24′ · Córner de Chennaiyin"],
 ["IND_1_super-league_25d0456c2c38f4294fb1","2354","FromCorner",5179,5197,"56′ · Córner de Inter Kashi"],
 ["IND_1_super-league_25d0456c2c38f4294fb1","2354","FromCorner",6937,6957,"85′ · Córner de Inter Kashi"],
 ["IND_1_super-league_25d0456c2c38f4294fb1","2354","FromCorner",7008,7027,"86′ · Córner de Inter Kashi"],
 // 194658: trust the order of the deliveries, not the four simultaneous
 // timestamps reported by TotalCorner. One window per sequence of shots.
 ["194658","1874","FromCorner",884,903,"Primer córner de Mohun Bagan"],
 ["194658","1874","FromCorner",1889,1908,"Tercer córner de Mohun Bagan"],
 ["194658","1499","FromCorner",2076,2094,"Córner de Odisha · envío de Aburjania"],
 ["194658","1874","FromCorner",2283,2300,"Quinto córner de Mohun Bagan"],
 ["194658","1874","FromCorner",2876,2895,"Séptimo córner de Mohun Bagan"],
 ["194639","1252","FromCorner",7590,7609,"77′ · Córner de Punjab"],
 // Odisha, official English feeds. Hindi references for timing checks only:
 // 8kmThm0b6eY, hje20hljneQ, UN8rjv2Azyw, T-0rvUCsj1U, W143FoAIqSM, 9WLvmO7NagQ.
 ["194639","1252","FromCorner",3716,3737,"30′ · Córner de Punjab"],
 ["194639","1252","FromCorner",6515,6536,"59′ · Córner de Punjab"],
 ["194639","1499","FromCorner",6788,6806,"64′ · Córner de Odisha"],
 ["194639","1499","FromCorner",7813,7830,"81′ · 1.º · Córner de Odisha"],
 ["194639","1499","FromCorner",7839,7856,"81′ · 2.º · Córner de Odisha"],
 ["194641","2354","FromCorner",3458,3476,"26′ · Córner de Inter Kashi"],
 ["194641","2354","FromCorner",6386,6405,"59′ · Córner de Inter Kashi"],
 ["194641","2354","FromCorner",7751,7770,"82′ · Córner de Inter Kashi"],
 ["194641","1499","FromCorner",4223,4241,"39′ · Córner de Odisha"],
 ["194641","1499","FromCorner",4374,4391,"42′ · Córner de Odisha"],
 ["194641","1499","FromCorner",6180,6198,"56′ · 1.º · Córner de Odisha"],
 ["194641","1499","FromCorner",6599,6619,"63′ · Córner de Odisha"],
 ["194647","1499","FromCorner",1831,1849,"16′ · Córner de Odisha"],
 ["194647","1499","FromCorner",2141,2158,"21′ · Córner de Odisha"],
 ["194647","1499","FromCorner",3034,3046,"36′ · 1.º · Córner de Odisha"],
 ["194647","1499","FromCorner",3055,3070,"36′ · 2.º · Córner de Odisha"],
 ["194647","504","FromCorner",1208,1225,"5′ · Córner de NorthEast United"],
 ["194647","504","FromCorner",2327,2346,"24′ · Córner de NorthEast United"],
 ["194647","504","FromCorner",4910,4928,"48′ · Córner de NorthEast United"],
 ["194647","504","FromCorner",6721,6740,"78′ · Córner de NorthEast United"],
 ["194647","504","FromCorner",6756,6773,"79′ · Córner de NorthEast United"],
 ["194647","504","FromCorner",7711,7731,"90+5′ · Córner de NorthEast United"],
 ["194658","1874","FromCorner",1512,1533,"12′ · Córner de Mohun Bagan"],
 ["194658","1874","FromCorner",3045,3064,"37′ · Córner de Mohun Bagan"],
 ["194658","1874","FromCorner",5476,5494,"59′ · Córner de Mohun Bagan"],
 ["194658","1874","FromCorner",6242,6262,"71′ · Córner de Mohun Bagan"],
 ["194658","1499","FromCorner",3147,3165,"39′ · Córner de Odisha"],
 ["194658","1499","FromCorner",3181,3199,"40′ · Córner de Odisha"],
 ["194658","1499","FromCorner",5608,5626,"61′ · 1.º · Córner de Odisha"],
 ["194658","1499","FromCorner",5635,5653,"61′ · 2.º · Córner de Odisha"],
 ["194658","1499","FromCorner",6641,6660,"78′ · Córner de Odisha"],
 ["194673","1499","FromCorner",3206,3222,"38′ · Córner de Odisha"],
 ["194673","656","FromCorner",2705,2723,"29′ · Córner de Bengaluru"],
 ["194673","656","FromCorner",2740,2758,"30′ · Córner de Bengaluru"],
 ["194673","656","FromCorner",2970,2988,"34′ · Córner de Bengaluru"],
 ["194673","656","FromCorner",3631,3651,"45′ · Córner de Bengaluru"],
 ["194673","656","FromCorner",3818,3834,"45+3′ · Córner de Bengaluru"],
 ["194673","656","FromCorner",6716,6737,"78′ · Córner de Bengaluru"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","1499","FromCorner",1608,1626,"11′ · Córner de Odisha"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","1499","FromCorner",2917,2937,"32′ · Córner de Odisha"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","1499","FromCorner",3180,3198,"36′ · Córner de Odisha"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","1499","FromCorner",5085,5103,"51′ · Córner de Odisha"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","1499","FromCorner",7214,7234,"86′ · Córner de Odisha"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","1499","FromCorner",7346,7366,"88′ · Córner de Odisha"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","3234","FromCorner",1407,1423,"7′ · Córner de Sporting Club Delhi · Silbato previo al envío"],
 ["IND_1_super-league_7b05fe823a9b9bc4bf7b","3234","FromCorner",1731,1750,"12′ · Córner de Sporting Club Delhi"],
 // Goa: English broadcast times. Hindi replays a6F6jtV8zT4 and V-_NwBrYaUA
 // identify the two successive Kerala clearances and Churchill's eighth concession.
 ["194659","496","FromCorner",6646,6663,"61′ · Córner de Goa"],
 ["194659","496","FromCorner",7178,7195,"70′ · Córner de Goa"],
 ["194665","496","FromCorner",1538,1556,"3′ · Córner de Goa"],
 ["194665","496","FromCorner",7671,7688,"82′ · Córner de Goa"],
 ["194665","496","FromCorner",8207,8224,"90+1′ · Córner en corto de Goa"],
 ["194669","496","FromCorner",7286,7299,"88′ · Primer córner de Goa en este minuto"],
 ["194669","496","FromCorner",7309,7325,"88′ · Segundo córner de Goa en este minuto"],
 ["194679","496","FromCorner",7432,7453,"88′ · Córner en corto de Goa"],
 ["194685","496","FromCorner",7987,8005,"89′ · Córner de Goa"],
 // Separate launches at 59′. The commentary does not identify which produced
 // the Ortiz attempt. Do not assign that shot to either clip by inference.
 ["194635","496","FromCorner",2431,2449,"25′ · Córner de Goa"],
 ["194635","496","FromCorner",3639,3656,"45′ · Córner de Goa"],
 ["194635","496","FromCorner",4951,4968,"47′ · Córner de Goa"],
 ["194635","496","FromCorner",5494,5511,"56′ · Córner de Goa"],
 ["194635","496","FromCorner",5623,5642,"59′ · Primer córner de Goa en este minuto"],
 ["194635","496","FromCorner",5656,5677,"59′ · Segundo córner de Goa en este minuto"],
 ["194651","3234","FromCorner",3640,3660,"30′ · Córner de Sporting Club Delhi"],
 ["194651","3234","FromCorner",3895,3911,"34′ · Córner en corto de Sporting Club Delhi"],
 ["194651","3234","FromCorner",5824,5843,"46′ · Córner de Sporting Club Delhi"],
 ["194651","3234","FromCorner",5860,5876,"47′ · Córner de Sporting Club Delhi"],
 ["194651","496","FromCorner",7782,7799,"79′ · Córner de Goa"],
 ["194651","3234","FromCorner",8656,8675,"90+4′ · Córner de Sporting Club Delhi"],
 ["194656","2354","FromCorner",1455,1471,"10′ · Córner de Inter Kashi"],
 ["194656","2354","FromCorner",1827,1844,"16′ · Córner de Inter Kashi"],
 ["194656","496","FromCorner",2233,2250,"23′ · Córner de Goa"],
 ["194656","496","FromCorner",2677,2695,"30′ · Córner de Goa"],
 ["194656","496","FromCorner",5657,5675,"64′ · Córner de Goa"],
 ["194656","496","FromCorner",6208,6226,"73′ · Córner de Goa"],
 // English feed. Additional commentary checked in Hindi (Pg41sd6K0b8,
 // ih8UUSfLiq8, Fp03xDLay20). Different broadcast clocks.
 ["194665","504","FromCorner",1634,1652,"5′ · Córner de NorthEast United"],
 ["194665","504","FromCorner",3091,3109,"29′ · Córner de NorthEast United"],
 ["194665","504","FromCorner",3636,3655,"38′ · Córner de NorthEast United"],
 ["194665","504","FromCorner",6081,6099,"55′ · Córner de NorthEast United"],
 ["194665","504","FromCorner",6758,6774,"67′ · Córner de NorthEast United"],
 ["194675","506","FromCorner",2228,2245,"7′ · Córner de Mumbai"],
 ["194675","506","FromCorner",6986,7002,"67′ · Córner de Mumbai"],
 ["194675","506","FromCorner",7863,7884,"82′ · Córner de Mumbai"],
 ["194675","496","FromCorner",4285,4303,"41′ · Córner de Goa"],
 ["194679","1499","FromCorner",5766,5786,"61′ · Córner en corto de Odisha"],
 ["194679","1499","FromCorner",6402,6421,"71′ · Córner de Odisha tras el penalti"],
 ["194642","505","FromCorner",6172,6186,"69′ · Córner de Chennaiyin"],
 ["194642","505","FromCorner",6580,6594,"76′ · Córner de Chennaiyin"],
 ["194642","656","FromCorner",7306,7322,"88′ · Córner de Bengaluru"],
 ["194642","505","FromCorner",7589,7608,"90′ · Córner de Chennaiyin"],
 ["194643","1101","FromCorner",3858,3873,"34′ · Córner de Churchill Brothers"],
 ["194643","1101","FromCorner",6575,6589,"61′ · Córner de Churchill Brothers"],
 // Commentary landmarks in seconds of the official English feed, 17 Dec 2026.
 // The displayed match minute in these descriptions comes from the corner ledger.
 ["194685","1101","FromCorner",3392,3407,"33′ · Córner de Churchill Brothers"],
 ["194685","1101","FromCorner",4163,4178,"45′ · Córner de Churchill Brothers"],
 ["194685","496","FromCorner",7084,7100,"74′ · Córner de Goa"],
 ["194669","498","FromCorner",3509,3526,"42′ · Córner de Kerala"],
 ["194669","498","FromCorner",3668,3683,"45′ · Córner de Kerala"],
 ["194669","498","FromCorner",5355,5370,"56′ · Córner de Kerala"],
 ["194669","496","FromCorner",1615,1636,"11′ · Córner de Goa"],
 ["194669","496","FromCorner",4978,4994,"49′ · Córner de Goa"],
 ["194675","496","FromCorner",3773,3788,"32′ · Córner de Goa"],
 ["194686","1252","FromCorner",3008,3025,"19′ · Córner de Punjab"],
 ["194686","1252","FromCorner",3171,3183,"22′ · Córner de Punjab"],
 ["194686","498","FromCorner",3276,3290,"24′ · Córner de Kerala"],
 ["194675","506","ThrowInSetPiece",2585,2598,"Saque de banda de Mumbai"],
 ["194675","506","FromCorner",2625,2639,"13′ · Córner de Mumbai y falta en el área"],
 ["194675","496","FromCorner",3717,3728,"31′ · Córner de Goa despejado"]
];
export function actions(matches,team,kind="",side=""){
 const out=[];
 for(const m of matches){
  if(![m.home.id,m.away.id].includes(team))continue;
  const add=(shot,times)=>{
   const direction=shot.teamId===team?"for":"against";
   if(!Object.hasOwn(kinds,shot.situation)||kind&&kind!==shot.situation||side&&side!==direction)return;
   // ISL match 194641: Eze's header led to Chaudhari's own goal.
   // Preserve the shot outcome and attach the sequence outcome separately.
   const resultingOwnGoal=m.id==="194641"&&shot.id==="s_3XN6Ye"&&
    m.shots.some(s=>s.id==="s_0dgM0F"&&s.ownGoal&&s.goal&&s.teamId!==shot.teamId&&s.minute===shot.minute);
   out.push({...shot,resultingOwnGoal,match:m,side:direction,key:m.id+"-"+shot.id,video: broadcasts[m.id],times});
  };
  for(const s of m.shots||[])add(s,windows[m.id]?.[s.id]);
  for(const [id,teamId,situation,start,cue,description] of restarts)
   if(id===m.id)add({teamId,situation,id:"cue"+start,description},cut(start,cue));
 }
 return out;
}
export function playlist(rows){
 return rows.filter(r=>(r.local||r.video)&&r.times).sort((a,b)=>a.match.date.localeCompare(b.match.date)||a.times[0]-b.times[0]);
}
export function link(r){
 return "https://www.youtube.com/watch?v="+r.video+(r.times?"&t="+r.times[0]+"s":"");
}

// Match only a user-selected recording of the same broadcast. Never extrapolate
// from the game clock or substitute another fixture when a source is missing.
export function recordingCuts(match,offset,duration){
 if(!Number.isSafeInteger(offset)||!Number.isFinite(duration)||duration<=0)throw Error("Comprueba la duración del archivo y la diferencia de tiempo.");
 const cuts=new Map();
 for(const row of actions([match],match.home.id)){
  if(!row.times)continue;
  const [start,end]=row.times.map(t=>t+offset);
  if(start<0||end>duration||end<=start||end-start>30)throw Error("Los tiempos no encajan en el archivo. Comprueba el partido y la diferencia en segundos.");
  cuts.set(row.key,[start,end]);
 }
 if(!cuts.size)throw Error("No hay tiempos de referencia para este partido.");
 return cuts;
}
