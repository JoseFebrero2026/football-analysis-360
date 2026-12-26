// ISL 2026/27, 26 Dec. Search windows from the English broadcast's automatic
// subtitles, checked against the match log. Not ball contacts, clips or verdicts.
// [feed, match clock at end, first and last search labels, review question]
const windows={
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
export function narration(row){
 const entry=Object.hasOwn(windows,row.key)&&windows[row.key];
 if(!entry||entry[0]!==row.edition||row.key.split('-')[0]!==String(row.match)||
    row.end[2]!=='Foul'||row.end[3]!==entry[1])return null;
 const [,,start,end,question]=entry;
 return {start,end,question};
}
