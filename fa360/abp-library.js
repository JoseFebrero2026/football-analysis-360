// MG Indian Super League, 2026/27. Official broadcast IDs, not downloaded media.
export const broadcasts={
 "IND_1_super-league_3a9fc810405b0ac899ef":"SxeRmJxI30c",
 "IND_1_super-league_377a1af9f62427b4eda8":"MTG0nBl4shk","IND_1_super-league_8a38b2e8562b367b8387":"v5Md055MEQo",
 "IND_1_super-league_bcec4f584b4bb143bdd8":"A-s9HrFOYUg",
 "IND_1_super-league_ff1a7d04921efd0f2628":"X4_IUjmxNNQ",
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
// Cue times in the English YouTube transcripts, reviewed through 2026-12-21.
// These are viewing windows around commentary, never frame-verified edits.
// Second value is a commentary cue near the finish, not a measured contact time.
export function cut(start,cue){
 if(!Number.isFinite(start)||start<0||!Number.isFinite(cue)||cue<start||cue>=start+30)throw Error("Intervalo ABP inválido");
 return [start,Math.min(start+30,cue+8)];
}
export const windows={
 194657:{s_2id0Wc:cut(3245,3263)},
 // ISL 18 Dec · broadcast commentary cues matched to shot IDs. One window per restart.
 194634:{s_2TYyYN:cut(7723,7741),s_0ygcGW:cut(3593,3610),s_0AehWn:cut(4380,4397),s_2iZh27:cut(8293,8314)},
 194636:{s_12ecSF:cut(6829,6844),s_1moxTi:cut(7774,7791),s_2RoBeM:cut(4079,4096)},
 194637:{s_2kF9ui:cut(1226,1244),s_1e2yKw:cut(5122,5139),s_0Gsdk0:cut(7402,7419)},
 194638:{s_17ebAl:cut(7885,7902),s_2fOFFC:cut(4806,4821),s_1eKLqV:cut(3873,3888),s_2shxH0:cut(2322,2337),s_3L0EbW:cut(6935,6952),s_2O7c4g:cut(7638,7655)},
 194640:{s_2KFBHQ:cut(2434,2452),s_18JiqI:cut(2255,2272),s_4anfhR:cut(8082,8099)},
 194644:{s_19Mitn:cut(3139,3156),s_3TiAGF:cut(5162,5179),s_1kfE9r:cut(6468,6485),s_1iuTfn:cut(1208,1225)},
 194645:{s_45EIA5:cut(7967,7982),s_1PWwAG:cut(7583,7598),s_2deLZ9:cut(7172,7187),s_11TGIh:cut(6130,6145),s_0UU4Qa:cut(1924,1941),s_0ROaG0:cut(6620,6637)},
 194646:{s_2QHPqH:cut(3179,3196)},
 194648:{s_1Y1epS:cut(1978,1995),s_09eGrx:cut(3574,3591),s_2OCR0r:cut(2647,2664),s_2ZnFke:cut(6422,6439)},
 194650:{s_3vh3SS:cut(6496,6510),s_1bI7Xc:cut(2486,2503)},
 194652:{s_1iGjZx:cut(7124,7139),s_1ub41W:cut(2697,2714),s_3wHESN:cut(7706,7723)},
 194653:{s_26UnLq:cut(6404,6419),s_18zKCW:cut(6103,6118),s_2XMYvF:cut(3582,3601),s_3wHTzb:cut(2132,2149),s_01juE7:cut(5152,5169),s_4HmCzx:cut(1777,1794),s_4UtPR3:cut(5292,5309)},
 194654:{s_4REJaN:cut(8050,8065),s_0TnPMw:cut(8015,8027),s_0cmL1U:cut(6934,6949),s_4R2ezx:cut(3177,3192),s_0itBci:cut(2834,2851),s_3RG6Y8:cut(6615,6632)},
 194655:{s_29W5sM:cut(6071,6088),s_3ZUsBG:cut(7331,7348),s_46O8p8:cut(5835,5852),s_1UcXII:cut(6822,6839)},
 // Chhikara's late header, Fernandes after a short restart and the aerial duel
 // before the next East Bengal delivery. The event feed supplies shot identity.
 194660:{s_2K2VW4:cut(7439,7463),s_36Szio:cut(2326,2344),s_2dtz4V:cut(2024,2041),s_3CTwvZ:cut(5203,5220)},
 194661:{s_3IscLj:cut(2627,2645),s_22TQpi:cut(6792,6809),s_3OEWdu:cut(6605,6622),s_4IyWo3:cut(3180,3197),s_34YK0S:cut(1766,1783),s_3WNqoz:cut(2601,2618)},
 194662:{s_43KvaY:cut(3869,3884),s_1Z6B0V:cut(3030,3050),s_125udn:cut(2341,2358),s_22ZzWs:cut(3524,3541),s_0daX5f:cut(6413,6430),s_3UIFOE:cut(7070,7087),s_2vgh4y:cut(3663,3680)},
 194663:{s_42rlRX:cut(2195,2212),s_32fZTA:cut(6513,6530),s_2Yu2IY:cut(5403,5420)},
 194664:{s_0tRpVE:cut(4321,4338)},
 194666:{s_1j09AE:cut(3618,3642),s_3Kxl2S:cut(6667,6684),s_4FC9Gu:cut(8220,8237)},
 194667:{s_3dwEiZ:cut(6124,6139),s_4EF3sa:cut(6021,6036),s_4PBORO:cut(2242,2257),s_0FBJhE:cut(2082,2097),s_0jQFCh:cut(2899,2916),s_4e1We2:cut(1052,1069)},
 194668:{s_0A0jbf:cut(3694,3711)},
 194670:{s_2rh1uf:cut(7924,7939),s_08Q3xQ:cut(6895,6910),s_2LTvmN:cut(5483,5498),s_2oduqG:cut(3001,3016),s_4N4NEl:cut(7692,7709),s_0zjsMx:cut(5707,5724)},
 194671:{s_3CnE6K:cut(2937,2955),s_37KIjH:cut(1572,1589),s_0AYqSC:cut(2482,2499),s_4Wz3G4:cut(5985,6002),s_3RWCiC:cut(7010,7027)},
 // NorthEast–Punjab: the English commentary follows the ball. Hindi
 // (m6rWnGAeT6U) identifies the short corner, Gogoi's free kick at 7193
 // and Suhail at 7665. Only English clocks are used for these windows.
 194672:{s_0t3Uk5:cut(2039,2059),s_1pJSG9:cut(7187,7205),s_2z0ezf:cut(2831,2848),s_17sh6x:cut(6822,6837),s_2aNJAs:cut(6438,6453),s_4WgV85:cut(6047,6064),s_1uFwAX:cut(7657,7676)},
 194674:{s_4CDdo3:cut(6697,6722),s_1FkrKB:cut(7027,7044),s_4845qe:cut(6153,6170),s_0WAqKB:cut(6118,6135),s_4YzcaU:cut(8363,8380),s_1JlVeP:cut(2596,2613),s_2ieJYC:cut(3306,3323)},
 194676:{s_04JVvS:cut(7696,7713),s_0TPfP2:cut(7485,7502)},
 194677:{s_0lhWPX:cut(1371,1381),s_4cPjb9:cut(3125,3142),s_1f6IJK:cut(5888,5905),s_01ifc0:cut(7400,7417)},
 194678:{s_15UJb1:cut(1243,1260),s_1jP0ZL:cut(3442,3459)},
 194680:{s_1oTw4C:cut(2277,2292),s_3qRDgB:cut(3431,3448),s_0Kw39o:cut(7694,7711)},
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
 // 21 Dec · TXFuTctMNss, 45:07 announces the 23′ corner, defence at 45:33.
 ["194661","1102","FromCorner",2704,2726,"23′ · Córner de East Bengal FC"],
 // 20/12 · Estimated from English commentary and match event logs.
 ["IND_1_super-league_377a1af9f62427b4eda8","3234","FromCorner",2741,2758,"30′ · Córner de Sporting Club Delhi"],
 ["IND_1_super-league_377a1af9f62427b4eda8","3234","FromCorner",6653,6670,"76′ · Córner de Sporting Club Delhi"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","FromCorner",3612,3629,"44′ · Córner de Churchill Brothers SC"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","FromCorner",5201,5218,"52′ · Córner de Churchill Brothers SC"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","FromCorner",6165,6182,"68′ · Córner de Churchill Brothers SC"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","FromCorner",6904,6921,"80′ · Córner de Churchill Brothers SC"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","FromCorner",7017,7034,"82′ · Córner de Churchill Brothers SC"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","FromCorner",7238,7255,"86′ · Córner de Churchill Brothers SC"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","FromCorner",7306,7323,"87′ · Córner de Churchill Brothers SC"],
 ["IND_1_super-league_377a1af9f62427b4eda8","1101","Penalty",7853,7870,"90+6′ · Penalti de Sebastián Gutiérrez",true],
 ["IND_1_super-league_8a38b2e8562b367b8387","1499","FromCorner",1076,1093,"5′ · Córner de Odisha FC"],
 ["IND_1_super-league_8a38b2e8562b367b8387","1499","FromCorner",2290,2307,"25′ · Córner de Odisha FC"],
 ["IND_1_super-league_8a38b2e8562b367b8387","1499","FromCorner",3443,3460,"44′ · Córner de Odisha FC"],
 ["IND_1_super-league_8a38b2e8562b367b8387","1499","FromCorner",5020,5037,"54′ · Córner de Odisha FC"],
 // Hindi replay Wn2-CTzre8A (5718) distinguishes Green's clearance from Eze's header.
 // Times below use the English replay v5Md055MEQo, not the Hindi clock.
 ["IND_1_super-league_8a38b2e8562b367b8387","1499","FromCorner",5705,5721,"65′ · Córner de Odisha FC · Despeje de André Green"],
 ["IND_1_super-league_8a38b2e8562b367b8387","1499","FromCorner",5729,5743,"66′ · Córner de Odisha FC · Remate de Stephen Eze"],
 ["IND_1_super-league_8a38b2e8562b367b8387","498","FromCorner",2173,2190,"23′ · Córner de Kerala Blasters FC"],
 ["IND_1_super-league_8a38b2e8562b367b8387","498","FromCorner",4632,4649,"48′ · Córner de Kerala Blasters FC"],
 ["IND_1_super-league_8a38b2e8562b367b8387","498","FromCorner",6844,6861,"84′ · Córner de Kerala Blasters FC"],
 ["IND_1_super-league_8a38b2e8562b367b8387","498","FromCorner",7011,7028,"87′ · Córner de Kerala Blasters FC"],
 ["IND_1_super-league_8a38b2e8562b367b8387","498","FromCorner",7306,7323,"90+2′ · Córner de Kerala Blasters FC"],
 ["194674","1252","FromCorner",4169,4186,"44′ · Córner de Punjab FC"],
 ["194671","505","FromCorner",5340,5357,"55′ · Córner de Chennaiyin FC"],
 ["194671","505","FromCorner",5670,5687,"60′ · Córner de Chennaiyin FC"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",6700,6717,"66′ · Córner de Mumbai City FC"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",7863,7880,"87′ · Córner de Bengaluru FC"],
 // 20 Dec · English commentary. Independent deliveries, no inferred shot.
 ["194640","1874","FromCorner",5978,5995,"51′ · Córner de Mohun Bagan · Dražić"],
 ["194642","505","FromCorner",3194,3213,"38′ · Córner de Chennaiyin"],
 ["194646","1102","FromCorner",8635,8654,"90+5′ · Córner de East Bengal"],
 ["194648","1101","FromCorner",6565,6586,"60′ · Segundo envío de Churchill Brothers"],
 ["194653","498","FromCorner",5832,5850,"62′ · Córner de Kerala · James Bolton"],
 ["194655","3234","FromCorner",4628,4647,"45+1′ · Córner de Sporting Club Delhi"],
 ["194655","3234","FromCorner",6610,6629,"61′ · Córner de Sporting Club Delhi"],
 ["194663","506","FromCorner",3499,3518,"39′ · Córner de Mumbai City"],
 ["194664","505","FromCorner",5937,5952,"49′ · Córner de Chennaiyin FC"],
 ["194664","505","FromCorner",6072,6090,"52′ · Córner de Chennaiyin"],
 ["194666","1874","FromCorner",4499,4518,"44′ · Córner de Mohun Bagan"],
 ["194668","2354","FromCorner",7061,7079,"81′ · Córner de Inter Kashi · Panicker"],
 ["194678","505","FromCorner",1080,1099,"4′ · Córner de Chennaiyin previo al contraataque"],
 ["194678","505","FromCorner",6933,6952,"81′ · Córner de Chennaiyin"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",3308,3324,"26′ · Córner de Mohun Bagan · Dražić"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",7394,7414,"79′ · Córner de Bengaluru · Williams"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",8332,8351,"90+4′ · Córner de Bengaluru · Martínez"],
 // ISL 20 Dec · English replay commentary, 17 Dec fixtures. Estimated intervals.
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",3114,3132,"23′ · Mumbai"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",3977,3997,"37′ · Mumbai"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",6145,6165,"57′ · Mumbai"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",3339,3358,"27′ · Mohun Bagan"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",3716,3732,"33′ · Mohun Bagan"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",8549,8570,"90+7′ · Mohun Bagan"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",2564,2583,"19′ · Bengaluru"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",6224,6243,"60′ · Bengaluru"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",6276,6296,"61′ · Bengaluru"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",7770,7789,"86′ · Bengaluru"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",7814,7835,"86′ · Bengaluru"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","1102","FromCorner",4411,4431,"45+4′ · East Bengal"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","1102","FromCorner",7516,7536,"82′ · East Bengal"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FreeKick",1921,1941,"Mumbai · Disparo a puerta"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FreeKick",3688,3707,"Mohun Bagan · Disparo directo"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FreeKick",7584,7603,"Mohun Bagan · Disparo a la barrera"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","SetPiece",8262,8283,"Bengaluru · Centro de Martínez"],
 // ISL 19 Dec · broadcast cues. Keep disputed minutes separate from the event feed.
 ["194636","2354","FromCorner",3364,3379,"23′ · Córner de Inter Kashi"],
 ["194636","2354","FromCorner",3496,3511,"25′ · Córner de Inter Kashi"],
 ["194637","1101","FromCorner",1935,1950,"21′ · Córner de Churchill Brothers SC"],
 ["194645","506","FromCorner",3296,3311,"27′ · Córner de Mumbai City FC"],
 ["194645","1252","FromCorner",6238,6253,"58′ · Córner de Punjab FC"],
 ["194645","1252","FromCorner",8346,8361,"90+3′ · Córner de Punjab FC"],
 ["194653","505","FromCorner",3235,3250,"Córner de Chennaiyin FC · minuto en revisión"],
 ["194653","505","FromCorner",3515,3530,"Córner de Chennaiyin FC · minuto en revisión"],
 ["194672","504","FromCorner",7226,7243,"73′ · Córner corto de NorthEast · salida de Arshdeep"],
 ["194672","504","FromCorner",7264,7282,"74′ · NorthEast · combinación con Moyano"],
 // One delivery, two attempts in the feed. Do not assign either as first touch.
 ["194672","1252","FromCorner",8008,8029,"86′ · Córner de Punjab · disputa en el área"],
 ["194677","1101","FromCorner",2659,2674,"28′ · Córner de Churchill Brothers SC"],
 ["194677","498","FromCorner",3538,3553,"44′ · Córner de Kerala Blasters FC"],
 ["194677","1101","FromCorner",4877,4892,"47′ · Córner de Churchill Brothers SC"],
 ["194677","1101","FromCorner",7149,7164,"84′ · Córner de Churchill Brothers SC"],
 ["194680","656","FromCorner",1788,1803,"7′ · Córner de Bengaluru FC"],
 ["194680","1874","FromCorner",2649,2664,"21′ · Córner de Mohun Bagan Super Giant"],
 ["194680","1874","FromCorner",6967,6982,"74′ · Córner de Mohun Bagan Super Giant"],
 ["194680","1874","FromCorner",7047,7062,"75′ · Córner de Mohun Bagan Super Giant"],
 // ISL 19 Dec · timings from broadcast commentary, cross-checked against corner log.
 ["194638","1874","FromCorner",2191,2206,"5′ · Córner de Mohun Bagan Super Giant"],
 ["194638","1874","FromCorner",3329,3344,"24′ · Córner de Mohun Bagan Super Giant"],
 ["194638","504","FromCorner",3611,3626,"28′ · Córner de NorthEast United FC"],
 ["194650","1874","FromCorner",2512,2529,"13′ · Córner de Mohun Bagan Super Giant"],
 ["194650","505","FromCorner",3385,3400,"25′ · Córner de Chennaiyin FC"],
 ["194650","505","FromCorner",4350,4365,"42′ · Córner de Chennaiyin FC"],
 ["194650","505","FromCorner",5948,5963,"50′ · Córner de Chennaiyin FC"],
 ["194650","1874","FromCorner",6822,6837,"65′ · Córner de Mohun Bagan Super Giant"],
 ["194650","1874","FromCorner",7065,7074,"69′ · Córner de Mohun Bagan Super Giant · Primero"],
 ["194650","1874","FromCorner",7082,7093,"69′ · Córner de Mohun Bagan Super Giant · Segundo"],
 ["194650","505","FromCorner",8583,8598,"90+4′ · Córner de Chennaiyin FC"],
 ["194650","505","FromCorner",8610,8625,"90+5′ · Córner de Chennaiyin FC"],
 ["194652","656","FromCorner",3006,3021,"19′ · Córner de Bengaluru FC"],
 ["194652","656","FromCorner",4132,4147,"38′ · Córner de Bengaluru FC"],
 ["194652","656","FromCorner",4602,4617,"45+1′ · Córner de Bengaluru FC"],
 ["194652","656","FromCorner",4694,4709,"45+2′ · Córner de Bengaluru FC"],
 ["194654","1252","FromCorner",1993,2008,"8′ · Córner de Punjab FC"],
 ["194654","1252","FromCorner",6834,6849,"66′ · Córner de Punjab FC"],
 ["194654","1874","FromCorner",7292,7307,"74′ · Córner de Mohun Bagan Super Giant"],
 ["194654","1874","FromCorner",7835,7850,"83′ · Córner de Mohun Bagan Super Giant"],
 ["194654","1874","FromCorner",7994,8007,"86′ · Córner de Mohun Bagan Super Giant"],
 ["194654","1252","FromCorner",8490,8505,"90+4′ · Córner de Punjab FC"],
 ["194654","1252","FromCorner",8638,8653,"90+6′ · Córner de Punjab FC"],
 ["194662","1102","FromCorner",4091,4106,"38′ · Córner de East Bengal FC · Primero"],
 ["194662","1102","FromCorner",4119,4134,"38′ · Córner de East Bengal FC · Segundo"],
 ["194662","3234","FromCorner",5974,5989,"49′ · Córner de Sporting Club Delhi"],
 ["194662","1102","FromCorner",7627,7642,"76′ · Córner de East Bengal FC"],
 ["194667","3234","FromCorner",1639,1654,"12′ · Córner de Sporting Club Delhi"],
 ["194667","3234","FromCorner",1687,1702,"13′ · Córner de Sporting Club Delhi"],
 ["194667","3234","FromCorner",5856,5871,"65′ · Córner de Sporting Club Delhi"],
 ["194670","1874","FromCorner",3581,3596,"33′ · Córner de Mohun Bagan Super Giant"],
 ["194670","1102","FromCorner",5458,5473,"47′ · Córner de East Bengal FC"],
 ["194670","1874","FromCorner",6468,6483,"64′ · Córner de Mohun Bagan Super Giant"],
 // 19 Dec · ISL commentary aligned with the corner ledger. Times are approximate.
 ["194637","1101","FromCorner",3477,3494,"45+2′ · Córner de Churchill Brothers SC"],
 ["194637","506","FromCorner",2444,2461,"29′ · Córner de Mumbai City FC"],
 ["194637","506","FromCorner",6535,6552,"80′ · Córner de Mumbai City FC"],
 // Mumbai City match centre 194637, elapsed 80' · second corner before Jordan's foul.
 ["194637","506","FromCorner",6592,6610,"81′ · Córner de Mumbai City FC · Falta de Jordan"],
 ["194637","506","FromCorner",7289,7306,"90+2′ · Córner de Mumbai City FC"],
 ["194637","506","FromCorner",7504,7521,"90+6′ · Córner de Mumbai City FC"],
 ["194644","498","FromCorner",1418,1435,"9′ · Córner de Kerala Blasters FC"],
 ["194644","498","FromCorner",1594,1611,"12′ · Córner de Kerala Blasters FC"],
 ["194644","498","FromCorner",1645,1662,"13′ · Córner de Kerala Blasters FC"],
 ["194644","504","FromCorner",4941,4958,"47′ · Córner de NorthEast United FC"],
 ["194644","504","FromCorner",6613,6630,"75′ · Córner de NorthEast United FC"],
 ["194644","504","FromCorner",7282,7299,"86′ · Córner de NorthEast United FC · Primero"],
 ["194644","504","FromCorner",7325,7342,"86′ · Córner de NorthEast United FC · Segundo"],
 ["194661","1102","FromCorner",2158,2175,"14′ · Córner de East Bengal FC"],
 ["194661","505","FromCorner",2350,2367,"17′ · Córner de Chennaiyin FC"],
 ["194661","1102","FromCorner",4225,4242,"45+3′ · Córner de East Bengal FC"],
 ["194661","1102","FromCorner",6667,6684,"70′ · Córner de East Bengal FC"],
 ["194661","1102","FromCorner",7077,7094,"77′ · Córner de East Bengal FC"],
 ["194661","1102","FromCorner",7131,7148,"78′ · Córner de East Bengal FC"],
 ["194661","505","FromCorner",7384,7401,"82′ · Córner de Chennaiyin FC"],
 ["194674","1102","FromCorner",1941,1958,"6′ · Córner de East Bengal FC"],
 ["194674","1102","FromCorner",1966,1981,"7′ · Córner de East Bengal FC"],
 ["194674","1102","FromCorner",2120,2137,"9′ · Córner de East Bengal FC"],
 ["194674","1102","FromCorner",2508,2525,"16′ · Córner de East Bengal FC"],
 ["194674","1102","FromCorner",2625,2642,"18′ · Córner de East Bengal FC"],
 ["194674","1102","FromCorner",5479,5496,"46′ · Córner de East Bengal FC"],
 ["194674","1102","FromCorner",6217,6234,"59′ · Córner de East Bengal FC"],
 ["194674","1102","FromCorner",6744,6761,"68′ · Córner de East Bengal FC"],
 // ISL 18 Dec · independently narrated corners. Optional seventh field marks a goal.
 ["194634","656","FromCorner",3951,3968,"36′ · Córner de Bengaluru FC"],
 ["194634","656","FromCorner",6028,6045,"51′ · Córner de Bengaluru FC"],
 ["194636","2354","FromCorner",3219,3236,"Córner de Inter Kashi"],
 ["194637","506","FromCorner",1159,1176,"5′ · Córner de Mumbai City FC"],
 ["194637","1101","FromCorner",1409,1426,"12′ · Córner de Churchill Brothers SC"],
 ["194638","1874","FromCorner",4415,4432,"42′ · Córner de Mohun Bagan Super Giant"],
 ["194638","504","FromCorner",6460,6477,"56′ · Córner de NorthEast United FC"],
 ["194638","504","FromCorner",7404,7421,"72′ · Córner de NorthEast United FC"],
 ["194644","504","FromCorner",1280,1297,"7′ · Córner de NorthEast United FC"],
 ["194644","504","FromCorner",4993,5010,"48′ · Córner de NorthEast United FC"],
 ["194645","506","FromCorner",2331,2348,"11′ · Córner de Mumbai City FC"],
 ["194646","2354","FromCorner",2564,2581,"12′ · Córner de Inter Kashi"],
 ["194646","2354","FromCorner",4278,4295,"40′ · Córner de Inter Kashi"],
 ["194648","1101","FromCorner",6245,6262,"54′ · Córner de Churchill Brothers SC"],
 ["194648","1101","FromCorner",6536,6553,"59′ · Córner de Churchill Brothers SC"],
 ["194650","1874","FromCorner",2444,2461,"10′ · Córner de Mohun Bagan Super Giant"],
 ["194650","1874","FromCorner",4551,4568,"45′ · Córner de Mohun Bagan Super Giant"],
 ["194652","656","FromCorner",2191,2208,"6′ · Córner de Bengaluru FC"],
 ["194652","656","FromCorner",4091,4108,"37′ · Córner de Bengaluru FC"],
 ["194652","656","FromCorner",7429,7446,"75′ · Córner de Bengaluru FC"],
 ["194653","505","FromCorner",1310,1327,"4′ · Córner de Chennaiyin FC"],
 ["194653","505","FromCorner",2107,2124,"17′ · Córner de Chennaiyin FC"],
 ["194653","505","FromCorner",2970,2987,"32′ · Córner de Chennaiyin FC"],
 ["194653","498","FromCorner",3788,3805,"45′ · Córner de Kerala Blasters FC"],
 ["194655","506","FromCorner",3248,3265,"23′ · Córner de Mumbai City FC"],
 ["194655","3234","FromCorner",4300,4317,"41′ · Córner de Sporting Club Delhi"],
 ["194655","506","FromCorner",6165,6182,"54′ · Córner de Mumbai City FC"],
 ["194655","506","FromCorner",7906,7923,"82′ · Córner de Mumbai City FC"],
 ["194657","504","FromCorner",2574,2591,"12′ · Córner de NorthEast United FC"],
 ["194657","1101","FromCorner",2812,2829,"15′ · Córner de Churchill Brothers SC"],
 ["194657","1101","FromCorner",3982,3999,"35′ · Córner de Churchill Brothers SC"],
 ["194660","3234","FromCorner",1287,1304,"5′ · Córner de Sporting Club Delhi"],
 ["194660","2354","FromCorner",1975,1992,"16′ · Córner de Inter Kashi"],
 ["194660","3234","FromCorner",5616,5633,"62′ · Córner de Sporting Club Delhi"],
 ["194660","2354","FromCorner",6118,6135,"71′ · Córner de Inter Kashi"],
 ["194662","1102","FromCorner",7467,7484,"74′ · Córner de East Bengal FC"],
 ["194663","656","FromCorner",1292,1309,"7′ · Córner de Bengaluru FC"],
 ["194663","656","FromCorner",1453,1470,"10′ · Córner de Bengaluru FC"],
 ["194663","656","FromCorner",2514,2531,"27′ · Córner de Bengaluru FC"],
 ["194664","505","FromCorner",2204,2221,"6′ · Córner de Chennaiyin FC"],
 ["194664","1252","FromCorner",3144,3161,"22′ · Córner de Punjab FC"],
 ["194664","505","FromCorner",3909,3926,"34′ · Córner de Chennaiyin FC"],
 ["194664","505","FromCorner",4664,4681,"45+2′ · Córner de Chennaiyin FC"],
 ["194664","1252","FromCorner",8244,8261,"88′ · Córner de Punjab FC"],
 ["194666","1101","FromCorner",4260,4277,"40′ · Córner de Churchill Brothers SC"],
 ["194666","1101","FromCorner",4754,4771,"45+3′ · Córner de Churchill Brothers SC"],
 ["194667","504","FromCorner",6056,6079,"68′ · NorthEast · Segundo saque de esquina · Moyano"],
 ["194667","504","FromCorner",1024,1041,"2′ · Córner de NorthEast United FC"],
 ["194667","3234","FromCorner",1581,1598,"11′ · Córner de Sporting Club Delhi"],
 ["194668","1101","FromCorner",3730,3747,"45+1′ · Córner de Churchill Brothers SC"],
 ["194670","1874","FromCorner",1940,1957,"6′ · Córner de Mohun Bagan Super Giant"],
 ["194670","1102","FromCorner",5926,5943,"55′ · Córner de East Bengal FC"],
 ["194671","506","FromCorner",5142,5159,"52′ · Córner de Mumbai City FC"],
 ["194671","506","FromCorner",6517,6534,"74′ · Córner de Mumbai City FC"],
 ["194671","505","FromCorner",7470,7487,"90′ · Córner de Chennaiyin FC"],
 ["194676","1874","FromCorner",1470,1487,"8′ · Córner de Mohun Bagan Super Giant"],
 ["194676","1874","FromCorner",6970,6987,"82′ · Córner de Mohun Bagan Super Giant"],
 ["194677","498","FromCorner",1346,1363,"7′ · Córner de Kerala Blasters FC"],
 ["194677","498","FromCorner",3504,3521,"43′ · Córner de Kerala Blasters FC"],
 ["194677","498","FromCorner",5003,5020,"49′ · Córner de Kerala Blasters FC"],
 ["194677","1101","FromCorner",6253,6270,"69′ · Córner de Churchill Brothers SC"],
 ["194678","505","FromCorner",958,975,"2′ · Córner de Chennaiyin FC"],
 ["194680","1874","FromCorner",2593,2610,"20′ · Córner de Mohun Bagan Super Giant"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",1799,1816,"Córner de Mohun Bagan Super Giant"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",2061,2078,"Córner de Mohun Bagan Super Giant"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",2111,2128,"7′ · Mehtab Singh",true],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",2634,2651,"Córner de Mumbai City FC"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874","FromCorner",2959,2976,"Córner de Mohun Bagan Super Giant"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",7149,7166,"Córner de Mumbai City FC"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",7193,7210,"Córner de Mumbai City FC"],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","506","FromCorner",7218,7233,"Córner de Mumbai City FC"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656","FromCorner",2330,2347,"Córner de Bengaluru FC"],
 ["IND_1_super-league_ff1a7d04921efd0f2628","1102","FromCorner",3652,3669,"37′ · Mohammed Asif Khan",true],
 ["IND_1_super-league_ff1a7d04921efd0f2628","1102","FromCorner",4116,4133,"Córner de East Bengal FC"],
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
// A filter on existing corner sequences, never a new event or a second goal.
export function matchesKind(r,kind){
 if(kind==="CornerGoal")return r.situation==="FromCorner"&&Boolean(r.goal||r.resultingOwnGoal);
 return !kind||r.situation===kind;
}
export function actions(matches,team,kind="",side=""){
 const out=[];
 for(const m of matches){
  if(![m.home.id,m.away.id].includes(team))continue;
  const add=(shot,times)=>{
   const direction=shot.teamId===team?"for":"against";
   if(!Object.hasOwn(kinds,shot.situation)||side&&side!==direction)return;
   // ISL match 194641: Eze's header led to Chaudhari's own goal.
   // Preserve the shot outcome and attach the sequence outcome separately.
   const resultingOwnGoal=m.id==="194641"&&shot.id==="s_3XN6Ye"&&
    m.shots.some(s=>s.id==="s_0dgM0F"&&s.ownGoal&&s.goal&&s.teamId!==shot.teamId&&s.minute===shot.minute);
   const row={...shot,resultingOwnGoal,match:m,side:direction,key:m.id+"-"+shot.id,video:broadcasts[m.id],times};
   if(matchesKind(row,kind))out.push(row);
  };
  for(const s of m.shots||[]){
   // Keep the original event feed intact. The timeline and the Hindi call
   // put the 72′ header before the two corners at 73′ and 74′.
   const freeKick=m.id==="194672"&&s.id==="s_1pJSG9"&&s.situation==="FromCorner";
   add(freeKick?{...s,situation:"SetPiece",reportedSituation:s.situation}:s,windows[m.id]?.[s.id]);
  }
  for(const [id,teamId,situation,start,cue,description,goal=false] of restarts)
   if(id===m.id)add({teamId,situation,id:"cue"+start,description,goal},cut(start,cue));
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
export function recordingCuts(match,offset,duration,select=actions){
 if(!Number.isSafeInteger(offset)||!Number.isFinite(duration)||duration<=0)throw Error("Comprueba la duración del archivo y la diferencia de tiempo.");
 const cuts=new Map();
 for(const row of select([match],match.home.id)){
  if(!row.times)continue;
  const [start,end]=row.times.map(t=>t+offset);
  if(start<0||end>duration||end<=start||end-start>30)throw Error("Los tiempos no encajan en el archivo. Comprueba el partido y la diferencia en segundos.");
  cuts.set(row.key,[start,end]);
 }
 if(!cuts.size)throw Error("No hay tiempos de referencia para este partido.");
 return cuts;
}

export function cornerCoverage(matches,clips,lookup){
 const counts=new Map();
 for(const r of clips){
  if(r.situation!=="FromCorner"||!r.times||!(r.local||r.video))continue;
  const k=r.match.id+"/"+r.teamId;
  counts.set(k,(counts.get(k)||0)+1);
 }
 const result={total:0,linked:0,missing:0,withoutCount:0,known:0,fixtures:[]};
 for(const m of matches){
  const c=lookup(m);
  const totals=c?(c.totals||[c.h.length,c.a.length]):null;
  if(c)result.known++;
  const sides=[m.home,m.away].map((team,i)=>{
   const n=counts.get(m.id+"/"+team.id)||0;
   if(!totals){result.withoutCount+=n;return {team,n,total:null}}
   result.total+=totals[i];
   result.linked+=Math.min(n,totals[i]);
   result.missing+=Math.max(0,totals[i]-n);
   return {team,n,total:totals[i]};
  });
  const missing=totals?sides.reduce((sum,s)=>sum+Math.max(0,s.total-s.n),0):null;
  result.fixtures.push({m,sides,missing});
 }
 result.fixtures.sort((a,b)=>(b.missing??-1)-(a.missing??-1));
 return result;
}

// Official English ISL replays, reviewed 20 Dec. Start seconds from commentary,
// never calculated from match minutes. Keep goal-only windows out of ABP counts.
// 21 Dec: checked the English commentary of all eight East Bengal matches.
// The calls at 2328/3963 (Kashi), 8027 (Delhi) and 6635 (derby) refer to
// the live action. Later analysis or preceding attempts are not the goal.
// These offsets remain commentary estimates pending visual validation.
const goalStarts={
 // 20 Dec · English ISL replay commentary. Starts in seconds, 30 s per goal.
 // Match and shot IDs are from the event feed. Timings await visual review.
 194634:{"s_4YY6eZ":3170,"s_3eehp0":3403,"s_4WVtkX":3736,"s_2vxjHE":7440},
 194636:{"s_0Wd95d":2922,"s_2djOoH":8574},
 194637:{"s_0p9w9c":6902},
 194638:{"s_1PRD9F":8560},
 194639:{"s_00Gfc9":1979,"s_2Q89if":8726},
 194640:{"s_3MzUGz":3207,"s_36sJCf":6259,"s_2Aou37":6502},
 194641:{"s_05zf01":8189},
 194642:{"s_1OLSoD":2270,"s_0t2UtB":5051},
 194643:{"s_0hFrJS":1949,"s_18wJxU":4539,"s_33cVmh":8011,"s_1yORxc":8351},
 194644:{"s_155kIR":1729,"s_2TTrAA":3760,"s_4UKe0o":5703,"s_2Pcxtb":6321,"s_4Ha43a":7028},
 194645:{"s_3cIpcy":8116},
 194646:{"s_4BNy3S":2313,"s_19q8XT":2788,"s_2x8mTr":3531,"s_137qyf":3947,"s_3zWRoe":7845},
 194648:{"s_14mSCK":4066,"s_18Wbhm":4275,"s_0z7Twa":4691,"s_4aLURQ":8683},
 194650:{"s_2VCHIu":8048},
 194652:{"s_1uGuLS":2711,"s_2rl8Np":8516},
 194654:{"s_0W4JSm":1709,"s_1f9lhK":2593,"s_1gXSZG":4015},
 194655:{"s_3SpTkz":2246,"s_13m4q6":3500,"s_1hLlY7":8449,"s_41dOJb":8599},
 194657:{"s_1hR597":2985,"s_0VwBnQ":8590},
 194658:{"s_0Xmhr5":4765,"s_2PFzkl":5076,"s_3jX9qh":6380,"s_3NzEPG":6700,"s_0DeqAB":7199},
 194660:{"s_19C2kl":1313,"s_0yzHIG":6269,"s_10ey1Z":7140},
 194661:{"s_40abga":1561,"s_0D2HqH":2412,"s_0gRlqh":3072,"s_3XMGYS":3796,"s_30CrOX":5320,"s_2iGCOP":5999,"s_4gWDWR":6477,"s_43epDA":7903},
 194662:{"s_4ZPtDe":4207,"s_30Ujrj":8012},
 194663:{"s_0ePxGf":7052},
 194664:{"s_4YJMNL":2644},
 194666:{"s_4UHG8e":3466,"s_1fLdvG":6802},
 194667:{"s_2QmBVG":1281,"s_3AWAkC":2616},
 194668:{"s_1AxNt0":5398},
 194670:{"s_3HOdxW":6616},
 194671:{"s_123rKT":2678},
 194672:{"s_1Y2W9U":3322,"s_3W1dqL":8534},
 194673:{"s_1u19nm":1262,"s_1d7yDv":1460,"s_2U95DG":1833},
 194674:{"s_4eisKb":4037},
 194676:{"s_2JWwg9":3045,"s_3aa7ok":5456,"s_1Wy7Or":6213,"s_4GMcC3":7590},
 194677:{"s_1qd7Ps":1541,"s_4SrQ6R":2396,"s_2o18Jq":7823},
 194678:{"s_2x4GJw":1101,"s_22w7n4":2384,"s_18bs93":7345},
 194680:{"s_3lx2uz":3829},
 194681:{"s_1H8WLO":2422,"s_4364DK":8080},
 194682:{"s_1lDPEE":3337,"s_226qw0":5261,"s_4BXBCQ":7172},
 194683:{"s_4ef1bX":4878,"s_2NOTKT":6550,"s_0KaCv4":7386},
 194684:{"s_2YLkPA":2939,"s_0hzjtG":3208},
 "194635": {
  "s_22ewuU": 5900,
  "s_40v8an": 6601
 },
 "194651": {
  "s_3jYn47": 6116,
  "s_2MA9sK": 8728
 },
 "194656": {
  "s_21p7CP": 2940,
  "s_4QjNiP": 4913,
  "s_4VLaL2": 5800
 },
 "194659": {
  "s_2Otvup": 2638,
  "s_0FTLaz": 2944,
  "s_133b8n": 8541
 },
 "194665": {
  "s_2gxlJw": 1410
 },
 "194669": {
  "s_4ZmiU8": 4772,
  "s_1y72I1": 6034,
  "s_1qINQa": 6813,
  "s_0r5BuC": 7628
 },
 "194675": {
  "s_3Vm4U0": 7580,
  "s_1ChLva": 8514
 },
 "194679": {
  "s_00yDGX": 1428,
  "s_3H5ZEM": 1844,
  "s_16efyf": 2504,
  "s_3MMr9g": 3570,
  "s_3lhv9r": 5935,
  "s_2AGJR2": 6226,
  "s_15WWQr": 6540,
  "s_0Ielwm": 7208
 },
 "194685": {
  "s_04tWK5": 2365,
  "s_16k4YA": 3895
 }
};
// Beneficiary, official title/description credit and start for games awaiting shot data.
const recentGoals={
 "IND_1_super-league_3a9fc810405b0ac899ef":[["506","38′ · Noufal P. N. · Asistencia de Puipuia",null]],
 "IND_1_super-league_377a1af9f62427b4eda8":[["1101","23′ · Bogdan Mandić",2320],["3234","71′ · Rodriguinho",6519],["1101","90+6′ · Sebastián Gutiérrez · penalti",7853]],
 "IND_1_super-league_25d0456c2c38f4294fb1":[["505","34′ · Irfan Yadwad",2829],["505","45′ · Brison Fernandes",3487]],
 "IND_1_super-league_7b05fe823a9b9bc4bf7b":[["3234","45′ · Mohammed Aimen",3651]],
 "IND_1_super-league_bcec4f584b4bb143bdd8": [
  [
   "1874",
   "7′ · Mehtab Singh",
   2111
  ],
  [
   "506",
   "9′ · Mehtab Singh · propia puerta",
   2281
  ],
  [
   "506",
   "24′ · Wilmar Jordán Gil",
   3156
  ],
  [
   "1874",
   "61′ · Miguel Figueira",
   6431
  ]
 ],
 "IND_1_super-league_ff1a7d04921efd0f2628": [
  [
   "656",
   "15′ · Mihailo Perović",
   2357
  ],
  [
   "1102",
   "23′ · Dani Ramírez",
   2836
  ],
  [
   "1102",
   "29′ · Raynier Fernandes",
   3199
  ],
  [
   "1102",
   "37′ · Mohammed Asif Khan",
   3652
  ],
  [
   "656",
   "45+4′ · Vinith Venkatesh",
   4157
  ],
  [
   "656",
   "71′ · Mihailo Perović",
   6895
  ]
 ]
};
export function goals(matches,team,kind="",side=""){
 const out=[];
 for(const m of matches){
  if(![m.home.id,m.away.id].includes(team))continue;
  const add=(id,beneficiary,description,times)=>{
   const direction=beneficiary===team?"for":"against";
   if(side&&side!==direction)return;
   out.push({id,key:m.id+"-goal-"+id,teamId:beneficiary,side:direction,description,match:m,video:broadcasts[m.id],times,goal:true,situation:"Goal"});
  };
  const pending=recentGoals[m.id];
  if(pending&&!m.shots?.length){
   for(const [i,[club,title,start]] of pending.entries()){
    const timed=Number.isInteger(start)&&start>=0;
    add(timed?"cue"+start:"pending"+i,club,title,timed?[start,start+30]:undefined);
   }
   continue;
  }
  for(const s of m.shots||[]){
   if(!s.goal)continue;
   const club=s.ownGoal?(s.teamId===m.home.id?m.away.id:m.home.id):s.teamId;
   const start=goalStarts[m.id]?.[s.id];
   const key=m.id==="194641"&&s.id==="s_0dgM0F"?"s_3XN6Ye":s.id;
   const times=start!=null?[start,start+30]:windows[m.id]?.[key];
   const title=s.minute+(s.addedMinutes?"+"+s.addedMinutes:"")+"′ · "+(s.playerName||"Autor sin confirmar")+(s.ownGoal?" · propia puerta":"");
   add(s.id,club,title,times);
  }
 }
 return out;
}

// ISL audit 21 Dec 2026 · review references stay separate from the playlist.
// [candidate minute, language, broadcast, cue, note, optional review start].
// Each broadcast has its own clock. Never carry an offset across languages.
// Fixture, attacking team, ledger count, candidate minutes, commentary (edition-specific).
const reviewGroups=[
 ["IND_1_super-league_3a9fc810405b0ac899ef","506",2,["2′","88′"],[]],
 ["IND_1_super-league_3a9fc810405b0ac899ef","2354",1,["90′"],[]],
 ["194674","1102",14,["46′","82′"],[["46′","en","rU8gyfRF1ig",5453,"Dos córneres en el mismo minuto. Falta confirmar el orden."]]],
 ["194674","1252",4,["8′"],[]],
 ["194637","506",10,["10′","10′","90+3′"],[
  ["90+3′","en","ug5A-PvAtuE",7366,"El árbitro señala penalti. La narración identifica después un córner, pero falta localizar el envío.",7353]
 ]],
 ["194644","504",9,["19′","57′","90+6′"],[]],
 ["194644","498",7,["90+4′"],[
  ["90+4′","en","fp_7X3VWIuA",7779,"Se concede el córner a Kerala. Dos cambios interrumpen la acción antes del saque."]
 ]],
 ["194661","505",8,["90+2′"],[["90+2′","en","TXFuTctMNss",8000,"El narrador indica la concesión. Después hay un silencio y falta localizar el saque."]]],
 ["194661","1102",9,["55′","78′"],[["55′","en","TXFuTctMNss",5787,"Se escucha el envío de Rashid. Hay que confirmar cómo se reanuda el juego."],["78′","en","TXFuTctMNss",7105,"Revisar el remate de David entre dos saques ya localizados. Evitar un duplicado."]]],
 ["194660","2354",7,["minuto sin confirmar"],[]],
 ["194660","3234",3,["50′"],[]],
 ["194666","1101",5,["71′"],[]],
 ["194666","1874",2,["90+5′"],[
  ["90+5′","en","WCpIrGN_dxs",8801,"El comentarista anuncia el córner y la demora de Mohun Bagan. Falta ver cómo se reanuda el juego.",8798]
 ]],
 ["194667","504",9,["47′","87′"],[]],
 ["194671","506",6,["90+6′"],[]],
 ["194672","504",5,["90+4′"],[
  ["90+4′","hi","m6rWnGAeT6U",8462,"Se anuncia otro córner para NorthEast. Falta localizar el saque antes de la posesión de Rabeeh.",8459],
  ["90+4′","en","5axKMopyqOw",8492,"Rabeeh y Moyano tienen el balón antes de la jugada del tercer gol. No se identifica el inicio del córner.",8475]
 ]],
 ["IND_1_super-league_bcec4f584b4bb143bdd8","1874",10,["6′","minuto sin confirmar"],[["6′","hi","6k4nJwr_Z-g",2040,"Dos saques seguidos. Falta identificar cuál se ha catalogado."]]],
 ["194634","656",7,["87′"],[]],
 ["194634","3234",1,["45′"],[]],
 ["194636","2354",5,["28′","84′"],[]],
 ["194640","1874",5,["63′","90+2′"],[]],
 ["194642","656",3,["9′"],[]],
 ["194642","505",7,["83′"],[]],
 ["194643","1101",3,["15′"],[]],
 ["194643","1102",1,["70′"],[]],
 ["194652","656",11,["38′","49′"],[]],
 ["194655","506",4,["87′"],[]],
 ["194655","3234",6,["65′"],[]],
 ["194663","506",4,["15′","44′"],[]],
 ["194670","1102",7,["90+1′"],[["90+1′","en","Dz8xmnFSQJs",8093,"Envío de Rashid al inicio del añadido. Confirmar el lugar del saque."]]],
 ["194670","1874",5,["26′"],[]],
 ["194676","1874",5,["12′","84′"],[]],
 ["IND_1_super-league_ff1a7d04921efd0f2628","656",10,["70′"],[]],
 ["194645","1252",4,["79′"],[]],
 ["194648","1252",3,["67′"],[]],
 ["194650","505",7,["81′"],[]],
 ["194653","498",3,["54′"],[]],
 ["194657","504",3,["72′"],[]],
 ["194658","1874",12,["minuto sin confirmar"],[
  ["minuto sin confirmar","en","b8JRpEc1BUc",3239,"41′ según el proveedor. El tramo es aproximado y la narración no precisa el saque.",3239]
 ]],
 ["194662","1102",9,["90+3′"],[["90+3′","en","xVLnRfZ2Mh0",8651,"Despeje de Mehta tras la llegada de Vishnu. Falta identificar la reanudación."]]],
 ["194668","1101",2,["57′"],[]],
 ["194677","1101",6,["70′"],[]],
 ["194679","1499",4,["90+3′ o 90+4′"],[
  ["90+3′ o 90+4′","en","JTWVWk4gnXU",7743,"Jhingan cubre a Akash y Goa sale a la contra. Falta identificar el saque de Odisha.",7726],
  ["90+3′ o 90+4′","hi","Fp03xDLay20",7745,"La narración sitúa el despeje de Jhingan y la recuperación de Goa. El saque sigue sin localizarse.",7732]
 ]],
 ["194680","1874",6,["58′"],[]]
];
export function pendingCorners(report,club="",side=""){
 const fixtures=new Map(report.fixtures.map(f=>[f.m.id,f]));
 const entries=[];
 for(const [id,teamId,expected,minutes,refs] of reviewGroups){
  const f=fixtures.get(id);
  if(!f||club&&![f.m.home.id,f.m.away.id].includes(club))continue;
  const attack=f.sides.find(s=>s.team.id===teamId);
  if(!attack||attack.total!==expected||attack.total-attack.n!==minutes.length)continue;
  const direction=teamId===club?"for":"against";
  if(club&&side&&side!==direction)continue;
  entries.push({match:f.m,team:attack.team,minutes,refs});
 }
 return entries;
}

// Only match an exact broadcast ID, never infer a fixture from a date or team name.
export function recordingBatch(files,matches,linked){
 const byId=new Map(),skipped=[];
 for(const file of files){
  const name=file.name.replace(/\.[^.]+$/,"");
  const hits=matches.filter(m=>{
   const video=broadcasts[m.id];
   return video&&(name===video||name.endsWith("["+video+"]"));
  });
  if(hits.length!==1||linked.has(hits[0].id)){skipped.push(file.name);continue}
  const match=hits[0];
  if(!byId.has(match.id))byId.set(match.id,[]);
  byId.get(match.id).push({file,match});
 }
 const accepted=[];
 for(const group of byId.values()){
  if(group.length===1)accepted.push(group[0]);
  else skipped.push(...group.map(x=>x.file.name));
 }
 return {accepted,skipped};
}
