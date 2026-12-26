// ISL 2026/27. YouTube hover labels in seconds, not event timestamps.
// A still may show a replay. Never infer possession, contact or continuity.
const descriptions={
 flag:'Dorsal 7 junto al banderín, luego disputa al borde del área.|No. 7 at the flag, then a contest on the edge of the box.|Nº 7 au poteau de corner, puis duel en bord de surface.|Nr. 7 an der Eckfahne, dann Zweikampf am Strafraum.|رقم ٧ عند الراية ثم التحام على حدود المنطقة.',
 down:'Varios jugadores en el área y uno en el suelo.|Several players in the box and one on the ground.|Plusieurs joueurs dans la surface et un au sol.|Mehrere Spieler im Strafraum, einer am Boden.|عدة لاعبين في المنطقة وأحدهم على الأرض.',
 flank:'Jugadores saliendo del área y, en otra imagen, uno de blanco en el suelo junto a la banda.|Players leaving the box. Another still shows a player in white down by the touchline.|Sortie de surface. Sur une autre image, un joueur en blanc au sol près de la touche.|Spieler verlassen den Strafraum. Später liegt ein Spieler in Weiß an der Seitenlinie.|خروج لاعبين من المنطقة وفي صورة أخرى لاعب بالأبيض على الأرض قرب خط التماس.',
 line:'Portero en el suelo cerca de la portería.|Keeper down near the goal.|Gardien au sol près du but.|Torwart am Boden in Tornähe.|الحارس على الأرض قرب المرمى.',
 edge:'Varios jugadores dentro y fuera del área. No se distingue el primer control.|Players in and around the box. First control unclear.|Joueurs dans et autour de la surface. Premier contrôle indistinct.|Spieler im und am Strafraum. Erste Ballkontrolle unklar.|لاعبون داخل المنطقة وحولها. السيطرة الأولى غير واضحة.',
 six:'Plano del área y primer plano del dorsal 6 de blanco.|Wide view of the box and a close-up of white No. 6.|Vue de la surface et gros plan du nº 6 en blanc.|Strafraum und Nahaufnahme von Nr. 6 in Weiß.|لقطة للمنطقة وأخرى مقربة للرقم ٦ بالأبيض.',
 ground:'Jugador de blanco en el suelo junto a otro de rojo. Hay cambios de cámara.|Player in white down beside a player in red. Camera cuts.|Joueur en blanc au sol près d’un joueur en rouge. Changements de plan.|Spieler in Weiß am Boden neben einem Spieler in Rot. Kamerawechsel.|لاعب بالأبيض على الأرض بجوار لاعب بالأحمر مع تغيير زاوية التصوير.',
};
const observations={
 '194637-112':['ug5A-PvAtuE',[6594,6604,6614,6623],'line'],
 '194651-34':['Ay1gYmJoFMk',[3890,3901,3912,3924],'flag'],
 '194651-38':['Ay1gYmJoFMk',[3980,3991,4002,4014],'ground'],
 '194653-4':['raS61rqsQQI',[1316,1324,1333,1342,1351],'flank'],
 '194658-5':['b8JRpEc1BUc',[884,894,904,914],'line'],
 '194665-68':['KDvN0-x_IeM',[6075,6087,6099,6110],'edge'],
 '194669-85':['mqe2MK5Flw0',[5355,5364,5373,5382],'six'],
 '194675-17':['sZXF1bHiSnY',[2628,2639,2650,2661],'down'],
 '194679-124':['JTWVWk4gnXU',[6380,6389,6399,6408,6417,6426,6435,6445],'down'],
 '194685-36':['qg-2RG0C8Ck',[3393,3405,3417,3428],'edge'],
 '194692-157':['MTG0nBl4shk',[7304,7315,7325,7335],'line'],
};
export function preview(r){
 const entry=observations[r.key];
 if(entry&&entry[0]===r.edition)return {labels:entry[1],description:descriptions[entry[2]]};
}
export function broadcast(r){
 if(!/^[a-zA-Z0-9_-]{11}$/.test(r.edition||''))return;
 const start=r.cue?.times[0]??r.anchor?.start;
 return 'https://www.youtube.com/watch?v='+r.edition+(Number.isInteger(start)&&start>=0?'&t='+start+'s':'');
}
