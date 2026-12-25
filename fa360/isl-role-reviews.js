// Reconstrucción de la función principal. ND reserva los márgenes de incertidumbre.
// El reloj de la emisión se usa para los enlaces, el de juego para los tramos.
function review(video,starts,focus,change,note,segments){
  return {video,focus,change,note,segments,starts,
    sources:starts.map(s=>'https://www.youtube.com/watch?v='+video+'&t='+s+'s')};
}
const delhi=(focus,change,note,segments)=>review('MTG0nBl4shk',[4774,4919],focus,change,note,segments);
const chennai=(focus,note,segments)=>review('0XReoY9GNr4',[2586,2796,4746],focus,true,note,segments);
const punjab=(focus,note,segments)=>review('nZ8rESpcRTU',[5560,5700,6758],focus,true,note,segments);
export const reviews={
  '194692/178895':delhi(true,true,
    'Al descanso pasó de lateral izquierdo a derecho. La narración identifica la nueva defensa de cuatro. Inició 13 de 17 pases de juego abierto por la izquierda antes del descanso y 16 de 23 por la derecha después.',
    [['LB',45,'Primera parte',2,5,1,4],['RB',45,'Segunda parte',2,2,0,0]]),
  '194692/226367':delhi(false,true,
    'Pasó de central izquierdo a lateral izquierdo al entrar Fernandes. La narración sitúa a Mehta y Fernandes en el centro.',
    [['LCB',45,'Primera parte',4,5,1,2],['LB',45,'Segunda parte',3,7,0,2]]),
  '194692/10710':delhi(false,false,
    'Partió como central derecho. Tras la reorganización siguió en el centro, con Fernandes. Las acciones mantienen el predominio del perfil derecho.',
    [['RCB',90,'Ambas partes',1,3,0,0]]),
  '194692/198450':delhi(false,false,
    'Lateral derecho titular. Salió al descanso. La ISL anota el relevo en 45:27 y le computa 46 minutos, que se conservan en el reparto.',
    [['RB',46,'Hasta el descanso',4,7,0,1]]),
  '194692/184686':delhi(false,false,
    'Entró al descanso por Hangshing. La narración le sitúa de central junto a Mehta. La ISL le computa 44 minutos. El costado del central queda abierto.',
    [['CB0',44,'Desde el descanso',1,2,0,1]]),
  '194642/182722':chennai(true,
    'Intercambió bandas con Prakadeswaran. Entre el centro del 28:25 y la falta de Shivaldo del 31:54 hubo una pausa de hidratación. Ya aparece a la derecha al reanudarse el juego. El centro se conserva en el margen sin asignar.',
    [['LM',28,'Inicio – 28′',0,2,0,2],['ND',4,'28′ – 32′',1,1,1,2],['RM',35,'32′ – salida',1,7,0,5]]),
  '194642/229021':chennai(false,
    'Intercambio con Yadwad antes del descanso. Partió por la derecha y pasó a la izquierda. La retransmisión vuelve a describir la permuta al comienzo de la segunda parte.',
    [['RM',28,'Inicio – 28′',0,1,0,0],['ND',4,'28′ – 32′',0,0,0,0],['LM',29,'32′ – salida',3,4,2,3]]),
  '194654/212702':punjab(true,
    'Pasó a la derecha al entrar Suhail al descanso. Seguía allí en el 62:36. La narración vuelve a situar a Suhail a la derecha hacia el 64:19 y las acciones posteriores sitúan a Sanathoi a la izquierda.',
    [['LW',45,'Primera parte',1,4,0,0],['RW',17,'Descanso – 62′',1,2,0,2],['ND',3,'62′ – 65′',0,0,0,0],['LW',15,'65′ – salida',1,1,1,1]]),
  '194654/192313':punjab(false,
    'Entró al descanso por la izquierda y permutó con Sanathoi. La ISL le computa 44 minutos. Al final reaparece en la izquierda, sin evidencia suficiente para fijar otro cambio.',
    [['LW',16,'Entrada – 62′',1,1,0,0],['ND',3,'62′ – 65′',0,1,0,1],['RW',21,'65′ – 86′',0,0,0,0],['ND',4,'86′ – final',0,0,0,0]]),
  '194682/154801':review('UBD9EnaK9jE',[2173,3155,5792,6596],true,true,
    'Presionó por la derecha en el 37:38. Una acción por la izquierda tras un córner en el añadido no permite fechar la permuta. En la segunda parte coinciden narración y acciones por la izquierda. Queda abierto el intervalo 37′–63′.',
    [['RW',37,'Inicio – 37′',0,1,0,1],['ND',26,'37′ – 63′',1,1,0,0],['LW',27,'63′ – final',0,0,0,0]])
};
