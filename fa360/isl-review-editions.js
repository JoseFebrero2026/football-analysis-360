// ISL 2026/27 · Catálogo publicado por la liga, consultado el 26/12/2026.
// https://www.youtube.com/@IndianSuperLeague/streams
// Partido → [edición de referencia, hindi, vertical, otra edición].
// Título, equipos y resultado contrastados. La disponibilidad depende de YouTube.
// Un enlace acredita la existencia de una edición, nunca el visionado de una jugada.
const sources={
 '194634':['gDI508P5F3g','zD3LPN-ieV8','gDHmwfpREjw',null], // Bengaluru FC – Sporting Club Delhi
 '194636':['wsysXETXWxA','zJ5NZbDh6GY','xmFUaUB0lxo',null], // Inter Kashi – Kerala Blasters FC
 '194637':['ug5A-PvAtuE','x782PSo_4DQ',null,'5IOC7sCXezo'], // Churchill Brothers SC – Mumbai City FC
 '194638':['r7fCiGAMU3w','MtzRakdrDG4','bj9c7TPl_18',null], // NorthEast United FC – Mohun Bagan Super Giant
 '194639':['8VoKMQAmAbo','8kmThm0b6eY','kIxcUNlW1CM',null], // Punjab FC – Odisha FC
 '194640':['tKhQ8hzCMxE','hmCOoTPLU8c',null,'R6Rj00R4Mcs'], // Sporting Club Delhi – Mohun Bagan Super Giant
 '194641':['DdsyDa5Tils','hje20hljneQ',null,'-YxgaOJe2x0'], // Inter Kashi – Odisha FC
 '194642':['0XReoY9GNr4','hJiifrOzYZs','V-VEK8GLLLo',null], // Bengaluru FC – Chennaiyin FC
 '194643':['b4Xo33p3SXo','iohaQQCgF_c',null,'qTHpJGNG2Rg'], // Churchill Brothers SC – East Bengal FC
 '194644':['fp_7X3VWIuA','Y8vqX9CifM0',null,'Ujcb0xvB90Y'], // NorthEast United FC – Kerala Blasters FC
 '194645':['WvHLJt16eyE','kOVmeLvuHTw','pcv39jHqeKY',null], // Punjab FC – Mumbai City FC
 '194646':['WSGHeZmbNds','sQbpELrv_xQ',null,'0QesNY7MKkc'], // Inter Kashi – East Bengal FC
 '194647':['tTd6cg2yZ78','UN8rjv2Azyw','Y2tVIc78w5w',null], // Odisha FC – NorthEast United FC
 '194648':['tadc1bC4AGE','Pb2VMcWoG4c',null,null], // Churchill Brothers SC – Punjab FC
 '194649':['FgVvdqYDmW4','_fsWOwZIdSg','vZwGOepff0k',null], // Kerala Blasters FC – Mumbai City FC
 '194650':['tN69WAzTwJI','F-dq49uR4ZE','zG-md0EVWLE',null], // Mohun Bagan Super Giant – Chennaiyin FC
 '194651':['Ay1gYmJoFMk','U1_pCu910Ps','aW4jmBg3bDk',null], // FC Goa – Sporting Club Delhi
 '194652':['dNbGWuWcG5Y','g2bUkQzO7ao','Pp8DSvQcZ8E',null], // NorthEast United FC – Bengaluru FC
 '194653':['raS61rqsQQI','eyp-0lqcYeE','Jpa_6aQXkIA',null], // Chennaiyin FC – Kerala Blasters FC
 '194654':['nZ8rESpcRTU','23w6Y2js4fs','yiRVXU7OI7E',null], // Mohun Bagan Super Giant – Punjab FC
 '194655':['gWexbVfNmFo','fnYLxW6fWBg','lj7vLr5SvLU',null], // Mumbai City FC – Sporting Club Delhi
 '194656':['k178PJ6DfII','B_2U_UrRayI','IJEKAHuhH2s',null], // Inter Kashi – FC Goa
 '194657':['tYRs4yoQGpo','G_8DwC1RxVc','I1J4y1fKgj8',null], // Churchill Brothers SC – NorthEast United FC
 '194658':['b8JRpEc1BUc','T-0rvUCsj1U','wxUFBih3LP8',null], // Mohun Bagan Super Giant – Odisha FC
 '194659':['Pk5JUphLm5o','pVTP39RGdQ4','HSd7urSmOtI',null], // FC Goa – Bengaluru FC
 '194660':['iQEyDUAbJUA','j7V7yrXPB-I','H-Axf3fEI2U',null], // Inter Kashi – Sporting Club Delhi
 '194661':['TXFuTctMNss','28SwsjhDH-w','TdcJnQOGUPs',null], // Chennaiyin FC – East Bengal FC
 '194664':['oUfIZcRyKBw','pAyYvs1teNE','VAG9Sb_pU40',null], // Chennaiyin FC – Punjab FC
 '194665':['KDvN0-x_IeM','Pg41sd6K0b8','nfVH3VZecOM',null], // NorthEast United FC – FC Goa
 '194669':['mqe2MK5Flw0','a6F6jtV8zT4','pr6t6RYv8Ik',null], // FC Goa – Kerala Blasters FC
 '194670':['Dz8xmnFSQJs','GtW_NFc5XxI','LCIeT5GF5DI',null], // East Bengal FC – Mohun Bagan Super Giant
 '194672':['5axKMopyqOw','m6rWnGAeT6U','K_KO8OH4wX0',null], // NorthEast United FC – Punjab FC
 '194673':['zaCl5zbZmfc','W143FoAIqSM','WoYEHJpVTe0',null], // Odisha FC – Bengaluru FC
 '194675':['sZXF1bHiSnY','ih8UUSfLiq8','IZcSpn-j5nI',null], // FC Goa – Mumbai City FC
 '194676':['ybWT1gaPtJw','6Xr7c4h3nNA','Jh7zcnWEGCo',null], // Inter Kashi – Mohun Bagan Super Giant
 '194677':['dQ6H61GRvTI','4SfHfMMGxnw','-CDya37ZYZM',null], // Kerala Blasters FC – Churchill Brothers SC
 '194678':['PijlGBF_zV4','uASuDebk0A0','ZYMZvUQwK24',null], // NorthEast United FC – Chennaiyin FC
 '194679':['JTWVWk4gnXU','Fp03xDLay20','s2FUHxyppeo',null], // Odisha FC – FC Goa
 '194682':['UBD9EnaK9jE','MJysVtEtgSU','L-_mr8YkOLY',null], // Chennaiyin FC – Churchill Brothers SC
 '194683':['wtxmWOcBcDo','YqBjqKxRyhw','kqTmjykpm2Y',null], // Inter Kashi – NorthEast United FC
 '194684':['BFg89hcudy4',null,'rcAp_gmeAD0','PshbaHKFSnA'], // Mumbai City FC – East Bengal FC
 '194685':['qg-2RG0C8Ck','V-_NwBrYaUA','mvqPtS7cSqQ',null], // Churchill Brothers SC – FC Goa
 '194687':['KVUAljrrIPs','KE1X7o5UkGY','tdNc-qRq7EA',null], // Chennaiyin FC – Inter Kashi
 '194688':['UwwIxk0DsfU','9WLvmO7NagQ','pjHOUyhe4QE',null], // Odisha FC – Sporting Club Delhi
 '194689':['A-s9HrFOYUg','6k4nJwr_Z-g','GxQUHJClo8Q',null], // Mumbai City FC – Mohun Bagan Super Giant
 '194691':['X4_IUjmxNNQ','cpv0NRryD3g','domhIW1A1lk',null], // Bengaluru FC – East Bengal FC
 '194692':['MTG0nBl4shk','3yoSOoe2h3s','2TbFVvvdzl8',null], // Sporting Club Delhi – Churchill Brothers SC
 '194693':['v5Md055MEQo','Wn2-CTzre8A','Zx4_Yz8eyiY',null], // Odisha FC – Kerala Blasters FC
 '194694':['SxeRmJxI30c','PIx_SgHb1Yg','wHkuByxWKyg',null], // Mumbai City FC – Inter Kashi
};
export function alternatives(row){
 const source=sources[row.match];
 if(!source||source[0]!==row.edition)return [];
 return source.slice(1).flatMap((id,index)=>{
  if(!id||!/^[\w-]{11}$/.test(id)||id===row.edition)return [];
  // Each preview belongs to one action and one specific broadcast.
  // They bracket a search window, not the instant of contact.
  const marks=row.key==='194640-50'&&id==='R6Rj00R4Mcs'?[4109,4121,4133,4144]:
   row.key==='194653-4'&&id==='eyp-0lqcYeE'?[1313,1322,1331,1339]:
   row.key==='194689-24'&&id==='6k4nJwr_Z-g'?[2445,2455,2474,2483]:[];
  const href='https://www.youtube.com/watch?v='+id+(marks.length?'&t='+marks[0]+'s':'');
  return [{id,kind:['hi','vertical','other'][index],href,marks}];
 });
}
