/* Synthetic metadata fixtures only. Never publish these as a real catalog. */
export const CHANNEL="UCJk-aQ7NZtqYtpcqKDt_vZg";
export const NOW="2026-12-10T09:00:00.000Z";
const escape=value=>String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export function feedEntry({id="abcdefghijk",title="Synthetic FC Goa vs Odisha highlights",published="2026-12-09T08:30:00+05:30",channel=CHANNEL}={}){
 return `<entry><id>yt:video:${escape(id)}</id><yt:videoId>${escape(id)}</yt:videoId><yt:channelId>${escape(channel)}</yt:channelId><title>${escape(title)}</title><published>${escape(published)}</published><updated>2026-12-09T10:00:00Z</updated><link rel="alternate" href="https://www.youtube.com/watch?v=${escape(id)}"/><media:group><media:description>Test metadata, not visual evidence.</media:description></media:group></entry>`;
}
export function feed(rows=[{}],{channel=CHANNEL}={}){
 return `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/"><yt:channelId>${escape(channel)}</yt:channelId><title>Synthetic test channel metadata</title>${rows.map(feedEntry).join("")}</feed>`;
}
export function apiItem({id="abcdefghijk",title="Synthetic replay",published="2026-12-09T10:00:00Z",channel=CHANNEL}={}){
 return {snippet:{channelId:channel,videoOwnerChannelId:channel,title,resourceId:{kind:"youtube#video",videoId:id}},contentDetails:{videoId:id,videoPublishedAt:published}};
}
export const apiPage=(items,nextPageToken)=>JSON.stringify({kind:"youtube#playlistItemListResponse",items,...(nextPageToken?{nextPageToken}:{})});
