// ISL 2026/27. YouTube hover labels in seconds, not event timestamps.
// A still may show a replay. Never infer possession, contact or continuity.
const descriptions={
 midfield:'Se ven el área y el centro del campo en planos separados. No se puede seguir la posesión.|Separate views of the box and midfield. Possession cannot be tracked.|Plans distincts de la surface et du milieu. Possession impossible à suivre.|Strafraum und Mittelfeld in getrennten Bildern. Ballbesitz unklar.|لقطتان منفصلتان للمنطقة ووسط الملعب. لا يمكن تتبع الاستحواذ.',
 open:'Balón parado cerca de la línea y planos abiertos del centro del campo. Falta ver el primer pase.|Stationary ball near the line and wide views of midfield. First pass unclear.|Ballon arrêté près de la ligne puis plans du milieu. Première passe à vérifier.|Ruhender Ball an der Linie und Bilder vom Mittelfeld. Erster Pass unklar.|كرة ثابتة قرب الخط ولقطات لوسط الملعب. التمريرة الأولى غير واضحة.',
 fallen:'Se ven el área y un jugador en el suelo en planos distintos. Falta ver el contacto.|The box and a player down appear in separate shots. Contact unclear.|Surface et joueur au sol dans deux plans. Contact à vérifier.|Strafraum und liegender Spieler in getrennten Bildern. Kontakt unklar.|تظهر المنطقة ولاعب على الأرض في لقطتين مختلفتين. الاحتكاك غير واضح.',
 replay:'Banderín, cambio a cámara de portería y plano del medio campo. Comprobar la repetición antes de enlazar las acciones.|Corner flag, goal camera and midfield. Check the replay before linking events.|Poteau de corner, caméra du but puis milieu. Vérifier le ralenti avant de relier les actions.|Eckfahne, Torkamera und Mittelfeld. Vor der Zuordnung die Wiederholung prüfen.|راية الركنية وكاميرا المرمى ووسط الملعب. تحقق من الإعادة قبل ربط اللقطات.',
 wall:'Se aprecia una barrera frente a la portería. Comprobar el reloj antes de atribuir el tiro.|Wall in front of goal. Check the clock before assigning the shot.|Mur devant le but. Vérifier le chrono avant d’attribuer le tir.|Mauer vor dem Tor. Vor der Zuordnung des Schusses die Spielzeit prüfen.|حائط أمام المرمى. تحقق من الوقت قبل تحديد التسديدة.',
 corner:'Balón junto al banderín y cambio de plano. No se distingue el primer control.|Ball by the flag and a camera cut. First touch unclear.|Ballon au poteau de corner puis changement de plan. Premier contrôle à vérifier.|Ball an der Eckfahne und Kameraschnitt. Erste Ballannahme unklar.|الكرة بجوار الراية ثم تتغير اللقطة. اللمسة الأولى غير واضحة.',
 bench:'Del área se pasa a primeros planos y al banquillo. Falta ver la salida.|The camera cuts from the box to close-ups and the bench. Exit unseen.|De la surface aux gros plans et au banc. Sortie à vérifier.|Vom Strafraum zu Nahaufnahmen und Bank. Spielaufbau nicht erkennbar.|تنتقل الكاميرا من المنطقة إلى لقطات قريبة ودكة البدلاء. الخروج غير واضح.',
 before:'Imagen publicitaria en la emisión antes del córner. Después, jugador en el suelo fuera del área.|Advertising in the broadcast before the corner. Player down outside the box later.|Publicité avant le corner, puis joueur au sol hors de la surface.|Werbung vor der Ecke, später ein Spieler außerhalb des Strafraums am Boden.|إعلان في البث قبل الركنية ثم لاعب على الأرض خارج المنطقة.',
 restart:'Saque desde el banderín y jugador tendido en otro plano.|Corner delivery and a player down in a different shot.|Corner puis joueur à terre sur un autre plan.|Eckstoß und in einer anderen Einstellung ein Spieler am Boden.|ركنية ولاعب على الأرض في لقطة أخرى.',
 crowded:'Varios jugadores junto a la portería. No se aprecia quién controla el balón.|Crowded goalmouth. Ball control unclear.|Joueurs devant le but. Contrôle incertain.|Gedränge vor dem Tor. Ballkontrolle unklar.|ازدحام أمام المرمى ولا تظهر السيطرة على الكرة.',
 counter:'Se ven jugadores ante una portería y después ante la otra. Falta seguir el balón entre el centro y el tiro.|Players appear at opposite goals. The ball cannot be followed from cross to shot.|Les images montrent les deux buts. Trajet du ballon entre le centre et le tir à vérifier.|Spieler vor beiden Toren. Ballweg zwischen Flanke und Abschluss unklar.|يظهر اللاعبون أمام المرميين ولا يمكن تتبع الكرة بين العرضية والتسديدة.',
 wide:'Dorsal 8 de blanco y planos abiertos. Falta comprobar la intervención del portero y la segunda jugada.|White No. 8 and wide shots. Check keeper involvement and the second ball.|Nº 8 en blanc et plans larges. Vérifier le geste du gardien et le second ballon.|Nr. 8 in Weiß und Totalen. Torwartaktion und zweiten Ball prüfen.|رقم ٨ بالأبيض ولقطات عامة. يجب التحقق من تدخل الحارس والكرة الثانية.',
 touch:'Se ven el área y después la banda. No se distingue el enlace entre la parada y el centro.|Box then touchline. The link between save and cross is unclear.|Surface puis touche. Continuité entre arrêt et centre à vérifier.|Strafraum, dann Seitenlinie. Verbindung zwischen Parade und Flanke unklar.|منطقة الجزاء ثم خط التماس. لا يتضح الربط بين التصدي والعرضية.',
 flag:'Dorsal 7 junto al banderín, luego disputa al borde del área.|No. 7 at the flag, then a contest on the edge of the box.|Nº 7 au poteau de corner, puis duel en bord de surface.|Nr. 7 an der Eckfahne, dann Zweikampf am Strafraum.|رقم ٧ عند الراية ثم التحام على حدود المنطقة.',
 down:'Varios jugadores en el área y uno en el suelo.|Several players in the box and one on the ground.|Plusieurs joueurs dans la surface et un au sol.|Mehrere Spieler im Strafraum, einer am Boden.|عدة لاعبين في المنطقة وأحدهم على الأرض.',
 flank:'Jugadores saliendo del área y, en otra imagen, uno de blanco en el suelo junto a la banda.|Players leaving the box. Another still shows a player in white down by the touchline.|Sortie de surface. Sur une autre image, un joueur en blanc au sol près de la touche.|Spieler verlassen den Strafraum. Später liegt ein Spieler in Weiß an der Seitenlinie.|خروج لاعبين من المنطقة وفي صورة أخرى لاعب بالأبيض على الأرض قرب خط التماس.',
 line:'Portero en el suelo cerca de la portería.|Keeper down near the goal.|Gardien au sol près du but.|Torwart am Boden in Tornähe.|الحارس على الأرض قرب المرمى.',
 edge:'Varios jugadores dentro y fuera del área. No se distingue el primer control.|Players in and around the box. First control unclear.|Joueurs dans et autour de la surface. Premier contrôle indistinct.|Spieler im und am Strafraum. Erste Ballkontrolle unklar.|لاعبون داخل المنطقة وحولها. السيطرة الأولى غير واضحة.',
 six:'Plano del área y primer plano del dorsal 6 de blanco.|Wide view of the box and a close-up of white No. 6.|Vue de la surface et gros plan du nº 6 en blanc.|Strafraum und Nahaufnahme von Nr. 6 in Weiß.|لقطة للمنطقة وأخرى مقربة للرقم ٦ بالأبيض.',
 ground:'Jugador de blanco en el suelo junto a otro de rojo. Hay cambios de cámara.|Player in white down beside a player in red. Camera cuts.|Joueur en blanc au sol près d’un joueur en rouge. Changements de plan.|Spieler in Weiß am Boden neben einem Spieler in Rot. Kamerawechsel.|لاعب بالأبيض على الأرض بجوار لاعب بالأحمر مع تغيير زاوية التصوير.',
};
const observations={
 '194644-65':['fp_7X3VWIuA',[5005,5016,5026,5037],'midfield'],
 '194652-50':['dNbGWuWcG5Y',[4169,4180,4191,4202],'fallen'],
 '194676-21':['ybWT1gaPtJw',[1677,1688,1698],'fallen'],
 '194634-135':['gDI508P5F3g',[8177,8188,8198],'fallen'],
 '194639-72':['8VoKMQAmAbo',[6513,6525,6536,6548],'down'],
 '194644-81':['fp_7X3VWIuA',[5584,5595,5605,5616],'open'],
 '194652-112':['dNbGWuWcG5Y',[7438,7449,7460,7471,7482],'replay'],
 '194676-117':['ybWT1gaPtJw',[7105,7116,7126,7137,7148],'crowded'],
 '194647-41':['tTd6cg2yZ78',[3059,3068,3078,3088],'edge'],
 '194650-25':['tN69WAzTwJI',[2517,2528,2539,2550],'crowded'],
 '194670-163':['Dz8xmnFSQJs',[5723,5734,5746],'wall'],
 '194673-48':['zaCl5zbZmfc',[2737,2746,2755,2764],'corner'],
 '194682-74':['UBD9EnaK9jE',[5111,5121,5130,5140],'corner'],
 '194684-24':['BFg89hcudy4',[2809,2819,2829,2838],'fallen'],
 '194688-13':['UwwIxk0DsfU',[1412,1421,1431,1441],'corner'],
 '194693-62':['v5Md055MEQo',[3441,3451,3461,3470],'corner'],
 '194694-7':['SxeRmJxI30c',[2040,2051,2062,2074],'bench'],
 '194638-31':['r7fCiGAMU3w',[3332,3343,3354,3365],'restart'],
 '194648-101':['tadc1bC4AGE',[6951,6961,6971,6981,6991,7001],'before'],
 '194689-106':['A-s9HrFOYUg',[6145,6155,6164,6174,6184],'edge'],
 '194689-140':['A-s9HrFOYUg',[7210,7219,7229,7239],'crowded'],
 '194638-5':['r7fCiGAMU3w',[2083,2094,2105,2116],'wide'],
 '194648-26':['tadc1bC4AGE',[3179,3189,3199,3209],'touch'],
 '194672-8':['5axKMopyqOw',[2057,2068,2079,2090,2100],'counter'],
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

// The edition was checked but we could not locate these events by game clock.
export function missingClock(r){
 if(r.key==='194640-50'&&r.edition==='tKhQ8hzCMxE')
  return 'El encuadre de las vistas previas oculta el reloj. Centro sin localizar.|Preview crop hides the clock. Cross not located.|Horloge hors cadre. Centre non localisé.|Uhr außerhalb des Vorschaubilds. Flanke nicht lokalisiert.|الساعة خارج إطار المعاينة. لم تُحدّد العرضية.';
 if(r.key==='194689-24'&&r.edition==='A-s9HrFOYUg')
  return 'Reloj borroso en las vistas previas. Centro sin localizar.|Blurred preview clock. Cross not located.|Horloge floue. Centre non localisé.|Uhr in Vorschau unscharf. Flanke nicht lokalisiert.|الساعة غير واضحة. لم تُحدّد العرضية.';
}
