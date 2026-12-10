/* FA360 · Entry points for project leagues. Each competition retains its own data scope. */
(function (global) {
  "use strict";
  const INDIA = "IND_1_super-league";
  const LIBYA = "LBY_1_premier-league";
  const projects = Object.freeze([
    Object.freeze({id: INDIA, country: "India", name: "Indian Super League", label: "India · Indian Super League", season: "2026/27", href: "./piloto-isl.html"}),
    Object.freeze({id: LIBYA, country: "Libia", name: "Premier League", label: "Libia · Premier League", season: "2026/27", href: "./liga-libia.html", dedicated: true})
  ]);
  const sections = Object.freeze({rival: "equipos", actual: "equipos", clubes: "equipos", scouting: "jugadores", islCurrentPlayers: "jugadores", compare: "comparar", videos: "videos", fuentes: "fuentes", equipos: "equipos", jugadores: "jugadores", comparar: "comparar"});
  const indianRoutes = Object.freeze({equipos: "./piloto-isl.html#actual", jugadores: "./scouting.html#islCurrentPlayers", comparar: "./demo-csu5.html#compare", videos: "./demo-csu5.html#videos", fuentes: "./warehouse.html#fuentes"});
  const entryPages = Object.freeze(["presentacion-csu14.html", "index.html", "piloto-isl.html", "scouting.html", "directorio-jugadores.html", "demo-csu5.html", "warehouse.html"]);
  function get(id) { return projects.find(project => project.id === id) || null; }
  function sectionName(value) {
    const key = String(value || "").replace(/^#/, "");
    return Object.prototype.hasOwnProperty.call(sections, key) ? sections[key] : "equipos";
  }
  function destination(id, options = {}) {
    const project = get(id);
    if (!project) return null;
    const section = sectionName(options.section);
    if (id === INDIA) return indianRoutes[section];
    const params = new URLSearchParams();
    // Cross-league selection does not forward the previous competition's team.
    // An explicitly league-scoped deep link may preserve its requested player or team.
    for (const key of ["team", "player"]) {
      const value = typeof options[key] === "string" ? options[key].trim().slice(0, 130) : "";
      if (value) params.set(key, value);
    }
    const query = params.toString();
    return project.href + (query ? "?" + query : "") + "#" + section;
  }
  function withDedicatedLeagues(items) {
    const result = Array.isArray(items) ? [...items] : [];
    for (const project of projects.filter(p => p.dedicated)) {
      const index = result.findIndex(item => item.id === project.id);
      const entry = {id: project.id, name: project.label, status: "project-module"};
      if (index === -1) result.push(entry);
      else result[index] = entry;
    }
    return result;
  }
  function redirectLeague(id, options = {}) {
    if (!get(id)?.dedicated || !global.location) return false;
    const target = destination(id, options);
    global.FA360LeagueProjectRedirecting = true;
    if (options.replace) global.location.replace(target);
    else global.location.assign(target);
    return true;
  }
  function redirectIncoming() {
    if (!global.location) return false;
    const page = String(global.location.pathname || "").split("/").pop() || "index.html";
    if (!entryPages.includes(page)) return false;
    const query = new URLSearchParams(global.location.search || "");
    if (query.get("league") !== LIBYA) return false;
    const fallbackSection = ["scouting.html", "directorio-jugadores.html"].includes(page) ? "jugadores" : "equipos";
    const hash = String(global.location.hash || "").replace(/^#/, "");
    const section = Object.prototype.hasOwnProperty.call(sections, hash) ? sections[hash] : fallbackSection;
    return redirectLeague(LIBYA, {replace: true, section, team: query.get("team"), player: query.get("player")});
  }
  global.FA360LeagueProjects = Object.freeze({INDIA, LIBYA, projects, get, sectionName, destination, withDedicatedLeagues, redirectLeague, redirectIncoming});
  redirectIncoming();
})(typeof window !== "undefined" ? window : globalThis);
