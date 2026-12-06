// FA360 · Perfiles de scouting por función, v1.0.
// Un perfil seleccionado describe la búsqueda, NO acredita que el jugador cumpla ese rol.
import {CORE,ADVANCED,compareProfiles} from "./player-comparison-policy.js";
const profile=(id,position,label,base,advanced,missing,visuals,reading)=>Object.freeze({
 id,position,label,base:Object.freeze(base),advanced:Object.freeze(advanced),missing:Object.freeze(missing),
 visuals:Object.freeze(visuals),reading
});
export const ROLE_PROFILES=Object.freeze([
 profile("general","General","Sin rol seleccionado",[...CORE],[...ADVANCED],[],["Mapa de calor de acciones","Pases","Remates","Defensa"],"Lectura descriptiva, sin evaluar el encaje en un rol."),
 profile("gk-protection","Portero","Protección de portería",["passes"],[],["Paradas y remates a puerta recibidos","Goles evitados con modelo post-shot xG","Salidas y dominio del área"],["Mapa de paradas","Remates recibidos","Salidas"],"El volumen de pases no permite valorar la capacidad para evitar goles."),
 profile("gk-distribution","Portero","Distribución",["passes"],["progressivePasses"],["Precisión de pase por distancia","Pases bajo presión","Distribución con mano y pie"],["Mapa de distribución","Zonas de recepción de compañeros"],"Distinguir juego corto, envío largo y contexto de presión."),
 profile("cb-defence","Central","Defensivo / corrector",["tackles","interceptions","recoveries"],[],["Duelos aéreos y terrestres ganados/intentados","Despejes","Errores que conceden ocasión"],["Mapa de acciones defensivas","Coberturas y duelos"],"La frecuencia defensiva depende de la altura del bloque y del tiempo sin balón."),
 profile("cb-build","Central","Constructor",["passes","interceptions","recoveries"],["progressivePasses","progressiveCarries"],["Precisión de pase bajo presión","Pases que superan líneas","Pérdidas en salida"],["Mapa de pases","Conducciones","Recepciones"],"Distinguir volumen de circulación de capacidad real para superar presión."),
 profile("fb-defence","Lateral","Defensivo",["tackles","interceptions","recoveries"],["progressivePasses"],["Duelos defensivos ganados/intentados","Defensa del segundo palo","Centros rivales evitados"],["Mapa defensivo","Pases en salida"],"Contextualizar intervenciones según oposición, lado y ayudas defensivas."),
 profile("fb-attack","Lateral","Profundo",["passes","assists","recoveries"],["progressiveCarries","progressivePasses","keyPasses","xa"],["Centros intentados y completados","Desdoblamientos sin balón","Pérdidas en último tercio"],["Conducciones","Centros","Recepciones"],"La profundidad exige identificar zonas, no solo el total de conducciones."),
 profile("wingback","Carrilero","Amplitud y progresión",["passes","assists","recoveries"],["progressiveCarries","progressivePasses","keyPasses","xa"],["Centros y llegadas al área","Retornos defensivos","Distancia y esfuerzos de alta intensidad"],["Mapa de calor de acciones","Conducciones","Defensa"],"No inferir recorridos físicos a partir de eventos con balón."),
 profile("dm-recovery","Mediocentro","Recuperador",["tackles","interceptions","recoveries","passes"],["progressivePasses"],["Duelos ganados/intentados","Presiones y recuperaciones tras pérdida","Pérdidas bajo presión"],["Mapa defensivo","Distribución","Recepciones"],"Valorar el lugar y contexto de la recuperación, no premiar automáticamente su volumen."),
 profile("dm-organizer","Mediocentro","Organizador",["passes","recoveries","assists"],["progressivePasses","keyPasses","xa"],["Precisión de pase por zona y distancia","Recepciones bajo presión","Cambios de orientación"],["Mapa de pases","Recepciones","Mapa de calor de acciones"],"Separar participación, progresión, seguridad y creación."),
 profile("cm-arrival","Interior","Llegada",["goals","shots","assists","passes"],["xg","xa","progressiveCarries","keyPasses"],["Llegadas al área sin balón","Toques en área rival","Ocupación del espacio en finalización"],["Remates","Recepciones","Conducciones"],"El xG es volumen de ocasiones del modelo, no una calificación de la llegada."),
 profile("cm-box","Interior","Recorrido",["passes","recoveries","tackles","interceptions"],["progressiveCarries","progressivePasses","touches"],["Distancia recorrida y alta intensidad","Transiciones completadas","Presiones"],["Mapa de calor de acciones","Conducciones","Defensa"],"La distribución de eventos no mide la distancia física ni el recorrido sin balón."),
 profile("am-creator","Mediapunta","Creador / asociativo",["assists","passes","shots"],["keyPasses","chances","xa","progressivePasses"],["Recepciones entre líneas","Pases a zona de remate","Pérdidas bajo presión"],["Recepciones","Pases","Finalización"],"Pases clave y ocasiones creadas se muestran separados; no se suman como un único logro."),
 profile("wing-dribble","Extremo","Desborde",["assists","passes","shots"],["progressiveCarries","keyPasses","xa"],["Regates ganados/intentados","Centros completados/intentados","Entradas al área por conducción"],["Conducciones y regates","Recepciones","Centros"],"Sin regates o centros registrados no se puede certificar capacidad de desborde."),
 profile("wing-finish","Extremo","Finalización interior",["goals","shots","assists"],["xg","progressiveCarries","xa"],["Remates por zona y pie","Toques en área","Desmarques al espacio"],["Remates","Mapa de calor de acciones","Recepciones"],"Interpretar la frecuencia y calidad de ocasiones junto a su función sin balón."),
 profile("st-target","Delantero","Referencia",["goals","assists","shots","passes"],["xg","keyPasses"],["Duelos aéreos ganados/intentados","Recepciones de espaldas","Descargas y conservación bajo presión"],["Recepciones","Pases","Remates"],"Sin evidencias de duelos y apoyos no se certifica el rol de referencia."),
 profile("st-finisher","Delantero","Rematador",["goals","shots","assists"],["xg"],["Remates a puerta","Toques en área","Desmarques y ocupación de zona de remate"],["Mapa de remates","Recepciones en área"],"La producción de goles requiere contextualizar oportunidades, minutos y rival."),
 profile("st-link","Delantero","Asociativo",["passes","assists","goals","shots"],["keyPasses","xa","progressivePasses","xg"],["Recepciones entre líneas","Descargas","Presión sobre salida rival"],["Recepciones","Pases","Remates"],"Distinguir creación, apoyo y finalización; no asumir que todo pase es asociativo.")
]);
export function getRoleProfile(id="general"){
 const p=ROLE_PROFILES.find(x=>x.id===id);
 if(!p)throw Error("Perfil táctico no reconocido.");
 return p;
}
export function compareRole(players,id="general",options={}){
 const profile=getRoleProfile(id);
 // Mantener los roles originales; no asignar el rol de búsqueda al jugador.
 const base=compareProfiles(players,{...options,keys:profile.base});
 const advanced=compareProfiles(players,{...options,keys:profile.advanced});
 return {profile,base,advanced,roleVerified:players.every(p=>p.role===profile.id&&p.roleVerified===true),
  comparisonOnly:true};
}
export function selectedIds(values,count){
 if(!Number.isInteger(count)||count<2||count>5||!Array.isArray(values)||values.length<count)return null;
 const ids=values.slice(0,count);
 return ids.every(x=>typeof x==="string"&&x.trim().length>0)&&new Set(ids).size===count?ids:null;
}
