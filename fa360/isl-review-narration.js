// ISL 2026/27, 26 Dec. Search windows from the English broadcast's automatic
// subtitles, checked against the match log. Not ball contacts, clips or verdicts.
// [feed, match clock at end, first and last search labels, review question]
// A cross and the next shot can belong to separate possessions.
// Priority indicates a search order only. It is not a tactical verdict.
const priority=new Set(['194653-4','194638-5','194638-92','194648-26','194648-101','194672-38']);
const windows={
 '194653-4':['raS61rqsQQI',217,1322,1350,
  '¿Intercepta Korou el córner en corto e inicia una carrera antes de la falta de Bhutia?|Does Korou intercept the short corner and run before Bhutia fouls him?|Korou intercepte-t-il le corner court et démarre-t-il avant la faute de Bhutia ?|Fängt Korou die kurze Ecke ab und startet vor Bhutias Foul?|هل قطع كورو الركنية القصيرة وانطلق قبل مخالفة بهوتيا؟'],
 '194638-5':['r7fCiGAMU3w',188,2088,2115,
  '¿Gurmeet controla el centro de Zeljković y saca antes del tiro posterior de Chhangte?|Does Gurmeet claim Zeljković’s cross and release before Chhangte’s later shot?|Gurmeet capte-t-il le centre de Zeljković et relance-t-il avant le tir de Chhangte ?|Fängt Gurmeet die Flanke von Zeljković und eröffnet vor Chhangtes späterem Schuss neu?|هل أمسك غورميت بعرضية زيليكوفيتش ووزع الكرة قبل تسديدة تشانغتي اللاحقة؟'],
 '194638-23':['r7fCiGAMU3w',917,2822,2851,
  'Tras el bloqueo de Alberto, ¿Apuia logra salir de la presión de Ajaraie?|After Alberto’s block, does Apuia escape Ajaraie’s pressure?|Après le contre d’Alberto, Apuia échappe-t-il au pressing d’Ajaraie ?|Kann sich Apuia nach Albertos Block von Ajaraie lösen?|هل خرج أبويا من ضغط أجاراي بعد صد ألبرتو للتسديدة؟'],
 '194638-31':['r7fCiGAMU3w',1432,3334,3359,
  'Tras el cabezazo, ¿controla NorthEast antes de la falta cerca del área?|After the header, do NorthEast gain control before the foul near the box?|Après la tête, NorthEast contrôle-t-il avant la faute près de la surface ?|Kontrolliert NorthEast nach dem Kopfball den Ball vor dem Foul am Strafraum?|هل سيطر نورث إيست بعد الرأسية وقبل المخالفة قرب المنطقة؟'],
 '194638-92':['r7fCiGAMU3w',4164,7263,7288,
  'Tras el bloqueo del tiro de Barla, ¿conduce Figueira antes del choque con Pramveer?|After Barla’s shot is blocked, does Figueira carry before the collision with Pramveer?|Après le tir contré de Barla, Figueira conduit-il le ballon avant le choc avec Pramveer ?|Geht Figueira nach Barlas geblocktem Schuss vor dem Zusammenstoß mit Pramveer ins Dribbling?|هل تقدم فيغيرا بالكرة بعد صد تسديدة بارلا وقبل الاصطدام ببرامفير؟'],
 '194638-95':['r7fCiGAMU3w',4236,7342,7369,
  '¿Moyano llega a enlazar la salida antes de la falta de Liston?|Does Moyano link the break before Liston’s foul?|Moyano lance-t-il la sortie avant la faute de Liston ?|Leitet Moyano vor Listons Foul den Angriff ein?|هل بدأ مويانو الخروج بالكرة قبل مخالفة ليستون؟'],
 '194648-26':['tadc1bC4AGE',1295,3185,3215,
  '¿El saque rápido de Kadir llega a Vincy y termina el ataque con su centro sin remate?|Does Kadir’s quick release reach Vincy and end with his cross without a shot?|La relance rapide de Kadir trouve-t-elle Vincy puis le centre reste-t-il sans tir ?|Erreicht Kadirs schneller Abwurf Vincy und bleibt dessen Flanke ohne Abschluss?|هل وصل توزيع قادر السريع إلى فينسي وانتهت الهجمة بعرضيته دون تسديدة؟'],
 '194648-101':['tadc1bC4AGE',3969,6976,7005,
  '¿Churchill controla y progresa antes de la falta de Lhungdim o sigue en disputa el balón?|Do Churchill gain control and advance before Lhungdim’s foul or is the ball contested?|Churchill contrôle-t-il et avance-t-il avant la faute de Lhungdim ou le ballon est-il disputé ?|Kommt Churchill vor Lhungdims Foul kontrolliert voran oder ist der Ball noch umkämpft?|هل تقدم تشرشل بالكرة قبل مخالفة لونغديم أم ظلت الكرة محل تنافس؟'],
 '194672-8':['5axKMopyqOw',278,2057,2083,
  '¿Punjab mantiene la posesión entre el centro de Planas y su tiro posterior? Sigue la segunda jugada.|Do Punjab keep possession between Planas’s cross and his later shot? Follow the second ball.|Le Punjab garde-t-il le ballon entre le centre de Planas et son tir ? Suivre le second ballon.|Behält Punjab zwischen der Flanke von Planas und seinem Schuss den Ball? Zweiten Ball prüfen.|هل احتفظ البنجاب بالكرة بين عرضية بلاناس وتسديدته اللاحقة؟ تابع الكرة الثانية.'],
 '194672-38':['5axKMopyqOw',1987,3773,3797,
  '¿NorthEast avanza durante la ventaja antes de que el árbitro vuelva a la falta de Lhungdim?|Do NorthEast advance during advantage before play returns to Lhungdim’s foul?|NorthEast progresse-t-il pendant l’avantage avant le retour à la faute de Lhungdim ?|Kommt NorthEast während des Vorteils voran, bevor Lhungdims Foul geahndet wird?|هل تقدم نورث إيست أثناء إتاحة الفرصة قبل الرجوع لمخالفة لونغديم؟'],
 '194685-36':['qg-2RG0C8Ck',1937,3393,3416,
  'Tras el córner, ¿controla Ortiz antes de la presión de Vincy?|After the corner, does Ortiz control before Vincy presses?|Après le corner, Ortiz contrôle-t-il avant le pressing de Vincy ?|Kontrolliert Ortiz den Ball nach der Ecke vor Vincys Pressing?|هل سيطر أورتيز بعد الركنية قبل ضغط فينسي؟'],
 '194665-68':['KDvN0-x_IeM',3312,6093,6118,
  'Entre el despeje de Jhingan y la nueva intervención de Jithin, ¿llega a controlar Goa?|Does Goa gain control between Jhingan’s clearance and Jithin’s next touch?|Goa contrôle-t-il entre le dégagement de Jhingan et le retour de Jithin ?|Kommt Goa zwischen Jhingans Klärung und Jithins nächster Aktion in Ballbesitz?|هل سيطر غوا بين إبعاد جينغان وعودة الكرة إلى جيثين؟'],
 '194665-109':['KDvN0-x_IeM',5082,7868,7886,
  '¿El portero asegura el rechace antes de la entrada de Ethyan?|Does the keeper secure the rebound before Ethyan’s challenge?|Le gardien maîtrise-t-il le ballon avant le duel avec Ethyan ?|Sichert der Torwart den Abpraller vor Ethyans Einsatz?|هل أمسك الحارس بالكرة المرتدة قبل تدخل إيثيان؟'],
 '194679-52':['JTWVWk4gnXU',2152,3185,3200,
  'Tras la parada de Bob Jackson, ¿hay una salida o solo disputa del rechace?|After Bob Jackson’s save, is there a break or just a loose ball duel?|Après l’arrêt de Bob Jackson, y a-t-il une relance ou un duel sur le ballon repoussé ?|Nach Bob Jacksons Parade, gibt es einen Gegenangriff oder nur einen Zweikampf um den Abpraller?|هل بدأ هجوم بعد تصدي بوب جاكسون أم كان هناك صراع على الكرة المرتدة فقط؟'],
 '194669-85':['mqe2MK5Flw0',3315,5370,5396,
  '¿Se detiene el juego por el choque de cabezas tras el córner de Luna antes de que Goa salga?|Does the clash of heads after Luna’s corner stop play before Goa break?|Le choc de têtes après le corner de Luna arrête-t-il le jeu avant la relance de Goa ?|Stoppt der Kopfzusammenstoß nach Lunas Ecke das Spiel vor Goas Gegenangriff?|هل أوقف تصادم الرأسين بعد ركنية لونا اللعب قبل انطلاق غوا؟'],
 '194675-17':['sZXF1bHiSnY',767,2637,2663,
  '¿Se sanciona el contacto en el área antes de que Goa controle el balón?|Is contact in the box penalised before Goa gain control?|Le contact dans la surface est-il sanctionné avant le contrôle de Goa ?|Wird der Kontakt im Strafraum vor Goas Ballkontrolle geahndet?|هل احتسب الحكم المخالفة داخل المنطقة قبل سيطرة غوا؟'],
 '194656-42':['k178PJ6DfII',1980,2887,2916,
  '¿Inter Kashi inicia la salida antes del empujón de Nemil a Thoi?|Do Inter Kashi break before Nemil pushes Thoi?|Inter Kashi lance-t-il le contre avant la poussette de Nemil sur Thoi ?|Startet Inter Kashi den Konter, bevor Nemil Thoi schubst?|هل بدأ إنتر كاشي الهجوم قبل دفع نيميل لتوي؟'],
 '194656-66':['k178PJ6DfII',2761,4622,4646,
  'Entre el remate de Vallejo y el choque Chiki–Vaz, ¿controla Inter Kashi?|Do Inter Kashi gain control between Vallejo’s shot and the Chiki–Vaz collision?|Inter Kashi contrôle-t-il entre le tir de Vallejo et le choc Chiki–Vaz ?|Kontrolliert Inter Kashi zwischen Vallejos Schuss und dem Zusammenstoß von Chiki und Vaz den Ball?|هل سيطر إنتر كاشي بين تسديدة فاييخو واصطدام تشيكي بفاز؟'],
 '194656-110':['k178PJ6DfII',5009,6872,6893,
  'Tras el centro de Hitesh, comprueba la mano registrada y si Goa llega a controlar.|After Hitesh’s cross, check the reported handball and whether Goa gain control.|Après le centre de Hitesh, vérifier la main signalée et la maîtrise du ballon par Goa.|Nach Hiteshs Flanke das gemeldete Handspiel und Goas Ballkontrolle überprüfen.|تحقق من لمسة اليد المسجلة وسيطرة غوا بعد عرضية هيتيش.'],
 '194659-69':['Pk5JUphLm5o',3276,6314,6341,
  'Tras el centro de Williams, ¿el despeje permite a Goa enlazar un pase?|Does the clearance after Williams’ cross lead to a Goa pass?|Après le centre de Williams, le dégagement permet-il une passe de Goa ?|Kann Goa nach der Abwehr von Williams’ Flanke einen Pass spielen?|هل أتاح إبعاد عرضية ويليامز تمريرة لغوا؟'],
 '194659-113':['Pk5JUphLm5o',5240,8254,8279,
  'Tras el centro de Perovic, verifica la posible mano y cómo se reanuda el juego.|Check the possible handball and restart after Perovic’s cross.|Vérifier la main éventuelle et la reprise après le centre de Perovic.|Mögliches Handspiel und Spielfortsetzung nach Perovics Flanke prüfen.|تحقق من احتمال لمس الكرة باليد وكيفية استئناف اللعب بعد عرضية بيروفيتش.']
};
const crosses=new Set(['194638-5','194648-26','194672-8']);
export function narration(row){
 const entry=Object.hasOwn(windows,row.key)&&windows[row.key];
 if(!entry||entry[0]!==row.edition||row.key.split('-')[0]!==String(row.match)||
    row.end[2]!== (crosses.has(row.key)?'Cross':'Foul')||row.end[3]!==entry[1])return null;
 const [,,start,end,question]=entry;
 return {start,end,question,priority:priority.has(row.key)};
}
