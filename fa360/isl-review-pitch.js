import {reviewPoints} from './isl-transition-review.js?v=209i';

// Only draw the two logged positions. An arrow would imply an unobserved ball trajectory.
export function reviewPitch(host,r,team,t){
 const svg=(tag,props)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
  return el;
 };
 const field=svg('svg',{viewBox:'-48 -48 1146 776',role:'img'});
 const points=reviewPoints(r,team);
 const title=r.clubs[team]+' → · '+t('Posiciones del acta|Logged positions|Positions relevées|Erfasste Positionen|المواقع المسجلة');
 field.setAttribute('aria-label',title);
 field.append(svg('rect',{width:1050,height:680,fill:'#106458',stroke:'#bfdfd7','stroke-width':5}),
  svg('path',{d:'M525 0V680M0 138H165V542H0M0 248H55V432H0M1050 138H885V542H1050M1050 248H995V432H1050',fill:'none',stroke:'#bfdfd7','stroke-width':4}),
  svg('circle',{cx:525,cy:340,r:91.5,fill:'none',stroke:'#bfdfd7','stroke-width':4}));
 const caption=document.createElement('p');
 caption.textContent=title;
 points.forEach((point,index)=>{
  if(!point){caption.textContent+=' · '+(index+1)+' N/D';return}
  const [x,y]=point;
  const near=index===1&&points[0]&&Math.hypot(x-points[0][0],y-points[0][1])<83;
  const color=index?'#ffd366':'#fff';
  const badge=svg('text',{x,y:y+17,'text-anchor':'middle','font-size':52,'font-weight':800,fill:'#102940'});
  badge.textContent=String(index+1);
  if(near){
   const dx=x>525?-98:98,dy=y>340?-95:95;
   field.append(svg('path',{d:'M'+x+' '+y+'l'+dx+' '+dy,stroke:color,'stroke-width':5}),
    svg('circle',{cx:x,cy:y,r:12,fill:color,stroke:'#102940','stroke-width':5}));
   badge.setAttribute('x',x+dx);badge.setAttribute('y',y+dy+17);
   field.append(svg('circle',{cx:x+dx,cy:y+dy,r:39,fill:color,stroke:'#102940','stroke-width':5}),badge);
  }else field.append(svg('circle',{cx:x,cy:y,r:39,fill:color,stroke:'#102940','stroke-width':5}),badge);
 });
 host.replaceChildren(field,caption);
}
