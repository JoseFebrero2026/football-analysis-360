// Only persist the local-only choice, never media, filenames or account preferences.
const key="fa360.isl.localOnly";
function stored(){
 try{const value=localStorage.getItem(key);if(value!==null)return value==="1"}catch{}
 try{return sessionStorage.getItem(key)==="1"}catch{return false}
}
export function rememberSource(local){
 const value=local?"1":"0";
 try{localStorage.setItem(key,value)}catch{}
 try{sessionStorage.setItem(key,value)}catch{}
}
export function initialSource(){
 const local=new URLSearchParams(location.search).get("source")==="local"||stored();
 if(local)rememberSource(true);
 return local;
}
// A different tab can tighten this tab's choice, never re-enable YouTube here.
export function protectSource(lock){
 window.addEventListener("storage",e=>{if(e.key===key&&e.newValue==="1")lock()});
 window.addEventListener("pageshow",()=>{if(stored())lock()});
}
