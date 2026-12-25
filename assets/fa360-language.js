/* Local interface catalogue. No submission of text, clips or account details. */
(()=>{
'use strict';
const root=document.documentElement,key='fa360.ui.language',names={es:'Español',en:'English',fr:'Français',de:'Deutsch',ar:'العربية'};
const data=[["Idioma","Language","Langue","Sprache","اللغة"],
["Analítica avanzada","Advanced analytics","Analyses avancées","Erweiterte Analyse","التحليلات المتقدمة"],
["Portada","Home","Accueil","Startseite","الرئيسية"],
["Inicio","Home","Accueil","Startseite","الرئيسية"],
["Competiciones","Competitions","Compétitions","Wettbewerbe","البطولات"],
["Competición","Competition","Compétition","Wettbewerb","البطولة"],
["Comparar equipos","Compare teams","Comparer les équipes","Teams vergleichen","مقارنة الفرق"],
["Estadísticas de liga","League statistics","Statistiques du championnat","Ligastatistiken","إحصائيات الدوري"],
["Jugadores","Players","Joueurs","Spieler","اللاعبون"],
["Comparar jugadores","Compare players","Comparer les joueurs","Spieler vergleichen","مقارنة اللاعبين"],
["Ligas del proyecto","Leagues","Championnats","Ligen","الدوريات"],
["India y Libia","India and Libya","Inde et Libye","Indien und Libyen","الهند وليبيا"],
["India","India","Inde","Indien","الهند"],
["Libia","Libya","Libye","Libyen","ليبيا"],
["Abrir India","Open India","Voir l’Inde","Indien öffnen","عرض الهند"],
["Abrir Libia","Open Libya","Voir la Libye","Libyen öffnen","عرض ليبيا"],
["Análisis de equipos","Team analysis","Analyse des équipes","Teamanalyse","تحليل الفرق"],
["Informes para el cuerpo técnico","Coaching staff reports","Rapports pour le staff technique","Berichte für den Trainerstab","تقارير الجهاز الفني"],
["Prepara el análisis del rival, compara futbolistas y elabora informes para el cuerpo técnico. Cada consulta conserva su competición, temporada y fuentes.","Study opponents, compare players and prepare reports for the coaching staff. Each view identifies the competition, season and sources.","Étudiez l’adversaire, comparez les joueurs et préparez les rapports pour le staff. Chaque vue indique la compétition, la saison et les sources.","Analysieren Sie Gegner, vergleichen Sie Spieler und erstellen Sie Berichte für den Trainerstab. Jede Ansicht zeigt Wettbewerb, Saison und Quellen.","حلّل المنافس وقارن اللاعبين وأعدّ تقارير للجهاز الفني. يُعرض مع كل تحليل اسم البطولة والموسم والمصادر."],
["Analizar equipos","Analyse teams","Analyser les équipes","Teams analysieren","تحليل الفرق"],
["Equipos de Libia","Libyan teams","Équipes libyennes","Libysche Teams","فرق ليبيا"],
["Analizar jugadores","Analyse players","Analyser les joueurs","Spieler analysieren","تحليل اللاعبين"],
["Analizar partidos","Analyse matches","Analyser les matchs","Spiele analysieren","تحليل المباريات"],
["Proyecto CSU Análisis aplicado al Fútbol","CSU project in applied football analysis","Projet CSU d’analyse appliquée au football","CSU-Projekt zur angewandten Fußballanalyse","مشروع CSU للتحليل التطبيقي لكرة القدم"],
["Ver el flujo de trabajo","View workflow","Voir les étapes","Arbeitsablauf ansehen","عرض خطوات العمل"],
["Temporada 2026/27","2026/27 season","Saison 2026/27","Saison 2026/27","موسم 2026/27"],
["Resultados","Results","Résultats","Ergebnisse","النتائج"],
["Ejemplo de seguimiento","Team in focus","Exemple de suivi","Team im Fokus","نموذج للمتابعة"],
["13 clubes documentados","13 clubs covered","13 clubs couverts","13 erfasste Vereine","تغطية 13 نادياً"],
["Elige un club en el módulo de equipos. Este balance muestra los resultados incluidos de FC Goa.","Select a club in the teams section. This summary covers the available FC Goa results.","Choisissez un club dans la rubrique des équipes. Ce bilan reprend les résultats disponibles du FC Goa.","Wählen Sie einen Verein im Teambereich. Diese Bilanz zeigt die erfassten Ergebnisse von FC Goa.","اختر نادياً من قسم الفرق. يعرض هذا الملخص نتائج غوا المتاحة."],
["Partidos de FC Goa","FC Goa matches","Matchs du FC Goa","Spiele von FC Goa","مباريات غوا"],
["Victorias","Wins","Victoires","Siege","انتصارات"],
["Empates","Draws","Nuls","Unentschieden","تعادلات"],
["Derrotas","Losses","Défaites","Niederlagen","هزائم"],
["Ver clasificación oficial ISL","Official ISL standings","Classement officiel de l’ISL","Offizielle ISL-Tabelle","الترتيب الرسمي للدوري"],
["Volver a consultar resultados","Refresh results","Actualiser les résultats","Ergebnisse aktualisieren","تحديث النتائج"],
["COMPETICIÓN ACTUAL","Current competition","Compétition en cours","Aktueller Wettbewerb","البطولة الحالية"],
["Seguimiento de equipos","Team monitoring","Suivi des équipes","Teamübersicht","متابعة الفرق"],
["Resultados y estadísticas de la temporada. Mapas de calor y remates en los encuentros con evidencia incorporada.","Season results and statistics. Heatmaps and shots for matches with event data.","Résultats et statistiques de la saison. Cartes de chaleur et tirs pour les matchs documentés.","Saisonergebnisse und Statistiken. Heatmaps und Abschlüsse für Spiele mit Ereignisdaten.","نتائج الموسم وإحصائياته وخرائط الحرارة والتسديدات للمباريات التي تتوفر بياناتها."],
["COMPARATIVA COLECTIVA","Team comparison","Comparaison des équipes","Teamvergleich","مقارنة الفرق"],
["Compara dos equipos de la misma liga y temporada.","Compare two teams in the same league and season.","Comparez deux équipes du même championnat et de la même saison.","Vergleichen Sie zwei Teams derselben Liga und Saison.","قارن فريقين في نفس الدوري والموسم."],
["Datos de la competición","Competition data","Données de la compétition","Wettbewerbsdaten","بيانات البطولة"],
["Compara puntos, goles, remates y ocasiones por partido, con la fecha de cobertura de cada indicador.","Compare points, goals, shots and chances per match, with coverage dates for each metric.","Comparez les points, buts, tirs et occasions par match avec les dates de couverture.","Vergleichen Sie Punkte, Tore, Abschlüsse und Chancen pro Spiel mit Datenstand je Kennzahl.","قارن النقاط والأهداف والتسديدات والفرص لكل مباراة مع تاريخ تغطية كل مؤشر."],
["ANÁLISIS INDIVIDUAL","Player analysis","Analyse individuelle","Spieleranalyse","التحليل الفردي"],
["Jugadores e histórico","Players and history","Joueurs et historique","Spieler und Historie","اللاعبون والسجل السابق"],
["Jugadores de campo y porteros ISL 2026/27, con fuentes y partidos publicados. Fichas archivadas e histórico privado según cobertura.","ISL 2026/27 outfield players and goalkeepers, with sources and matches. Archived profiles and private history where available.","Joueurs et gardiens de l’ISL 2026/27, avec sources et matchs. Fiches archivées et historique privé selon disponibilité.","Feldspieler und Torhüter der ISL 2026/27 mit Quellen und Spielen. Archivierte Profile und private Daten je nach Verfügbarkeit.","لاعبو الميدان وحراس المرمى في موسم 2026/27 مع المصادر والمباريات. الملفات المؤرشفة والسجل الخاص حسب التوافر."],
["COMPARACIÓN INDIVIDUAL","Player comparison","Comparaison individuelle","Spielervergleich","مقارنة اللاعبين"],
["Hasta cinco jugadores: totales o valores por partido, barras, gráfico de dos ejes e informe PDF con sus fuentes.","Compare up to five players with totals or per-match data, bars, scatter plots and a PDF report with sources.","Jusqu’à cinq joueurs, totaux ou valeurs par match, barres, nuage de points et rapport PDF avec sources.","Bis zu fünf Spieler, Gesamtwerte oder Werte pro Spiel, Balken, Streudiagramm und PDF-Bericht mit Quellen.","قارن حتى خمسة لاعبين بالإجماليات أو المعدلات لكل مباراة مع رسوم بيانية وتقرير PDF بالمصادر."],
["Del análisis a la toma de decisiones","From analysis to decision-making","De l’analyse à la décision","Von der Analyse zur Entscheidung","من التحليل إلى اتخاذ القرار"],
["Espacio de trabajo","Workspace","Espace de travail","Arbeitsbereich","مساحة العمل"],
["Abrir portada pública","Open public homepage","Accueil public","Zur öffentlichen Startseite","فتح الصفحة الرئيسية"],
["Base de datos viva","Live database","Base de données actualisée","Aktuelle Datenbank","قاعدة البيانات المحدثة"],
["Ligas","Leagues","Championnats","Ligen","الدوريات"],
["Equipos","Teams","Équipes","Teams","الفرق"],
["Mapas","Maps","Cartes","Karten","الخرائط"],
["Vídeos","Videos","Vidéos","Videos","مقاطع الفيديو"],
["Vídeo","Video","Vidéo","Video","الفيديو"],
["Análisis","Analysis","Analyse","Analyse","التحليل"],
["Plataforma de análisis","Analysis platform","Plateforme d’analyse","Analyseplattform","منصة التحليل"],
["Proyecto CSU","CSU project","Projet CSU","CSU-Projekt","مشروع CSU"],
["Proyecto CSU 2026","CSU project 2026","Projet CSU 2026","CSU-Projekt 2026","مشروع CSU لعام 2026"],
["Acceso privado","Private access","Accès privé","Privater Zugang","الدخول الخاص"],
["Entra con tu usuario de FOOTBALL ANALYSIS 360°.","Sign in with your FOOTBALL ANALYSIS 360° account.","Connectez-vous à votre compte FOOTBALL ANALYSIS 360°.","Mit Ihrem Konto bei FOOTBALL ANALYSIS 360° anmelden.","سجّل الدخول بحسابك في FOOTBALL ANALYSIS 360°."],
["Volver a la portada pública","Back to public homepage","Retour à l’accueil public","Zur öffentlichen Startseite","العودة إلى الصفحة الرئيسية"],
["Centro de scouting público","Public scouting hub","Espace public de recrutement","Öffentlicher Scoutingbereich","قسم الاستكشاف العام"],
["Correo electrónico","Email","Adresse e-mail","E-Mail","البريد الإلكتروني"],
["Contraseña","Password","Mot de passe","Passwort","كلمة المرور"],
["Iniciar sesión","Sign in","Connexion","Anmelden","تسجيل الدخول"],
["Espacio privado","Private workspace","Espace privé","Privater Bereich","المساحة الخاصة"],
["Partidos y goles 2026/27","Matches and goals 2026/27","Matchs et buts 2026/27","Spiele und Tore 2026/27","مباريات وأهداف 2026/27"],
["Rival","Opponent","Adversaire","Gegner","المنافس"],
["Estudio individual","Player study","Étude individuelle","Einzelanalyse","دراسة اللاعب"],
["Directorio de jugadores","Player directory","Annuaire des joueurs","Spielerverzeichnis","دليل اللاعبين"],
["Análisis visual de equipos","Visual team analysis","Analyse visuelle des équipes","Visuelle Teamanalyse","التحليل المرئي للفرق"],
["Otras ligas","Other leagues","Autres championnats","Andere Ligen","دوريات أخرى"],
["Centro de mando de la","Competition hub for","Tableau de bord de la","Wettbewerbsübersicht","مركز متابعة"],
["Resultados, análisis de equipos, jugadores y vídeo oficial. El histórico individual está en Scouting.","Results, team analysis, players and official video. Player history is available in Scouting.","Résultats, analyse des équipes, joueurs et vidéos officielles. Retrouvez l’historique individuel dans Scouting.","Ergebnisse, Teamanalyse, Spieler und offizielle Videos. Spielerhistorien finden Sie unter Scouting.","النتائج وتحليل الفرق واللاعبين والفيديو الرسمي. سجل اللاعب متاح في قسم الاستكشاف."],
["Consultar ISL 2026/27","Explore ISL 2026/27","Explorer l’ISL 2026/27","ISL 2026/27 ansehen","استعراض الدوري 2026/27"],
["Resultados y goles por club","Results and goals by club","Résultats et buts par club","Ergebnisse und Tore je Verein","نتائج وأهداف كل نادٍ"],
["Análisis visual por equipo 2026/27","Team visuals 2026/27","Analyse par équipe 2026/27","Teamanalyse 2026/27","التحليل المرئي لكل فريق 2026/27"],
["Consultar vídeos oficiales","Watch official videos","Vidéos officielles","Offizielle Videos","مشاهدة الفيديوهات الرسمية"],
["Minutos por puesto y cambios","Minutes by role and changes","Minutes par poste et changements","Minuten je Position und Wechsel","الدقائق حسب المركز والتغييرات"],
["Progresión y creación por posición","Progression and creation by position","Progression et création par poste","Spielaufbau und Kreation je Position","التقدم وصناعة الفرص حسب المركز"],
["Comparar hasta cinco jugadores","Compare up to five players","Comparer jusqu’à cinq joueurs","Bis zu fünf Spieler vergleichen","مقارنة حتى خمسة لاعبين"],
["Comparar dos clubes de la ISL","Compare two ISL clubs","Comparer deux clubs de l’ISL","Zwei ISL-Vereine vergleichen","مقارنة ناديين من الدوري"],
["Fuentes y temporadas separadas","Separate sources and seasons","Sources et saisons séparées","Getrennte Quellen und Saisons","فصل المصادر والمواسم"],
["Resultados con fecha de consulta","Results with retrieval date","Résultats datés","Ergebnisse mit Abrufdatum","النتائج بتاريخ المراجعة"],
["análisis con corte propio","analysis with its own cutoff","date de couverture par analyse","Datenstand je Analyse","تاريخ تغطية خاص بكل تحليل"],
["Cobertura disponible, sin mezclar temporadas","Coverage by season","Couverture par saison","Abdeckung je Saison","التغطية حسب الموسم"],
["Consulta la cobertura y las fuentes disponibles para cada indicador.","Check coverage and sources for each metric.","Consultez la couverture et les sources de chaque indicateur.","Datenumfang und Quellen je Kennzahl ansehen.","اطّلع على التغطية ومصادر كل مؤشر."],
["Equipo","Team","Équipe","Team","الفريق"],
["Todos los equipos","All teams","Toutes les équipes","Alle Teams","كل الفرق"],
["Todos los clubes","All clubs","Tous les clubs","Alle Vereine","كل الأندية"],
["Todos los partidos","All matches","Tous les matchs","Alle Spiele","كل المباريات"],
["Todos los partidos de liga","All league matches","Tous les matchs du championnat","Alle Ligaspiele","كل مباريات الدوري"],
["Todos los jugadores","All players","Tous les joueurs","Alle Spieler","كل اللاعبين"],
["Todas las posiciones","All positions","Tous les postes","Alle Positionen","كل المراكز"],
["Todas","All","Toutes","Alle","الكل"],
["Todos","All","Tous","Alle","الكل"],
["Jugador","Player","Joueur","Spieler","اللاعب"],
["Partido","Match","Match","Spiel","المباراة"],
["Partidos","Matches","Matchs","Spiele","المباريات"],
["Temporada","Season","Saison","Saison","الموسم"],
["Posición","Position","Poste","Position","المركز"],
["Sistema inicial","Starting formation","Système initial","Startformation","التشكيل الأساسي"],
["Minutos mínimos","Minimum minutes","Minutes minimum","Mindestminuten","الحد الأدنى للدقائق"],
["Minutos","Minutes","Minutes","Minuten","الدقائق"],
["Localía","Venue","Lieu","Spielort","الملعب"],
["Ambas","Both","Tous","Beide","الكل"],
["Local","Home","Domicile","Heim","على أرضه"],
["Visitante","Away","Extérieur","Auswärts","خارج أرضه"],
["Participación","Appearance","Participation","Einsatz","المشاركة"],
["Titular","Starter","Titulaire","Startelf","أساسي"],
["Suplente","Substitute","Remplaçant","Einwechselspieler","بديل"],
["Desde el banquillo","Off the bench","Entré en jeu","Eingewechselt","من مقاعد البدلاء"],
["Puesto","Role","Poste","Position","الدور"],
["Sistema","Formation","Système","Formation","التشكيل"],
["Club","Club","Club","Verein","النادي"],
["Datos","Data","Données","Daten","البيانات"],
["Mostrar","Show","Afficher","Anzeigen","عرض"],
["Totales","Totals","Totaux","Gesamtwerte","الإجماليات"],
["Por 90 min","Per 90 min","Par 90 min","Pro 90 Min.","لكل 90 دقيقة"],
["Por partido","Per match","Par match","Pro Spiel","لكل مباراة"],
["Últimos 5","Last 5","5 derniers","Letzte 5","آخر 5"],
["Últimos 3","Last 3","3 derniers","Letzte 3","آخر 3"],
["Último","Latest","Dernier","Letztes","الأخيرة"],
["Con minutos","With minutes","Avec minutes jouées","Mit Einsatzzeit","شارك في اللعب"],
["Clasificar por","Rank by","Classer par","Sortieren nach","الترتيب حسب"],
["Buscar por nombre","Search by name","Rechercher par nom","Nach Namen suchen","البحث بالاسم"],
["Restablecer","Reset","Réinitialiser","Zurücksetzen","إعادة الضبط"],
["Fuentes","Sources","Sources","Quellen","المصادر"],
["Fuente","Source","Source","Quelle","المصدر"],
["Cobertura","Coverage","Couverture","Abdeckung","التغطية"],
["N/D","N/A","N/D","k. A.","غير متاح"],
["Comparación de jugadores","Player comparison","Comparaison des joueurs","Spielervergleich","مقارنة اللاعبين"],
["Eje horizontal","Horizontal axis","Axe horizontal","Horizontale Achse","المحور الأفقي"],
["Eje vertical","Vertical axis","Axe vertical","Vertikale Achse","المحور الرأسي"],
["Progresión y creación","Progression and creation","Progression et création","Spielaufbau und Kreation","التقدم وصناعة الفرص"],
["Pases progresivos completados","Completed progressive passes","Passes progressives réussies","Erfolgreiche progressive Pässe","التمريرات التقدمية الناجحة"],
["Pases completados al área","Completed passes into the box","Passes réussies dans la surface","Angekommene Pässe in den Strafraum","التمريرات الناجحة إلى منطقة الجزاء"],
["Pases progresivos","Progressive passes","Passes progressives","Progressive Pässe","التمريرات التقدمية"],
["Pases al área","Passes into the box","Passes dans la surface","Pässe in den Strafraum","التمريرات إلى منطقة الجزاء"],
["Pases completados al último tercio","Completed passes into the final third","Passes réussies vers le dernier tiers","Erfolgreiche Pässe ins letzte Drittel","التمريرات الناجحة إلى الثلث الأخير"],
["Pases clave","Key passes","Passes clés","Schlüsselpässe","التمريرات المفتاحية"],
["Pases al espacio completados","Completed through balls","Passes en profondeur réussies","Erfolgreiche Steilpässe","التمريرات البينية الناجحة"],
["Segundas asistencias","Secondary assists","Avant-dernières passes","Vorletzte Pässe","التمريرات قبل الحاسمة"],
["Partidos del equipo","Team matches","Matchs de l’équipe","Teamspiele","مباريات الفريق"],
["Grupo de posición","Position group","Groupe de postes","Positionsgruppe","مجموعة المراكز"],
["Posición de salida","Starting position","Poste initial","Startposition","المركز الأساسي"],
["Usar posición habitual","Use usual position","Poste habituel","Stammposition","المركز المعتاد"],
["Sistema propio","Team formation","Système de l’équipe","Eigene Formation","تشكيل الفريق"],
["Sistema rival","Opponent formation","Système adverse","Gegnerische Formation","تشكيل المنافس"],
["Localizar por club","Find by club","Rechercher par club","Nach Verein suchen","البحث حسب النادي"],
["Solo si ISL y FotMob coinciden en el sistema propio","Only when ISL and FotMob agree on team formation","Seulement si l’ISL et FotMob indiquent le même système","Nur bei gleicher Formation in ISL und FotMob","فقط عند تطابق تشكيل الفريق بين الدوري وFotMob"],
["Centro de scouting","Scouting hub","Espace de recrutement","Scoutingbereich","مركز الاستكشاف"],
["Ficha y vídeo","Profile and video","Fiche et vidéo","Profil und Video","الملف والفيديو"],
["Minutos por puesto","Minutes by position","Minutes par poste","Minuten je Position","الدقائق حسب المركز"],
["Bandas y relevos","Flanks and substitutions","Couloirs et remplacements","Flügel und Wechsel","الأطراف والتبديلات"],
["Suplentes revisados","Reviewed substitutes","Remplaçants étudiés","Analysierte Einwechselspieler","البدلاء الذين تمت مراجعتهم"],
["Eje central","Central axis","Axe central","Zentrum","المحور المركزي"],
["Laterales y carrileros","Full-backs and wing-backs","Latéraux et pistons","Außenverteidiger und Schienenspieler","الأظهرة وأظهرة الجناح"],
["Salidas de tres","Back-three build-up","Relance à trois","Dreieraufbau","البناء بثلاثة لاعبين"],
["Reajustes del medio","Midfield adjustments","Ajustements du milieu","Anpassungen im Mittelfeld","تعديلات وسط الملعب"],
["Ataque","Attack","Attaque","Angriff","الهجوم"],
["Relevos en ataque","Attacking substitutions","Remplacements en attaque","Offensivwechsel","التبديلات الهجومية"],
["Toda la liga","Whole league","Tout le championnat","Gesamte Liga","الدوري بأكمله"],
["Revisiones anteriores y otros filtros","Previous reviews and filters","Études précédentes et filtres","Frühere Analysen und Filter","المراجعات السابقة والفلاتر"],
["Apariciones por jugador","Appearances per player","Matchs par joueur","Einsätze je Spieler","المشاركات لكل لاعب"],
["Evidencia","Evidence","Éléments vérifiés","Belege","الأدلة"],
["Minutos seleccionados","Selected minutes","Minutes retenues","Ausgewählte Minuten","الدقائق المختارة"],
["Minutos documentados","Documented minutes","Minutes documentées","Dokumentierte Minuten","الدقائق الموثقة"],
["Minutos por confirmar","Minutes pending review","Minutes à confirmer","Ungeprüfte Minuten","الدقائق قيد المراجعة"],
["Minutos pendientes","Pending minutes","Minutes en attente","Offene Minuten","الدقائق المتبقية"],
["Puesto y minutos","Role and minutes","Poste et minutes","Position und Minuten","المركز والدقائق"],
["Puesto inicial","Starting role","Poste initial","Startposition","المركز الأساسي"],
["Sin puesto","Unassigned","Poste non attribué","Nicht zugeordnet","غير محدد"],
["Pendiente","Pending","En attente","Offen","قيد المراجعة"],
["Portero","Goalkeeper","Gardien","Torwart","حارس مرمى"],
["Central","Centre-back","Défenseur central","Innenverteidiger","قلب دفاع"],
["Lateral","Full-back","Latéral","Außenverteidiger","ظهير"],
["Mediocentro","Central midfielder","Milieu central","Zentraler Mittelfeldspieler","لاعب وسط"],
["Medio defensivo","Defensive midfielder","Milieu défensif","Defensiver Mittelfeldspieler","وسط دفاعي"],
["Pivote único","Single pivot","Sentinelle","Alleiniger Sechser","محور ارتكاز وحيد"],
["Central en línea de tres","Middle centre-back","Défenseur axial à trois","Mittlerer Innenverteidiger","قلب الدفاع الأوسط في خط ثلاثي"],
["Medio central en línea de tres","Middle of midfield three","Milieu axial à trois","Zentrum im Dreiermittelfeld","وسط مركزي في خط ثلاثي"],
["Mediapunta","Attacking midfielder","Milieu offensif","Offensiver Mittelfeldspieler","وسط هجومي"],
["Extremo","Winger","Ailier","Flügelspieler","جناح"],
["Delantero","Forward","Attaquant","Stürmer","مهاجم"],
["Delantero centro","Centre-forward","Avant-centre","Mittelstürmer","رأس حربة"],
["Segundo delantero","Second striker","Second attaquant","Hängende Spitze","مهاجم ثانٍ"],
["Balón parado","Set pieces","Coups de pied arrêtés","Standards","الكرات الثابتة"],
["Goles","Goals","Buts","Tore","الأهداف"],
["Remates","Shots","Tirs","Abschlüsse","التسديدات"],
["Ver goles","Watch goals","Voir les buts","Tore ansehen","مشاهدة الأهداف"],
["Partidos completos y directos","Full matches and live streams","Matchs complets et directs","Ganze Spiele und Livestreams","المباريات الكاملة والبث المباشر"],
["Informe de rival","Opposition report","Rapport sur l’adversaire","Gegnerbericht","تقرير المنافس"],
["SOLO LIGA","League only","Championnat uniquement","Nur Liga","الدوري فقط"],
["Cortes de balón parado","Set-piece clips","Extraits de phases arrêtées","Standardszenen","مقاطع الكرات الثابتة"],
["Tipo de acción","Event type","Type d’action","Aktionstyp","نوع اللقطة"],
["Córners","Corners","Corners","Eckbälle","الركلات الركنية"],
["Goles tras córner","Goals from corners","Buts sur corner","Tore nach Ecken","أهداف بعد ركنية"],
["Saques de banda","Throw-ins","Touches","Einwürfe","رميات التماس"],
["Faltas directas","Direct free kicks","Coups francs directs","Direkte Freistöße","الركلات الحرة المباشرة"],
["Otras ABP","Other set pieces","Autres phases arrêtées","Andere Standards","كرات ثابتة أخرى"],
["Penaltis","Penalties","Penalties","Elfmeter","ركلات الجزاء"],
["Abrir sala sin anuncios de YouTube","Open room without YouTube ads","Ouvrir la salle sans publicité YouTube","Raum ohne YouTube-Werbung öffnen","فتح قاعة دون إعلانات يوتيوب"],
["Sala sin anuncios de YouTube","Room without YouTube ads","Salle sans publicité YouTube","Raum ohne YouTube-Werbung","قاعة دون إعلانات يوتيوب"],
["Solo archivos del dispositivo","Device files only","Fichiers locaux uniquement","Nur lokale Dateien","ملفات الجهاز فقط"],
["Preparar una sesión","Prepare a session","Préparer une séance","Sitzung vorbereiten","إعداد جلسة"],
["Elige un partido o varios clips","Choose a match or several clips","Choisir un match ou des extraits","Spiel oder Clips auswählen","اختر مباراة أو عدة مقاطع"],
["Seleccionar vídeos","Select videos","Choisir des vidéos","Videos auswählen","اختيار الفيديوهات"],
["Ver sesión","Play session","Lire la séance","Sitzung abspielen","تشغيل الجلسة"],
["Proyectar","Present","Projeter","Präsentieren","عرض"],
["Orden de reproducción","Playback order","Ordre de lecture","Wiedergabereihenfolge","ترتيب التشغيل"],
["Añadir vídeos","Add videos","Ajouter des vidéos","Videos hinzufügen","إضافة فيديوهات"],
["Subir","Move up","Monter","Nach oben","أعلى"],
["Bajar","Move down","Descendre","Nach unten","أسفل"],
["Otro corte","Another clip","Autre extrait","Weiterer Clip","مقطع آخر"],
["Quitar","Remove","Retirer","Entfernen","حذف"],
["Guardar guion","Save playlist","Enregistrer la liste","Liste speichern","حفظ قائمة التشغيل"],
["Abrir guion","Open playlist","Ouvrir la liste","Liste öffnen","فتح قائمة التشغيل"],
["Anterior","Previous","Précédent","Zurück","السابق"],
["Siguiente","Next","Suivant","Weiter","التالي"],
["Volver a la videoteca","Back to video library","Retour à la vidéothèque","Zur Videothek","العودة إلى مكتبة الفيديو"],
["Pizarra de Goa","Goa tactics board","Tableau tactique de Goa","Goa-Taktiktafel","لوحة غوا التكتيكية"],
["Videoteca","Video library","Vidéothèque","Videothek","مكتبة الفيديو"],
["Clasificación","Standings","Classement","Tabelle","الترتيب"],
["Estadísticas avanzadas","Advanced statistics","Statistiques avancées","Erweiterte Statistiken","إحصائيات متقدمة"],
["Posición documentada","Documented position","Poste documenté","Dokumentierte Position","المركز الموثق"],
["Misma posición y sistema inicial. Solo se suman tramos documentados. Las tasas describen la muestra seleccionada, no la temporada completa.","Same role and starting formation. Only documented spells count. Rates describe this sample, not the entire season.","Même poste et même système initial. Seules les périodes documentées comptent. Les taux concernent cet échantillon et non la saison complète.","Gleiche Position und Startformation. Nur dokumentierte Abschnitte zählen. Die Raten beziehen sich auf diese Auswahl, nicht auf die gesamte Saison.","تقتصر المقارنة على المركز نفسه والتشكيل الأساسي نفسه. تُحتسب الفترات الموثقة فقط. تمثل المعدلات العينة المحددة وليس الموسم بأكمله."],
["Tasa por 90 minutos","Rate per 90 minutes","Taux par 90 minutes","Rate pro 90 Minuten","المعدل لكل 90 دقيقة"],
["Aciertos","Completed","Réussies","Erfolgreich","الناجحة"],
["Intentos","Attempted","Tentatives","Versuche","المحاولات"],
["Mediana del grupo","Group median","Médiane du groupe","Median der Gruppe","وسيط المجموعة"],
["Sin muestra con estos filtros","No sample for these filters","Aucun résultat pour ces filtres","Keine Daten für diese Filter","لا توجد عينة بهذه الفلاتر"],
["Ver tramos","View spells","Voir les périodes","Abschnitte ansehen","عرض الفترات"],
["Otros indicadores","More metrics","Autres indicateurs","Weitere Kennzahlen","مؤشرات أخرى"],
["Seleccionar liga","Choose league","Choisir un championnat","Liga auswählen","اختيار الدوري"],
["Selecciona un equipo","Select a team","Choisir une équipe","Team auswählen","اختر فريقاً"],
["Seleccionar equipo","Select team","Choisir l’équipe","Team auswählen","اختيار الفريق"],
["Selecciona un club","Select a club","Choisir un club","Verein auswählen","اختر نادياً"],
["Todos los sistemas","All formations","Tous les systèmes","Alle Formationen","كل التشكيلات"],
["Todos los puestos","All roles","Tous les postes","Alle Positionen","كل المراكز"],
["Resultados actuales","Current results","Résultats actuels","Aktuelle Ergebnisse","النتائج الحالية"],
["Informes","Reports","Rapports","Berichte","التقارير"],
["Análisis del rival","Opposition analysis","Analyse de l’adversaire","Gegneranalyse","تحليل المنافس"],
["Rival y equipos","Opponents and teams","Adversaires et équipes","Gegner und Teams","المنافسون والفرق"],
["Comparativa de equipos","Team comparison","Comparaison des équipes","Teamvergleich","مقارنة الفرق"],
["Estudio histórico ISL","ISL archive","Archives de l’ISL","ISL-Archiv","أرشيف الدوري"],
["Inicio FA360","FA360 home","Accueil FA360","FA360 Startseite","الرئيسية FA360"],
["Almacén estadístico","Statistics database","Base statistique","Statistikdatenbank","قاعدة الإحصائيات"],
["Búsqueda de jugadores","Player search","Recherche de joueurs","Spielersuche","البحث عن اللاعبين"],
["Comparar dos equipos","Compare two teams","Comparer deux équipes","Zwei Teams vergleichen","مقارنة فريقين"],
["Explorar los jugadores","Browse players","Explorer les joueurs","Spieler ansehen","تصفح اللاعبين"],
["Ejemplo de comparación","Sample comparison","Exemple de comparaison","Beispielvergleich","مثال للمقارنة"],
["Informe para el técnico","Coach report","Rapport pour l’entraîneur","Trainerbericht","تقرير المدرب"],
["Prepara tu análisis para el cuerpo técnico","Prepare your coaching report","Préparez votre analyse pour le staff","Analyse für den Trainerstab erstellen","أعدّ تحليلك للجهاز الفني"],
["Parte de un club o de una comparación de jugadores. Revisa los encuentros que aportan datos y guarda el informe con sus fuentes.","Start with a club or compare players. Check the included matches and save the report with its sources.","Choisissez un club ou comparez des joueurs. Vérifiez les matchs retenus et enregistrez le rapport avec ses sources.","Verein auswählen oder Spieler vergleichen. Prüfen Sie die Spiele und speichern Sie den Bericht mit Quellen.","اختر نادياً أو قارن اللاعبين ثم راجع المباريات المشمولة واحفظ التقرير مع مصادره."],
["Comenzar por los resultados actuales","Start with current results","Voir les résultats actuels","Aktuelle Ergebnisse aufrufen","ابدأ بالنتائج الحالية"],
["Selecciona un equipo de la ISL y revisa sus resultados incluidos y la fecha de consulta.","Select an ISL team to check its results and the retrieval date.","Choisissez une équipe de l’ISL pour consulter ses résultats et la date de mise à jour.","ISL-Team auswählen und Ergebnisse sowie Abrufdatum prüfen.","اختر فريقاً من الدوري لمراجعة نتائجه وتاريخ تحديثها."],
["Contrasta dos clubes o abre el análisis del rival. Revisa las estadísticas de temporada y la evidencia de cada partido.","Compare two clubs or open the opposition report. Review season statistics and match evidence.","Comparez deux clubs ou ouvrez l’analyse de l’adversaire. Vérifiez les statistiques et les données de chaque match.","Vergleichen Sie Vereine oder öffnen Sie die Gegneranalyse. Prüfen Sie die Saisonstatistik und die Daten je Spiel.","قارن ناديين أو افتح تحليل المنافس. راجع إحصائيات الموسم وأدلة كل مباراة."],
["Explora jugadores de campo y porteros; filtra por club o posición documentada.","Explore outfield players and goalkeepers by club or documented position.","Trouvez des joueurs et des gardiens par club ou poste documenté.","Feldspieler und Torhüter nach Verein oder belegter Position filtern.","استعرض لاعبي الميدان وحراس المرمى حسب النادي أو المركز الموثق."],
["Evidencia por partido","Match evidence","Données par match","Spieldaten","أدلة كل مباراة"],
["Campogramas por muestra","Pitch maps by sample","Cartes par échantillon","Spielfeldgrafiken je Auswahl","خرائط الملعب حسب العينة"],
["Entrega","Delivery","Livraison","Ausgabe","التسليم"],
["Recuperar la comparación","Reopen comparison","Revoir la comparaison","Vergleich öffnen","استرجاع المقارنة"],
["No se ha podido obtener un archivo válido de resultados. Puedes volver a consultar.","Results could not be verified. Please try again.","Impossible de vérifier les résultats. Réessayez.","Ergebnisse konnten nicht geprüft werden. Bitte erneut versuchen.","تعذر التحقق من النتائج. حاول مجدداً."],
["Balance de FC Goa no disponible en el archivo consultado.","FC Goa results unavailable in this file.","Bilan du FC Goa indisponible dans ce fichier.","Keine Bilanz für FC Goa in dieser Datei.","نتائج غوا غير متوفرة في هذا الملف."],
["Sin equipo seleccionado.","No team selected.","Aucune équipe sélectionnée.","Kein Team ausgewählt.","لم يتم اختيار فريق."],
["Estadísticas","Statistics","Statistiques","Statistiken","الإحصائيات"],
["Fecha","Date","Date","Datum","التاريخ"],
["Encuentro","Fixture","Rencontre","Begegnung","المباراة"],
["Resultado","Result","Résultat","Ergebnis","النتيجة"],
["Origen","Source","Origine","Herkunft","المصدر"],
["Partidos documentados","Documented matches","Matchs documentés","Erfasste Spiele","المباريات الموثقة"],
["Puntos en la muestra","Points in sample","Points de l’échantillon","Punkte der Auswahl","نقاط العينة"],
["Goles a favor / en contra","Goals for / against","Buts pour / contre","Tore / Gegentore","الأهداف المسجلة والمستقبلة"],
["Últimos partidos de liga","Recent league matches","Derniers matchs de championnat","Letzte Ligaspiele","آخر مباريات الدوري"],
["Recargar datos","Refresh data","Actualiser","Daten aktualisieren","تحديث البيانات"],
["Consultando resultados","Checking results","Chargement des résultats","Ergebnisse werden geladen","جارٍ تحميل النتائج"],
["Reparto de la muestra","Sample breakdown","Répartition de l’échantillon","Verteilung der Auswahl","توزيع العينة"],
["Secuencia táctica","Tactical timeline","Chronologie tactique","Taktischer Verlauf","التسلسل التكتيكي"],
["Cómo se asignan los minutos y se detectan los cambios","How minutes and switches are assessed","Attribution des minutes et détection des changements","Zuordnung der Minuten und Erkennung von Wechseln","كيفية احتساب الدقائق ورصد التغييرات"],
["Los minutos jugados proceden de la ISL. Separamos los tramos documentados de las referencias de alineación que quedan por comprobar.","Minutes come from the ISL. We distinguish documented spells from line-up positions awaiting review.","Les minutes proviennent de l’ISL. Les périodes documentées sont séparées des postes à vérifier.","Die Spielminuten stammen von der ISL. Belegte Abschnitte sind von ungeprüften Aufstellungsdaten getrennt.","مصدر الدقائق هو الدوري. تُفصل الفترات الموثقة عن مراكز التشكيلة قيد المراجعة."],
["En verde, minutos documentados. En ámbar, minutos pendientes de confirmar en ese puesto.","Green shows documented minutes. Amber indicates minutes awaiting confirmation.","En vert, minutes documentées. En orange, minutes à confirmer.","Grün zeigt dokumentierte Minuten, Gelb die noch offenen.","الأخضر للدقائق الموثقة والبرتقالي للدقائق قيد المراجعة."],
["Centrales","Centre-backs","Défenseurs centraux","Innenverteidiger","قلوب الدفاع"],
["Laterales","Full-backs","Latéraux","Außenverteidiger","الأظهرة"],
["Mediocentros","Central midfielders","Milieux centraux","Zentrale Mittelfeldspieler","لاعبو الوسط"],
["Mediapuntas","Attacking midfielders","Milieux offensifs","Offensive Mittelfeldspieler","لاعبو الوسط الهجومي"],
["Delanteros","Forwards","Attaquants","Stürmer","المهاجمون"],
["Extremos","Wingers","Ailiers","Flügelspieler","الأجنحة"],
["Porteros","Goalkeepers","Gardiens","Torhüter","حراس المرمى"],
["Recorrido de la demo","Platform tour","Visite de la plateforme","Plattformübersicht","جولة في المنصة"],
["Análisis por partidos","Match analysis","Analyse par match","Spielanalyse","تحليل المباريات"],
["Elige la muestra.","Select the sample.","Choisissez l’échantillon.","Auswahl festlegen.","اختر العينة."],
["Explora el juego.","Explore the game.","Explorez le jeu.","Spiel analysieren.","استكشف اللعب."],
["Qué quieres analizar","Analysis options","Options d’analyse","Analyseoptionen","خيارات التحليل"],
["Equipo de estudio","Selected team","Équipe étudiée","Untersuchtes Team","الفريق محل الدراسة"],
["Mostrar cifras","Show numbers","Afficher les chiffres","Zahlen anzeigen","عرض الأرقام"],
["Del dato al futbolista.","From data to player.","Des données au joueur.","Von den Daten zum Spieler.","من البيانات إلى اللاعب."],
["Un punto de acceso a la identidad, búsqueda, comparación, estudio visual, seguimiento e informes individuales.","Find, compare and track players, explore visual analysis and prepare individual reports.","Recherchez, comparez et suivez des joueurs, avec analyses visuelles et rapports individuels.","Spieler suchen, vergleichen und beobachten. Mit visuellen Analysen und Einzelberichten.","ابحث عن اللاعبين وقارنهم وتابعهم واستعرض التحليلات المرئية والتقارير الفردية."],
["Fuentes identificadas","Named sources","Sources identifiées","Ausgewiesene Quellen","مصادر محددة"],
["Temporadas separadas","Separate seasons","Saisons séparées","Getrennte Saisons","مواسم منفصلة"],
["Elegir otro partido","Choose another match","Choisir un autre match","Anderes Spiel wählen","اختيار مباراة أخرى"],
["Abrir clasificación por posición","Rankings by position","Classement par poste","Rangliste nach Position","الترتيب حسب المركز"],
["Comparativa de la muestra","Sample comparison","Comparaison de l’échantillon","Vergleich der Auswahl","مقارنة العينة"],
["Descargar selección en CSV","Download selection as CSV","Télécharger la sélection CSV","Auswahl als CSV laden","تنزيل العينة بصيغة CSV"],
["Cifras coincidentes","Counts agree","Totaux concordants","Übereinstimmende Zahlen","الأعداد متطابقة"],
["Revisar córneres pendientes","Review pending corners","Vérifier les corners en attente","Offene Ecken prüfen","مراجعة الركنيات المعلقة"],
["Córners por partido","Corners per match","Corners par match","Ecken pro Spiel","الركنيات لكل مباراة"],
["Ver selección","Play selection","Lire la sélection","Auswahl abspielen","تشغيل المجموعة"],
["Incluye YouTube","Includes YouTube","Inclut YouTube","Enthält YouTube","يشمل يوتيوب"],
["Preparar la sesión","Prepare session","Préparer la séance","Sitzung vorbereiten","تحضير الجلسة"],
["Todos los vídeos","All videos","Toutes les vidéos","Alle Videos","كل الفيديوهات"],
["Sin anuncios","Ad-free","Sans publicité","Werbefrei","دون إعلانات"],
["Mis vídeos","My videos","Mes vidéos","Meine Videos","فيديوهاتي"],
["Solicitar grabaciones y vincular clips","Request footage and link clips","Demander les vidéos et associer des extraits","Aufnahmen anfordern und Clips verknüpfen","طلب التسجيلات وربط المقاطع"],
["Partidos con referencia oficial por solicitar","Matches with official reference to request","Matchs à demander avec référence officielle","Spiele mit offizieller Referenz zur Anfrage","مباريات بمرجع رسمي لطلبها"],
["CSV de partidos por solicitar","Match request CSV","CSV des matchs à demander","Spielanfragen als CSV","ملف CSV للمباريات المطلوبة"],
["CSV de los dos córneres","Two corners CSV","CSV des deux corners","Beide Eckbälle als CSV","ملف CSV للركنيتين"],
["Copiar solicitud","Copy request","Copier la demande","Anfrage kopieren","نسخ الطلب"],
["CSV de cortes por solicitar","Clip request CSV","CSV des extraits à demander","Clipanfragen als CSV","ملف CSV للمقاطع المطلوبة"],
["Vincular varios clips autorizados","Link authorised clips","Associer des extraits autorisés","Freigegebene Clips verknüpfen","ربط المقاطع المصرح بها"],
["Guardar y recuperar la sesión","Save and restore session","Enregistrer et restaurer la séance","Sitzung speichern und laden","حفظ الجلسة واستعادتها"],
["Editar jugada","Edit clip","Modifier l’extrait","Clip bearbeiten","تعديل المقطع"],
["Nombre de la jugada","Clip name","Nom de l’extrait","Name des Clips","اسم اللقطة"],
["Marcar inicio","Set start","Définir le début","Start markieren","تحديد البداية"],
["Marcar fin","Set end","Définir la fin","Ende markieren","تحديد النهاية"],
["Inicio en segundos","Start in seconds","Début en secondes","Start in Sekunden","البداية بالثواني"],
["Fin en segundos","End in seconds","Fin en secondes","Ende in Sekunden","النهاية بالثواني"],
["Guardar corte","Save clip","Enregistrer l’extrait","Clip speichern","حفظ المقطع"],
["Cancelar","Cancel","Annuler","Abbrechen","إلغاء"],
["Admite varios cortes de un mismo archivo, de hasta 30 segundos cada uno.","Select multiple clips from one file, up to 30 seconds each.","Plusieurs extraits du même fichier, de 30 secondes maximum chacun.","Mehrere Clips pro Datei, jeweils bis zu 30 Sekunden.","يمكن إعداد عدة مقاطع من ملف واحد، بحد أقصى 30 ثانية لكل مقطع."],
["Los vídeos de más de 30 segundos requieren elegir un tramo antes de proyectar.","For videos longer than 30 seconds, select a segment before presenting.","Pour les vidéos de plus de 30 secondes, sélectionnez un extrait avant la projection.","Bei Videos über 30 Sekunden vor der Präsentation einen Ausschnitt wählen.","اختر جزءاً من الفيديو قبل عرضه إن تجاوز 30 ثانية."],
["Lateral derecho","Right-back","Latéral droit","Rechter Außenverteidiger","ظهير أيمن"],
["Central derecho","Right centre-back","Défenseur central droit","Rechter Innenverteidiger","قلب دفاع أيمن"],
["Carrilero derecho","Right wing-back","Piston droit","Rechter Schienenspieler","ظهير جناح أيمن"],
["Doble pivote derecho","Right defensive midfielder","Milieu défensif droit","Rechter Sechser","وسط دفاعي أيمن"],
["Mediocentro derecho","Right central midfielder","Milieu central droit","Rechter zentraler Mittelfeldspieler","لاعب وسط أيمن"],
["Interior derecho","Right interior midfielder","Relayeur droit","Rechter Achter","وسط داخلي أيمن"],
["Mediapunta derecho","Right attacking midfielder","Milieu offensif droit","Rechter offensiver Mittelfeldspieler","وسط هجومي أيمن"],
["Extremo derecho","Right winger","Ailier droit","Rechter Flügelspieler","جناح أيمن"],
["Delantero derecho","Right forward","Attaquant droit","Rechter Stürmer","مهاجم أيمن"],
["Medio de banda derecha","Right midfielder","Milieu droit","Rechter Mittelfeldspieler","وسط طرفي أيمن"],
["Lateral izquierdo","Left-back","Latéral gauche","Linker Außenverteidiger","ظهير أيسر"],
["Central izquierdo","Left centre-back","Défenseur central gauche","Linker Innenverteidiger","قلب دفاع أيسر"],
["Carrilero izquierdo","Left wing-back","Piston gauche","Linker Schienenspieler","ظهير جناح أيسر"],
["Doble pivote izquierdo","Left defensive midfielder","Milieu défensif gauche","Linker Sechser","وسط دفاعي أيسر"],
["Mediocentro izquierdo","Left central midfielder","Milieu central gauche","Linker zentraler Mittelfeldspieler","لاعب وسط أيسر"],
["Interior izquierdo","Left interior midfielder","Relayeur gauche","Linker Achter","وسط داخلي أيسر"],
["Mediapunta izquierdo","Left attacking midfielder","Milieu offensif gauche","Linker offensiver Mittelfeldspieler","وسط هجومي أيسر"],
["Extremo izquierdo","Left winger","Ailier gauche","Linker Flügelspieler","جناح أيسر"],
["Delantero izquierdo","Left forward","Attaquant gauche","Linker Stürmer","مهاجم أيسر"],
["Medio de banda izquierda","Left midfielder","Milieu gauche","Linker Mittelfeldspieler","وسط طرفي أيسر"]];
const index=new Map(data.map(row=>[row[0].toLowerCase(),row]));
let lang='es';
try{lang=localStorage.getItem(key)||lang}catch{}
const request=new URL(location.href).searchParams.get('lang');
if(Object.hasOwn(names,request)) lang=request;
if(!Object.hasOwn(names,lang))lang='es';
const lookup=(s,l=lang)=>index.get(s.toLowerCase())?.[Object.keys(names).indexOf(l)]||s;
function translate(x){
 if(lang==='es')return x;
 const phrase=s=>{
  const v=s.trim(),clean=v.replace(/\s+/g,' ');
  let result=lookup(clean);
  if(result===clean){
   const m=clean.match(/^([↖↗↙↩→←‹›▶↓↑◈⇄◎▦●+\s]*)(.+?)([ ↗→←‹›↓↑…:]*)$/);
   if(m)result=m[1]+lookup(m[2])+m[3];
  }
  return result===clean?s:s.replace(v,result);
 };
 const exact=phrase(x);
 return exact!==x?exact:x.split(/(\s+·\s+|\s+\|\s+)/).map(phrase).join('');
}
const host=document.createElement('fa-language');
host.setAttribute('dir','ltr');
const shadow=host.attachShadow({mode:'open'});
shadow.innerHTML='<style>:host{display:block;position:relative;z-index:4;width:100%;background:#061b31;color:#fff;font:600 14px/1.2 system-ui;box-sizing:border-box}div{display:flex;justify-content:space-between;gap:5px;align-items:center;padding:5px clamp(10px,3vw,46px);max-width:1570px;margin:auto;flex-wrap:wrap}label,a{display:inline-flex;align-items:center;gap:7px;min-height:36px}select{background:#10364b;color:white;font:inherit;border:1px solid #58818c;padding:6px;border-radius:7px;min-height:36px;cursor:pointer}a{color:#ffdb78;text-decoration:none}a:hover{text-decoration:underline}select:focus-visible,a:focus-visible{outline:3px solid #ffce55}svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6;flex:none}@media(max-width:450px){div{padding:5px 8px}a,select{font-size:13px}label{gap:4px}}@media print{:host{display:none}}</style><div><label><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12H22M4 6.5H20M4 17.5H20"/></svg><select id="language"></select></label><a href="./analitica-avanzada.html"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 3V21H22M7 18V12M13 18V9M19 18V5" stroke-width="2.5"/></svg><span></span></a></div>';
const select=shadow.querySelector('select'),link=shadow.querySelector('a');
for(const [iso,name]of Object.entries(names)){const opt=new Option(name,iso);opt.lang=iso;select.add(opt)}
const side=document.querySelector('aside.app-sidebar');
if(side){side.prepend(host);host.style.marginBottom='12px'}
else if(window===parent)document.body.prepend(host);
const style=document.createElement('style');
style.textContent='@media print{fa-language{display:none!important}}body.project fa-language,body.room fa-language{display:none!important}html[dir=rtl] :is(.pitch,.chart-viewport,.bins,.bandpitch,.stack,canvas,svg,video,input[type=number],input[type=email],#plot,#letter,.timebar){direction:ltr}html[dir=rtl] :is(p,button,h1,h2,h3,.btn,a){letter-spacing:normal;line-height:1.55}html[dir=rtl] :is(th,td){text-align:start}html[dir=rtl] :is(.brand-name,.sidebar-brand){direction:ltr}';
document.head.append(style);
const original=new WeakMap(),attributes=new WeakMap();
function visit(node){
 if(node.nodeType!==3||!node.parentElement||!node.data.trim()||node.parentElement.closest('script,style,textarea,svg,code,pre,[contenteditable],.notranslate,[translate=no],#list,#title,#label,[data-no-i18n]'))return;
 let before=original.get(node);
 if(before?.out!==node.data){if(lang==='es')return;before={src:node.data}}
 const out=translate(before.src);
 if(out!==node.data){
  const p=node.parentElement;
  if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.value=p.value;
  node.data=out;
 }
 original.set(node,{src:before.src,out});
}
function attrs(el){
 for(const key of ['aria-label','placeholder','title']){
  const text=el.getAttribute(key);
  if(!text)continue;
  const saved=attributes.get(el)||{};
  const src=saved[key]?.out===text?saved[key].src:text;
  const out=translate(src);
  if(text!==out)el.setAttribute(key,out);
  saved[key]={src,out};attributes.set(el,saved);
 }
}
function walk(n){
 if(n.nodeType===3)return visit(n);
 if(n.nodeType!==1)return;
 const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);
 while(w.nextNode())visit(w.currentNode);
 attrs(n);n.querySelectorAll('[aria-label],[placeholder],[title]').forEach(attrs);
}
const observer=new MutationObserver(changes=>{
 if(lang==='es')return;
 for(const c of changes)if(c.type==='characterData')visit(c.target);else for(const node of c.addedNodes)walk(node);
});
const title=document.title;
function set(l){
 observer.disconnect();lang=l;select.value=l;root.lang=l;root.dir=l==='ar'?'rtl':'ltr';
 select.setAttribute('aria-label',lookup('Idioma'));
 const analytics=location.pathname.endsWith('analitica-avanzada.html');
 link.href=analytics?'./presentacion-csu14.html':'./analitica-avanzada.html';
 link.querySelector('span').textContent=lookup(analytics?'Portada':'Analítica avanzada');
 document.title=translate(title);
 try{localStorage.setItem(key,l)}catch{}
 walk(document.body);
 if(l!=='es')observer.observe(document.body,{subtree:true,childList:true,characterData:true});
 window.dispatchEvent(new CustomEvent('fa360-language',{detail:l}));
}
select.onchange=()=>{
 const url=new URL(location.href);
 if(url.searchParams.has('lang')){url.searchParams.set('lang',select.value);history.replaceState(history.state,'',url)}
 set(select.value);
};
window.fa360Text=translate;
set(lang);
})();
