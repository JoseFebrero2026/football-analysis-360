/* FA360 · Shared navigation; no league data or persistent team state is shared here. */
(function (global) {
  "use strict";
  const document = global.document;
  const catalog = global.FA360LeagueProjects;
  if (!document || !catalog) return;
  function mount() {
    if (global.FA360LeagueProjectRedirecting) return;
    if (!document.getElementById("fa360-project-navigation-style")) {
      const style = document.createElement("style");
      style.id = "fa360-project-navigation-style";
      style.textContent = ".fa360-project-switcher{display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px;padding:13px 16px;margin:12px 0 20px;border:1px solid #dce3ed;border-left:4px solid #ffbc00;border-radius:10px;background:#fff;color:#061747}.fa360-project-switcher label{display:block;font:700 13px/1.35 system-ui;color:#061747;margin:0}.fa360-project-switcher select{display:block;width:auto;max-width:100%;min-height:44px;padding:8px 34px 8px 10px;border:1px solid #aebdce;border-radius:7px;background:#fff;color:#061747;font:500 14px/1.35 system-ui;margin:0}.fa360-project-switcher small{font:500 12px/1.4 system-ui;color:#536478}.fa360-project-switcher a{display:inline-block;padding:8px 0;color:#123e70;font:700 13px/1.35 system-ui;text-decoration:underline}.fa360-project-switcher select:focus-visible,.fa360-project-switcher a:focus-visible{outline:3px solid #ffbc00;outline-offset:3px}@media(max-width:520px){.fa360-project-switcher{align-items:flex-start}.fa360-project-switcher select{width:100%}.fa360-project-switcher label{width:100%}}@media print{.fa360-project-switcher{display:none!important}}";
      document.head.append(style);
    }
    document.querySelectorAll("[data-fa360-project-switcher]").forEach((root, index) => {
      if (root.dataset.projectNavigationReady === "true") return;
      root.dataset.projectNavigationReady = "true";
      root.classList.add("fa360-project-switcher");
      const current = catalog.get(root.dataset.currentLeague)?.id || "";
      const section = root.dataset.projectSection || "equipos";
      const label = document.createElement("label"), select = document.createElement("select");
      const open = document.createElement("a"), detail = document.createElement("small");
      select.id = "leagueProjectSelect-" + (index + 1);
      select.dataset.leagueProjectSelect = "true";
      label.htmlFor = select.id; label.textContent = "Ligas del proyecto";
      if (!current) select.add(new Option("Seleccionar liga…", ""));
      for (const project of catalog.projects) select.add(new Option(project.label, project.id));
      select.value = current;
      function updateLink() {
        const project = catalog.get(select.value);
        detail.textContent = project ? "Temporada " + project.season : "India y Libia · 2026/27";
        open.hidden = !project;
        if (project) { open.href = catalog.destination(project.id, {section}); open.textContent = "Abrir " + project.country + " →"; }
      }
      select.addEventListener("change", () => {
        updateLink();
        if (!select.value) return;
        // Navigation starts with a neutral selection in the destination league.
        global.location.assign(catalog.destination(select.value, {section}));
      });
      updateLink(); root.replaceChildren(label, select, detail, open);
    });
  }
  global.FA360LeagueProjectSwitcher = Object.freeze({mount});
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
