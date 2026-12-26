import {narration} from './isl-review-narration.js?v=3';
import {preview} from './isl-review-previews.js?v=3';

// File time zero corresponds to this point on the original broadcast clock.
// No mapping between feeds, no inferred end from stills or from the match clock.
export function originSeconds(value){
 const match=/^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(value);
 return match?3600*Number(match[1])+60*Number(match[2])+Number(match[3]):null;
}
export function localTarget(row,edition,origin,duration){
 if(!row||!edition||edition!==row.edition||!Number.isSafeInteger(origin)||origin<0||
    !Number.isFinite(duration)||duration<=0||row.key==='194664-28')return null;
 const segment=(kind,start,end)=>{
  if(!Number.isSafeInteger(start)||start<origin||start-origin>=duration)return null;
  if(end===undefined)return {kind,start:start-origin};
  if(!Number.isSafeInteger(end)||end<=start||end-start>30||end-origin>duration)return null;
  return {kind,start:start-origin,end:end-origin};
 };
 const clue=narration(row);
 if(clue)return segment('commentary',clue.start,clue.end);
 if(row.cue?.edition===edition&&row.cue.times?.length===2)
  return segment('previous',row.cue.times[0],row.cue.times[1]);
 const first=preview(row)?.labels[0];
 if(first!==undefined)return segment('still',first);
 return null;
}
