// Copy on the user's tap, without following a YouTube universal link on iOS.
// Keep manual selection available for browsers without clipboard permission.
export function browserCopy(url){
 const box=document.createElement("div"),button=document.createElement("button"),status=document.createElement("small");
 box.className="browserCopy";button.type="button";button.textContent="Copiar para Safari";
 status.setAttribute("role","status");
 button.onclick=async()=>{
  const hint="Pega el enlace en la barra de Safari. YouTube puede mostrar anuncios.";
  status.textContent="";
  try{
   await navigator.clipboard.writeText(url);
   status.textContent="Copiado. "+hint;
  }catch{
   const input=document.createElement("input");
   input.readOnly=true;input.value=url;input.setAttribute("aria-label","Enlace de vídeo para copiar");
   status.append(input,"Mantén pulsado y elige Copiar. "+hint);
   input.focus();input.select();input.setSelectionRange(0,url.length);
  }
 };
 box.append(button,status);return box;
}
