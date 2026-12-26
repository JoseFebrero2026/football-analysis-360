// Share only the FA360 route. Never transfer local files, notes or blob URLs.
export function browserTools(url){
 const box=document.createElement('div'),copy=document.createElement('button'),status=document.createElement('small');
 box.className='bar';
 copy.type='button';copy.textContent='Copiar sesión para Brave';
 status.setAttribute('role','status');
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(url.href);status.textContent='Enlace copiado. Pégalo en Brave.'}
  catch{const input=document.createElement('input');input.readOnly=true;input.value=url.href;
   input.setAttribute('aria-label','Enlace de FA360');status.replaceChildren(input);input.select()}
 };
 if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
  const a=document.createElement('a');a.href='brave://open-url?url='+encodeURIComponent(url.href);
  a.textContent='Abrir FA360 en Brave';box.append(a);
 }
 box.append(copy,status);return box;
}
