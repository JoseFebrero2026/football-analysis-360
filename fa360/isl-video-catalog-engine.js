// Official-channel metadata can suggest a match; it cannot verify footage or video times.
export const ISL_VIDEO_CHANNEL = "UCJk-aQ7NZtqYtpcqKDt_vZg";
export const ISL_VIDEO_CANDIDATES_SCHEMA = "fa360.isl-video-candidates-v1";
const CLUB_ALIASES = Object.freeze({
 "FC Goa": ["FC Goa", "Goa", "FCG"],
 "Kerala Blasters FC": ["Kerala Blasters FC", "Kerala Blasters", "KBFC"],
 "Odisha FC": ["Odisha FC", "Odisha", "OFC"],
 "Punjab FC": ["Punjab FC", "Punjab", "PFC"],
 "Inter Kashi": ["Inter Kashi", "Inter Kashi FC", "IKFC"],
 "NorthEast United FC": ["NorthEast United FC", "NorthEast United", "North East United", "NEUFC"],
 "Mohun Bagan Super Giant": ["Mohun Bagan Super Giant", "Mohun Bagan SG", "Mohun Bagan", "MBSG"],
 "Bengaluru FC": ["Bengaluru FC", "Bengaluru", "BFC"],
 "Mumbai City FC": ["Mumbai City FC", "Mumbai City", "MCFC"],
 "Chennaiyin FC": ["Chennaiyin FC", "Chennaiyin", "CFC"],
 "Churchill Brothers SC": ["Churchill Brothers SC", "Churchill Brothers", "CBSC"],
 "Sporting Club Delhi": ["Sporting Club Delhi", "Sporting Delhi", "SC Delhi", "SCD"],
 "East Bengal FC": ["East Bengal FC", "East Bengal", "EBFC"]
});
const norm = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const aliases = Object.entries(CLUB_ALIASES).map(([club, names]) => [club, names.map(norm)]);
const club = value => aliases.find(([, names]) => names.includes(norm(value)))?.[0] || null;
const instant = value => typeof value === "string" && value.includes("T") && Number.isFinite(Date.parse(value));
const day = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const season = value => {
 const match = /^(20\d{2})[/-](\d{2}|20\d{2})$/.exec(value || "");
 if (!match || Number(match[2].slice(-2)) !== (Number(match[1]) + 1) % 100) return null;
 return match[1] + "/" + match[2].slice(-2);
};
const seasonsIn = title => [...new Set([...String(title).replace(/[\u2010-\u2015\u2212]/g, "-").matchAll(/\b(20\d{2})\s*[-/]\s*(20\d{2}|\d{2})\b/g)].map(m => season(m[1] + "/" + m[2])).filter(Boolean))];
const clubsIn = title => {
 const haystack = " " + norm(title) + " ";
 return aliases.filter(([, names]) => names.some(name => haystack.includes(" " + name + " "))).map(([name]) => name);
};
export function videoPublicationType(title) {
 if (/\b(highlights?|resumen)\b/i.test(title)) return {id: "highlights", label: "Resumen anunciado"};
 if (/\b(full[ -](match|replay)|replay|repetici[oó]n)\b/i.test(title)) return {id: "replay-announced", label: "Repetición anunciada"};
 if (/\b(live|broadcast|en directo)\b/i.test(title)) return {id: "broadcast-announced", label: "Retransmisión anunciada"};
 return {id: "other", label: "Publicación oficial"};
}
function safeVideo(item) {
 return item && /^[A-Za-z0-9_-]{11}$/.test(item.id || "") && item.channel_id === ISL_VIDEO_CHANNEL &&
  item.url === "https://www.youtube.com/watch?v=" + item.id && typeof item.title === "string" && item.title.trim().length > 0 &&
  instant(item.published) && instant(item.metadata_reverified_at) && ["Official channel Atom feed", "YouTube Data API"].includes(item.source);
}
function matchRows(matches, defaultSeason) {
 const seen = new Set();
 return matches.map(match => {
  const id = String(match.id || ""), home = club(match.home), away = club(match.away), matchSeason = season(match.season || defaultSeason);
  if (!id || seen.has(id) || !day(match.date) || !home || !away || home === away || !matchSeason) throw Error("Identidad de partido incompatible con el catálogo de vídeo.");
  seen.add(id);
  return {matchId: id, date: match.date, home, away, season: matchSeason, candidates: []};
 });
}
/** Associations must come from the already validated, dated media evidence.
 * Title matching is always a candidate, even with one match and an explicit season.
 */
export function buildISLVideoCandidates(catalog, matches, {season: defaultSeason, status = null, associations = []} = {}) {
 if (!Array.isArray(matches)) throw Error("Faltan partidos identificados para el catálogo de vídeo.");
 const rows = matchRows(matches, defaultSeason);
 const available = catalog?.schema === "fa360.video-links-v1" && catalog.channel_id === ISL_VIDEO_CHANNEL && Array.isArray(catalog.items);
 const statusKnown = status?.schema === "fa360.isl-video-status-v1" && ["ok", "stale", "unavailable"].includes(status.status);
 const lastSuccessAt = instant(catalog?.updated_at) ? catalog.updated_at : null;
 const statusMatchesCatalog = lastSuccessAt && instant(status?.last_success_at) && Date.parse(lastSuccessAt) === Date.parse(status.last_success_at);
 const checkedAt = status?.checked_at || status?.last_attempt_at;
 const model = {
  schema: ISL_VIDEO_CANDIDATES_SCHEMA, channelId: ISL_VIDEO_CHANNEL, available,
  freshness: !available ? "unavailable" : statusKnown ? status.status === "ok" && !statusMatchesCatalog ? "unknown" : status.status : "unknown",
  checkedAt: statusKnown && instant(checkedAt) ? checkedAt : null,
  lastSuccessAt,
  matches: rows, unmatched: 0, rejected: 0, publications: 0,
  playbackVerified: false,
  note: "Fuente localizada · acción pendiente de revisar. Las coincidencias por título no acreditan el partido ni la reproducción."
 };
 if (!available) return model;
 const seen = new Set();
 for (const item of catalog.items) {
  if (!safeVideo(item) || seen.has(item.id)) {model.rejected++; continue;}
  seen.add(item.id); model.publications++;
  const named = clubsIn(item.title), titleSeasons = seasonsIn(item.title), type = videoPublicationType(item.title);
  const documented = rows.filter(row => associations.some(a => String(a.matchId) === row.matchId && a.url === item.url && a.date === row.date));
  const candidates = documented.length ? documented : rows.filter(row => named.includes(row.home) && named.includes(row.away) && (!titleSeasons.length || titleSeasons.includes(row.season)));
  if (!candidates.length) {model.unmatched++; continue;}
  const documentarySeasonConflict = documented.some(row => titleSeasons.length > 0 && !titleSeasons.includes(row.season));
  const documentaryClubConflict = documented.some(row => named.length >= 2 && (!named.includes(row.home) || !named.includes(row.away)));
  const documentaryConflict = documentarySeasonConflict || documentaryClubConflict;
  const association = documentaryConflict ? "ambiguous" : documented.length === 1 ? "documented" : candidates.length === 1 && named.length === 2 && titleSeasons.length <= 1 ? "candidate" : "ambiguous";
  const reason = documentaryConflict ? "Los equipos o la temporada del título discrepan de la asociación documental; revisión pendiente." : association === "documented" ? "Enlace asociado en la evidencia documental del partido; reproducción pendiente." : association === "ambiguous" ? "La publicación coincide con varios equipos o encuentros; asociación pendiente." : titleSeasons.length ? "Equipos y temporada coinciden en el título; asociación pendiente." : "Los equipos coinciden; temporada y asociación pendientes.";
  for (const row of candidates) row.candidates.push({
   videoId: item.id, url: item.url, title: item.title, publishedAt: item.published,
   metadataCheckedAt: item.metadata_reverified_at, type: type.id, typeLabel: type.label,
   association, reason, candidateMatchIds: candidates.map(x => x.matchId), titleSeasons,
   metadataRechecked: item.verification_status === "metadata_rechecked" && model.freshness === "ok",
   playbackVerified: false, visualReview: "pending"
  });
 }
 if(catalog.items.length>0&&model.publications===0){model.available=false;model.freshness="unavailable";}
 for (const row of rows) row.candidates.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.videoId.localeCompare(b.videoId));
 return model;
}
