import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {comparisonQuery, buildComparisonLink, readComparisonContext, studyComparisonReturnLink} from "../fa360/isl-player-comparison-context.js";
const {fixture} = createRequire(import.meta.url)("./fixtures/isl-player-current.cjs");

test("ISL: el contexto conserva orden de IDs y métrica con la colección validada", () => {
  const data = fixture(), ids = data.players.slice(0, 3).map(player => player.isl_player_id).reverse();
  const before = structuredClone(data);
  assert.deepEqual(readComparisonContext(comparisonQuery(ids, "assists"), data), {selected:ids, metric:"assists", basis:"total", notice:""});
  assert.deepEqual(data, before);
});

test("ISL: una identidad que falta no se recupera por nombre ni borra las disponibles", () => {
  const data = fixture(), id = data.players[0].isl_player_id;
  const result = readComparisonContext(comparisonQuery(["999999999999999", id], "assists"), data);
  assert.deepEqual(result.selected, [id]);
  assert.equal(result.metric, "assists");
  assert.match(result.notice, /Un jugador.*no está disponible/);
});

test("ISL: selección malformada, repetida, ambigua o de más de cinco se rechaza íntegra", () => {
  const data = fixture(), ids = data.players.map(player => player.isl_player_id), one = ids[0];
  for (const search of ["?compare="+one+","+one, "?compare="+one+",", "?compare="+one+",<script>", "?compare="+ids.join(","), "?compare="+one+"&compare="+ids[1], "?compare="+"1".repeat(16), "?"+"x".repeat(4097)]) {
    const result = readComparisonContext(search, data);
    assert.deepEqual(result.selected, []);
    assert.match(result.notice, /selección válida/);
  }
});

test("ISL: el enlace vacío admite navegación y una métrica desconocida usa categoría publicada", () => {
  const data = fixture();
  assert.deepEqual(readComparisonContext("", data), {selected:[], metric:"goals", basis:"total", notice:""});
  assert.equal(comparisonQuery([], "shots"), "?metric=shots");
  const result = readComparisonContext("?compare="+data.players[0].isl_player_id+"&metric=xg", data);
  assert.equal(result.metric, "goals");
  assert.match(result.notice, /métrica solicitada no está disponible/);
  assert.equal(readComparisonContext("?metric=shots", data).metric, "goals");
  assert.deepEqual(readComparisonContext("?metric=shots&metric=goals", data).selected, []);
  assert.match(readComparisonContext("?metric=shots&metric=goals", data).notice, /métrica solicitada/);
});

test("ISL: enlaces de ida y vuelta solo admiten rutas públicas propias", () => {
  const ids = ["157105", "186472", "1003"];
  for (const page of ["caso-goa-kerala", "estudio-partido"]) {
    const outbound = buildComparisonLink(page, ids, "shots", {from:"directorio-jugadores"});
    const url = new URL(outbound, "https://fa360.example/");
    assert.equal(url.pathname, "/" + page + ".html");
    assert.equal(url.searchParams.get("from"), "directorio-jugadores");
    const back = studyComparisonReturnLink(url.search), returnUrl = new URL(back, url);
    assert.equal(returnUrl.pathname, "/directorio-jugadores.html");
    assert.equal(returnUrl.searchParams.get("compare"), ids.join(","));
    assert.equal(returnUrl.searchParams.get("metric"), "shots");
    assert.equal(returnUrl.hash, "#islCurrentPlayers");
    for (const from of ["https://evil.example/", "//evil.example", "../index.html", "estudio-partido", "__proto__"]) assert.throws(() => buildComparisonLink(page, ids, "goals", {from}), /no permitido/);
  }
  for (const page of ["https://evil.example/", "//evil.example", "../index.html", "estudio-partido.html", "estudio-partido?from=https://evil.example/", "__proto__", "constructor"]) assert.throws(() => buildComparisonLink(page, ids), /no permitido/);
});

test("ISL: el retorno de un caso transporta sintaxis sin mezclar IDs de partido", () => {
  const returned = studyComparisonReturnLink("?compare=157105%2C186472&metric=shots&from=https://evil.example/");
  assert.equal(returned, "./scouting.html?compare=157105%2C186472&metric=shots#islCurrentPlayers");
  const malformed = new URL(studyComparisonReturnLink("?compare=p_0irspC,p_3DlFFr&metric=xg&from=directorio-jugadores"), "https://fa360.example/");
  assert.equal(malformed.pathname, "/directorio-jugadores.html");
  assert.equal(malformed.searchParams.has("compare"), false);
  assert.equal(malformed.searchParams.get("metric"), "goals");
  assert.ok(studyComparisonReturnLink("?from=directorio-jugadores&from=scouting").startsWith("./scouting.html"));
});

test("ISL: el serializador no acepta datos arbitrarios y el lector exige ámbito válido", () => {
  for (const ids of [[1], ["1", "1"], ["../2"], Array.from({length:6}, (_, i) => String(i))]) assert.throws(() => comparisonQuery(ids), /IDs oficiales/);
  assert.throws(() => comparisonQuery(["1"], "xg"), /Métrica/);
  const wrong = fixture(); wrong.season = "2025/26";
  assert.throws(() => readComparisonContext("?compare=1001", wrong), /temporada/);
});

test("ISL: por PJ conserva selección y origen en ambos estudios y tras elegir otro partido", () => {
  const data = fixture(), ids = ["1002", "1001"], basis = "per_appearance";
  const query = comparisonQuery(ids, "assists", basis);
  assert.deepEqual(readComparisonContext(query, data), {selected:ids, metric:"assists", basis, notice:""});
  for (const from of ["scouting", "directorio-jugadores"]) {
    for (const page of ["caso-goa-kerala", "estudio-partido"]) {
      const outbound = new URL(buildComparisonLink(page, ids, "assists", {from, basis}), "https://fa360.example/");
      assert.equal(outbound.pathname, "/" + page + ".html");
      assert.equal(outbound.searchParams.get("basis"), basis);
      assert.equal(outbound.searchParams.get("from"), from);
      for (const matchId of ["194669", "194658"]) {
        outbound.searchParams.set("match", matchId);
        const returned = new URL(studyComparisonReturnLink(outbound.search), outbound);
        assert.equal(returned.pathname, "/" + from + ".html"); assert.equal(returned.hash, "#islCurrentPlayers");
        assert.equal(returned.searchParams.has("match"), false);
        assert.deepEqual(readComparisonContext(returned.search, data), {selected:ids, metric:"assists", basis, notice:""});
      }
    }
    const direct = new URL(buildComparisonLink(from, ids, "assists", {basis}), "https://fa360.example/");
    assert.equal(direct.searchParams.get("basis"), basis);
  }
});

test("ISL: enlaces anteriores y total explícito conservan el modo total", () => {
  const data = fixture(), ids = ["1001", "1002"];
  assert.equal(comparisonQuery(ids, "goals", "total"), comparisonQuery(ids, "goals"));
  assert.equal(readComparisonContext("?compare=1001,1002&metric=goals", data).basis, "total");
  assert.deepEqual(readComparisonContext("?compare=1001,1002&metric=goals&basis=total", data), {selected:ids, metric:"goals", basis:"total", notice:""});
  const safe = readComparisonContext("?compare=1001,1002&metric=xg&basis=per_appearance", data);
  assert.equal(safe.metric, "goals"); assert.equal(safe.basis, "per_appearance");
});

test("ISL: base ausente, desconocida o ambigua no habilita por90 ni pierde las identidades válidas", () => {
  const data = fixture(), prefix = "?compare=1001,1002&metric=goals";
  for (const parameter of ["basis=", "basis=per90", "basis=per_90", "basis=unknown", "basis=%3Cscript%3E", "basis=per_appearance&basis=total", "basis=per_appearance&basis=per_appearance"]) {
    const result = readComparisonContext(prefix + "&" + parameter, data);
    assert.deepEqual(result.selected, ["1001", "1002"]); assert.equal(result.metric, "goals"); assert.equal(result.basis, "total");
    assert.match(result.notice, /base de comparación.*totales publicados/);
    const returned = new URL(studyComparisonReturnLink(prefix + "&" + parameter), "https://fa360.example/");
    assert.equal(readComparisonContext(returned.search, data).basis, "total");
  }
  for (const basis of ["per90", "per_90", "", null, {}, 90]) {
    assert.throws(() => comparisonQuery(["1001", "1002"], "goals", basis), /Base de comparación/);
    assert.throws(() => buildComparisonLink("scouting", ["1001", "1002"], "goals", {basis}), /Base de comparación/);
  }
  assert.equal(readComparisonContext(null, data).basis, "total");
  assert.equal(readComparisonContext("?" + "x".repeat(4097), data).basis, "total");
});
