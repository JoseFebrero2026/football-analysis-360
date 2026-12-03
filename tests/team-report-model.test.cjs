'use strict';

// Independent regression scenarios. All match, player, action and source data
// below are synthetic. These tests use no DOM, storage service or network.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const modelPath = process.env.FA360_TEAM_REPORT_MODEL
  ? path.resolve(process.env.FA360_TEAM_REPORT_MODEL)
  : path.resolve(__dirname, '../demo-ipad/assets/team-report-model.js');
const M = require(modelPath);

const LEGACY_KEYS = [
  'FA360_RIVAL_VIDEO_ANALYSIS_V1',
  'FA360_WEB_PREVIEW_RIVAL_VIDEO_V1',
];
const V1 = 'fa360-rival-v1';
const V2 = 'fa360-rival-v2';
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6uAAAAABJRU5ErkJggg==';
const VIDEO = 'https://www.youtube.com/watch?v=abcdefghijk';

function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function action(id, extra = {}) {
  return {
    id,
    phase: 'Organización ofensiva',
    subphase: 'Inicio de juego',
    team: 'Rival',
    playername: 'Jugador sintético 1',
    sourcematch: 'Equipo ficticio A – Equipo ficticio B · prueba',
    videourl: VIDEO,
    start: '00:00',
    end: '00:12',
    observation: 'Observación sintética.\nSe conserva la segunda línea y la ñ.',
    interpretation: 'Hipótesis de prueba; no observación añadida por el modelo.',
    preparation: 'Consigna sintética.',
    review: 'Pendiente',
    priority: 'Media',
    extraurl: 'https://example.test/evidencia?fuente=prueba#momento',
    ...extra,
  };
}

function dossier(id, extra = {}) {
  return {
    id,
    own: 'Equipo ficticio propio',
    name: 'Equipo ficticio rival',
    comp: 'Competición sintética',
    date: '2030-01-02',
    official: 'https://example.test/partido',
    primaryvideo: VIDEO,
    context: 'Contexto de prueba; no corresponde a un partido real.',
    actions: [action('a_' + id)],
    ...extra,
  };
}

function workspace(schema, dossiers, selected = dossiers[0]?.id ?? null) {
  return { schema, dossiers, selected };
}

function sectionProjection(section, fromStandard = false) {
  return {
    id: section.id,
    label: fromStandard ? section.label_es : section.label,
    indicators: (fromStandard ? section.indicadores_usuario : section.indicators) || [],
    children: (section.children || []).map(x => sectionProjection(x, fromStandard)),
  };
}

function checkPreservedFields(source, result) {
  for (const [key, value] of Object.entries(source)) {
    assert.deepEqual(result[key], value, `Se perdió o modificó el campo ${key}`);
  }
}

test('el perfil de equipo coincide con el árbol completo aprobado, incluidos indicadores y orden', () => {
  // Independent, data-free fixture of the user-approved CSU3-06 structure.
  // The repository test does not depend on reports or private control files.
  const standard = {
    "canonical_tree": [
      {
        "id": "estructura",
        "label_es": "Estructura",
        "indicadores_usuario": [],
        "children": []
      },
      {
        "id": "fase_ofensiva",
        "label_es": "Fase ofensiva",
        "indicadores_usuario": [],
        "children": [
          {
            "id": "inicio_juego",
            "label_es": "Inicio del juego",
            "indicadores_usuario": [],
            "children": []
          },
          {
            "id": "desarrollo_juego",
            "label_es": "Desarrollo del juego",
            "indicadores_usuario": [],
            "children": []
          },
          {
            "id": "finalizacion",
            "label_es": "Finalización",
            "indicadores_usuario": [],
            "children": []
          }
        ]
      },
      {
        "id": "transicion_ataque_defensa",
        "label_es": "Transición ataque-defensa",
        "indicadores_usuario": [
          "Presión / no presión",
          "Repliegue",
          "Reducción del espacio del balón",
          "Presión coordinada de los jugadores cercanos",
          "Cierre del lado alejado"
        ],
        "children": []
      },
      {
        "id": "fase_defensiva",
        "label_es": "Fase defensiva",
        "indicadores_usuario": [],
        "children": [
          {
            "id": "bloque_alto",
            "label_es": "Bloque alto",
            "indicadores_usuario": [
              "Presión",
              "Tapa interior",
              "Altura de la última línea"
            ],
            "children": []
          },
          {
            "id": "bloque_medio",
            "label_es": "Bloque medio",
            "indicadores_usuario": [
              "Dentro / fuera",
              "Participación de todos",
              "Altura / repliegue"
            ],
            "children": []
          },
          {
            "id": "bloque_bajo",
            "label_es": "Bloque bajo",
            "indicadores_usuario": [
              "Área",
              "Centros",
              "Zona / hombre",
              "Borde del área",
              "Pase atrás"
            ],
            "children": []
          }
        ]
      },
      {
        "id": "transicion_defensa_ataque",
        "label_es": "Transición defensa-ataque",
        "indicadores_usuario": [
          "Combinar en el lado del balón",
          "Buscar rupturas de la última línea",
          "Cambiar al lado contrario"
        ],
        "children": []
      },
      {
        "id": "abp_ofensivas",
        "label_es": "ABP ofensivas",
        "indicadores_usuario": [],
        "children": [
          {
            "id": "corners_ofensivos",
            "label_es": "Córneres",
            "indicadores_usuario": [],
            "children": []
          },
          {
            "id": "faltas_ofensivas",
            "label_es": "Faltas",
            "indicadores_usuario": [],
            "children": []
          }
        ]
      },
      {
        "id": "abp_defensivas",
        "label_es": "ABP defensivas",
        "indicadores_usuario": [],
        "children": [
          {
            "id": "corners_defensivos",
            "label_es": "Córneres",
            "indicadores_usuario": [],
            "children": []
          },
          {
            "id": "faltas_defensivas",
            "label_es": "Faltas",
            "indicadores_usuario": [],
            "children": []
          }
        ]
      }
    ]
  };
  assert.deepEqual(
    M.SECTIONS.map(x => sectionProjection(x)),
    standard.canonical_tree.map(x => sectionProjection(x, true)),
  );
});

test('un dossier nuevo no incorpora un rival, partido, evidencia o acuerdo real precargado', () => {
  const d = M.createDossier();
  assert.equal(d.own, 'FC Goa');
  assert.equal(d.reportProfile.brand, 'fc_goa');
  for (const field of ['name', 'date', 'official', 'primaryvideo', 'context']) assert.equal(d[field], '');
  assert.deepEqual(d.actions, []);
  assert.deepEqual(d.matchPlan.decisions, []);
  assert.equal(Object.keys(d.reportProfile.blocks).length, 7);
  for (const block of Object.values(d.reportProfile.blocks)) {
    assert.equal(block.status, 'pending');
    assert.equal(block.summary, '');
    assert.equal(block.visual.dataUrl, '');
  }
  assert.equal(M.createDossier({ own: 'Equipo ficticio' }).reportProfile.brand, 'fa360');
});

test('migrar V1 conserva IDs, texto, fuentes, tiempos, estados y extensiones sin mutar el original', () => {
  const a = action('a_conservar', {
    observation: 'Texto de prueba sin recorte. '.repeat(180),
    review: 'Indicación del analista',
    draft: true,
    provenance: { source: 'Archivo sintético', fields: ['periodo', 'reloj'], verified: false },
  });
  const raw = workspace(V1, [dossier('d_conservar', {
    actions: [a],
    draft: { section: 'fase_ofensiva', unsaved: 'Borrador por terminar.' },
    attachments: [{ filename: 'prueba.csv', digest: 'huella-sintetica' }],
  })]);
  const original = JSON.stringify(raw);
  freeze(raw);
  const result = M.migrateWorkspace(raw);
  assert.equal(result.schema, V2);
  assert.equal(result.selected, 'd_conservar');
  const d = result.dossiers[0];
  checkPreservedFields(a, d.actions[0]);
  for (const field of ['id', 'own', 'name', 'comp', 'date', 'official', 'primaryvideo', 'context', 'draft', 'attachments']) {
    assert.deepEqual(d[field], raw.dossiers[0][field], field);
  }
  assert.equal(d.actions[0].sectionId, 'fase_ofensiva');
  assert.equal(JSON.stringify(raw), original);
});

test('una acción vacía o con fase desconocida se conserva sin fabricar observaciones ni clasificación', () => {
  const actions = [
    { id: 'a_vacia', phase: '', subphase: '', observation: '', draft: true },
    action('a_nueva', { phase: 'Fase pendiente futura', subphase: 'Detalle desconocido', sectionId: 'seccion_futura' }),
    action('a_desconocida', { phase: 'Sin clasificar aún', subphase: 'Por determinar' }),
  ];
  const result = M.normalizeDossier(dossier('d_incompleto', { actions }));
  assert.equal(result.actions.length, 3);
  assert.equal(result.actions[0].observation, '');
  assert.equal(result.actions[0].draft, true);
  assert.equal(result.actions[1].phase, 'Fase pendiente futura');
  assert.equal(result.actions[1].subphase, 'Detalle desconocido');
  assert.equal(result.actions[1].sectionId, 'seccion_futura');
  for (const a of result.actions) assert.equal(M.sectionForAction(a), null);
});

test('exportar y recuperar V2 conserva el perfil visual, decisiones y referencias huérfanas', () => {
  const d = dossier('d_v2', {
    reportProfile: {
      brand: 'fa360',
      structure: { system: '1-4-1-4-1', notes: 'Alturas sintéticas.' },
      blocks: {
        fase_ofensiva: {
          summary: 'Resumen sintético.', cue: 'Consigna.', status: 'partial',
          visual: { dataUrl: PIXEL, caption: 'Píxel sintético', source: 'Fixture de regresión' },
        },
      },
    },
    matchPlan: {
      decisions: [{
        id: 'p_v2', sectionId: 'fase_defensiva', text: 'Decisión sintética.',
        owner: 'Rol de prueba', trigger: 'Condición de prueba', status: 'agreed',
        actionIds: ['a_d_v2', 'a_fuente_no_disponible'],
      }],
    },
  });
  const initial = M.migrateWorkspace(workspace(V2, [d]));
  const restored = M.migrateWorkspace(JSON.stringify(initial));
  assert.deepEqual(restored, initial);
  assert.deepEqual(restored.dossiers[0].matchPlan.decisions[0].actionIds, ['a_d_v2', 'a_fuente_no_disponible']);
  assert.equal(restored.dossiers[0].reportProfile.blocks.fase_ofensiva.visual.dataUrl, PIXEL);
});

test('los respaldos procedentes de las dos claves V1 se combinan sin sustituirse entre sí', () => {
  // Storage itself belongs to the UI. Here both independent V1 payloads are
  // passed through its public model operations, without mocking localStorage.
  const common = dossier('d_comun');
  const payloads = {
    [LEGACY_KEYS[0]]: JSON.stringify(workspace(V1, [common, dossier('d_plataforma')], 'd_plataforma')),
    [LEGACY_KEYS[1]]: JSON.stringify(workspace(V1, [common, dossier('d_safari')], 'd_safari')),
  };
  const original = JSON.stringify(payloads);
  const first = M.migrateWorkspace(payloads[LEGACY_KEYS[0]]);
  const second = M.migrateWorkspace(payloads[LEGACY_KEYS[1]]);
  const result = M.mergeWorkspaces(freeze(first), freeze(second));
  assert.deepEqual(result.dossiers.map(d => d.id).sort(), ['d_comun', 'd_plataforma', 'd_safari']);
  assert.equal(result.selected, 'd_plataforma');
  assert.equal(JSON.stringify(payloads), original);
  assert.equal(result.dossiers.flatMap(d => d.actions).length, 3);
});

test('un conflicto de ID crea una copia independiente y conserva los vínculos del plan', () => {
  const current = workspace(V2, [dossier('d_colision', { context: 'Versión local.' })]);
  const incomingDossier = dossier('d_colision', {
    context: 'Versión importada distinta.',
    actions: [action('a_referenciada', { observation: 'Contenido del respaldo importado.' })],
    matchPlan: { decisions: [{ id: 'p_conservar', sectionId: 'fase_defensiva', text: 'Plan importado.', actionIds: ['a_referenciada', 'a_ausente'] }] },
  });
  const incoming = workspace(V1, [incomingDossier]);
  const originals = [JSON.stringify(current), JSON.stringify(incoming)];
  const merged = M.mergeWorkspaces(freeze(current), freeze(incoming));
  assert.equal(merged.dossiers.length, 2);
  const local = merged.dossiers.find(d => d.id === 'd_colision');
  const imported = merged.dossiers.find(d => d.id !== 'd_colision');
  assert.equal(local.context, 'Versión local.');
  assert.equal(imported.context, 'Versión importada distinta.');
  assert.equal(imported.actions[0].id, 'a_referenciada');
  assert.equal(imported.matchPlan.decisions[0].id, 'p_conservar');
  assert.deepEqual(imported.matchPlan.decisions[0].actionIds, ['a_referenciada', 'a_ausente']);
  assert.equal(new Set(merged.dossiers.map(d => d.id)).size, 2);
  assert.deepEqual([JSON.stringify(current), JSON.stringify(incoming)], originals);
  assert.deepEqual(M.mergeWorkspaces(merged, incoming), merged, 'Reimportar el mismo conflicto no debe generar otra copia');
});

test('cambiar solo el orden de las propiedades JSON no duplica un dossier idéntico', () => {
  const first = dossier('d_igual');
  const reordered = Object.fromEntries(Object.entries(first).reverse());
  const result = M.mergeWorkspaces(workspace(V1, [first]), workspace(V2, [reordered]));
  assert.equal(result.dossiers.length, 1);
  assert.equal(result.dossiers[0].id, 'd_igual');
});

test('los aliases de ambas versiones mantienen el significado y el texto original de las fases', () => {
  const cases = [
    ['Organización ofensiva', 'fase_ofensiva'],
    ['Momentos con balón', 'fase_ofensiva'],
    ['Fase ofensiva', 'fase_ofensiva'],
    ['Organización defensiva', 'fase_defensiva'],
    ['Momentos sin balón', 'fase_defensiva'],
    ['Fase defensiva', 'fase_defensiva'],
    ['Transición ataque-defensa', 'transicion_ataque_defensa'],
    ['Transición defensa–ataque', 'transicion_defensa_ataque'],
    ['  ORGANIZACIÓN   OFENSIVA  ', 'fase_ofensiva'],
  ];
  const result = M.normalizeDossier(dossier('d_aliases', {
    actions: cases.map(([phase], i) => action('a_alias_' + i, { phase })),
  }));
  cases.forEach(([phase, expected], index) => {
    assert.equal(result.actions[index].phase, phase, 'La migración debe conservar la etiqueta original');
    assert.equal(M.sectionForAction(result.actions[index]), expected, phase);
  });
});

test('las ABP ambiguas se mantienen sin dirección; solo una indicación explícita permite separarlas', () => {
  const cases = [
    ['Córner ofensivo', 'abp_ofensivas'],
    ['Córner defensivo', 'abp_defensivas'],
    ['Falta ofensiva', 'abp_ofensivas'],
    ['Falta defensiva', 'abp_defensivas'],
    ['Córner', null],
    ['Saque de banda', null],
    ['Otras ABP', null],
    ['Córner ofensivo / defensivo', null],
  ];
  const result = M.normalizeDossier(dossier('d_abp', {
    actions: cases.map(([subphase], i) => action('a_abp_' + i, { phase: 'Acciones a balón parado', subphase })),
  }));
  cases.forEach(([subphase, expected], index) => {
    assert.equal(result.actions[index].subphase, subphase);
    assert.equal(M.sectionForAction(result.actions[index]), expected, subphase);
  });
  assert.equal(M.sectionForAction({ phase: 'ABP', subphase: 'Córner', sectionId: 'abp_defensivas' }), 'abp_defensivas');
});

test('el plan cambia la perspectiva solo si el equipo está identificado sin ambigüedad', () => {
  const d = dossier('d_perspectiva');
  const cases = [
    ['Organización ofensiva', 'Progresión', 'fase_ofensiva', 'fase_defensiva'],
    ['Organización defensiva', 'Bloque medio', 'fase_defensiva', 'fase_ofensiva'],
    ['Transición ataque-defensa', 'Pérdida', 'transicion_ataque_defensa', 'transicion_defensa_ataque'],
    ['Transición defensa-ataque', 'Recuperación', 'transicion_defensa_ataque', 'transicion_ataque_defensa'],
    ['Acciones a balón parado', 'Córner ofensivo', 'abp_ofensivas', 'abp_defensivas'],
    ['Acciones a balón parado', 'Falta defensiva', 'abp_defensivas', 'abp_ofensivas'],
  ];
  for (const [phase, subphase, ownSection, rivalSection] of cases) {
    for (const team of ['Equipo propio', d.own]) assert.equal(M.planSectionForAction({ phase, subphase, team }, d), ownSection);
    for (const team of ['Rival', d.name]) assert.equal(M.planSectionForAction({ phase, subphase, team }, d), rivalSection);
    for (const team of ['Ambos', 'Sin determinar', 'Otro equipo ficticio', '']) assert.equal(M.planSectionForAction({ phase, subphase, team }, d), null);
  }
  assert.equal(M.planSectionForAction({ phase: 'ABP', subphase: 'Córner', team: 'Rival' }, d), null);
  assert.equal(M.planSectionForAction(action('a_igual', { team: 'Mismo nombre' }), { own: 'Mismo nombre', name: 'Mismo nombre' }), null);
});

test('tener un enlace y un intervalo válido no convierte una evidencia pendiente en observada', () => {
  const source = action('a_clip', { review: 'Pendiente' });
  const result = M.normalizeDossier(dossier('d_clip', { actions: [source] })).actions[0];
  assert.equal(M.hasClip(result), true, 'El segundo cero es un inicio válido');
  assert.equal(result.start, '00:00');
  assert.equal(result.end, '00:12');
  assert.equal(result.review, 'Pendiente');
  assert.equal(result.extraurl, source.extraurl);
  assert.equal(M.hasClip({ ...result, videourl: 'https://youtube.com.example.test/watch?v=abcdefghijk' }), false);
});

test('los IDs de acciones duplicados se rechazan para evitar referencias del plan ambiguas', () => {
  const raw = dossier('d_duplicate', {
    actions: [action('a_repetida'), action('a_repetida', { observation: 'Otra acción.' })],
    matchPlan: { decisions: [{ id: 'p_ambiguo', actionIds: ['a_repetida'] }] },
  });
  const before = JSON.stringify(raw);
  assert.throws(() => M.normalizeDossier(freeze(raw)), { code: 'DUPLICATE_ID' });
  assert.equal(JSON.stringify(raw), before);
});

test('sobrepasar 500 acciones o 50 dossiers provoca rechazo explícito, sin recortar datos', () => {
  const tooManyActions = dossier('d_exceso', {
    actions: Array.from({ length: 501 }, (_, i) => action('a_' + i)),
  });
  const before = JSON.stringify(tooManyActions);
  assert.throws(() => M.normalizeDossier(freeze(tooManyActions)), { code: 'ACTION_LIMIT' });
  assert.equal(JSON.stringify(tooManyActions), before);
  assert.throws(() => M.migrateWorkspace(workspace(V1, Array.from({ length: 51 }, (_, i) => dossier('d_' + i)))), { code: 'DOSSIER_LIMIT' });
});

test('una fusión que excede la capacidad falla de forma completa y conserva ambos respaldos', () => {
  const current = workspace(V2, Array.from({ length: 25 }, (_, i) => dossier('d_local_' + i, { name: 'Rival sintético local ' + i })));
  const incoming = workspace(V1, Array.from({ length: 26 }, (_, i) => dossier('d_import_' + i, { name: 'Rival sintético importado ' + i })));
  const before = [JSON.stringify(current), JSON.stringify(incoming)];
  assert.throws(() => M.mergeWorkspaces(freeze(current), freeze(incoming)), { code: 'DOSSIER_LIMIT' });
  assert.deepEqual([JSON.stringify(current), JSON.stringify(incoming)], before);
});

test('respaldos desconocidos o corruptos fallan sin parecer una importación vacía correcta', () => {
  assert.throws(() => M.migrateWorkspace('{"schema":'), { code: 'INVALID_JSON' });
  assert.throws(() => M.migrateWorkspace(workspace('fa360-rival-v99', [])), { code: 'INVALID_SCHEMA' });
  assert.throws(() => M.migrateWorkspace({ schema: V1, dossiers: {} }), { code: 'INVALID_ARRAY' });
  assert.throws(() => M.normalizeDossier(dossier('d_id', { id: '../ruta-no-valida' })), { code: 'INVALID_ID' });
});

test('un respaldo no puede introducir propiedades de prototipo ni una URL ejecutable', () => {
  const dangerous = JSON.parse('{"id":"d_unsafe","actions":[],"metadata":{"__proto__":{"fa360_polluted":true}}}');
  assert.throws(() => M.normalizeDossier(dangerous), { code: 'UNSAFE_KEY' });
  assert.equal(Object.prototype.fa360_polluted, undefined);
  assert.throws(() => M.normalizeDossier(dossier('d_url', { official: 'javascript:alert(1)' })), { code: 'UNSAFE_URL' });
  assert.equal(M.cleanURL('data:text/html,prueba'), null);
  const incomplete = M.normalizeDossier(dossier('d_borrador_url', { primaryvideo: 'https://' }));
  assert.equal(incomplete.primaryvideo, 'https://');
  assert.equal(M.youtube(incomplete.primaryvideo), null);
});

test('las imágenes preservadas son raster y las inválidas o mayores de 600 KiB se rechazan sin truncar', () => {
  assert.equal(M.validateVisualDataUrl(PIXEL), PIXEL);
  assert.throws(() => M.validateVisualDataUrl('data:image/svg+xml;base64,' + Buffer.from('<svg></svg>').toString('base64')), { code: 'INVALID_VISUAL' });
  assert.throws(() => M.validateVisualDataUrl('data:image/png;base64,' + Buffer.from('Esto no es PNG').toString('base64')), { code: 'INVALID_VISUAL' });
  const bytes = Buffer.alloc(600 * 1024 + 1);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(bytes);
  assert.throws(() => M.validateVisualDataUrl('data:image/png;base64,' + bytes.toString('base64')), { code: 'VISUAL_LIMIT' });
});
