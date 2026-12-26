// One local-only verdict policy for Táctica and the standalone video reviewer.
// A user's note of a complete sequence is necessary; it is not provider verification.
const reviewPrefix='fa360.isl.26-27.review.',observationPrefix='fa360.isl.26-27.observation.';
export const reviewKey=r=>reviewPrefix+r.key;
export const observationKey=r=>observationPrefix+r.key;
export const reviewStorageChanged=key=>key===null||typeof key==='string'&&(key.startsWith(reviewPrefix)||key.startsWith(observationPrefix));
export function readViewing(r,storage){
 try{return JSON.parse((storage??globalThis.localStorage).getItem(observationKey(r))||'{}')?.viewing}
 catch{return undefined}
}
export const canDecide=(r,storage)=>readViewing(r,storage)==='full';
export const verifiedLocalVerdict=(verdict,viewing)=>viewing==='full'&&['yes','no'].includes(verdict)?verdict:'pending';
export function readLocalVerdict(r,storage){
 try{
  storage=storage??globalThis.localStorage;
  return verifiedLocalVerdict(storage.getItem(reviewKey(r)),readViewing(r,storage));
 }catch{return 'pending'}
}
export function writeLocalVerdict(r,verdict,storage){
 if(!['pending','yes','no'].includes(verdict))return false;
 storage=storage??globalThis.localStorage;
 if(verdict!=='pending'&&!canDecide(r,storage))return false;
 storage.setItem(reviewKey(r),verdict);
 return true;
}
// Reopening viewing, even an old incomplete observation that is marked full,
// must not resurrect its previously saved yes/no. Clear it before storing the new note.
export function resetVerdictForViewingChange(r,nextViewing,storage){
 storage=storage??globalThis.localStorage;
 if(nextViewing==='full'&&canDecide(r,storage))return;
 if(['yes','no'].includes(storage.getItem(reviewKey(r))))writeLocalVerdict(r,'pending',storage);
}
