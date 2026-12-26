// Keep a readable club code while an external crest loads or if it is unavailable.
const initials={
 'Bengaluru FC':'BE','Chennaiyin FC':'CH','Churchill Brothers SC':'CB','East Bengal FC':'EB',
 'FC Goa':'GO','Inter Kashi':'IK','Kerala Blasters FC':'KB','Mohun Bagan Super Giant':'MB',
 'Mumbai City FC':'MC','NorthEast United FC':'NE','Odisha FC':'OD','Punjab FC':'PU','Sporting Club Delhi':'SD'
};
export function clubCrest(name){
 const spot=document.createElement('span');
 spot.className='fa-badge';
 spot.dir='ltr';spot.title=name;
 spot.setAttribute('aria-hidden','true');
 spot.textContent=initials[name]||name.slice(0,2).toUpperCase();
 const theme=window.FA360ClubTheme?.identify('IND_1_super-league',name==='Churchill Brothers SC'?'Churchill Brothers':name);
 if(theme?.crest){
  const img=document.createElement('img');
  img.alt='';img.decoding='async';
  img.onload=()=>{if(img.naturalWidth>0)spot.replaceChildren(img)};
  img.src=theme.crest;
 }
 return spot;
}
