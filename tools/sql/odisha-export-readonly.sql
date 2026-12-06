-- FA360 | Recuperacion de solo lectura de PitchAPI
-- Ejecutar en SQL Editor del proyecto Supabase autorizado.
-- Exportar el resultado completo como CSV o JSON, sin publicarlo.
-- No solicita datos a PitchAPI, no escribe registros ni modifica permisos.
-- Si existen varios propietarios, no devuelve sus payloads.
WITH target(match_id, official_match_id, expected_date, expected_home, expected_away, odisha_home) AS (
  VALUES
    ('m_3iIr91', 194639, DATE '2026-10-14', 2, 1, false),
    ('m_3KhNX0', 194641, DATE '2026-10-17', 1, 1, false),
    ('m_2jOcWo', 194647, DATE '2026-10-24', 0, 0, true),
    ('m_2yiD4P', 194658, DATE '2026-11-05', 3, 2, false),
    ('m_4Kj4n3', 194673, DATE '2026-12-04', 1, 2, true)
), types(data_type) AS (
  VALUES ('stats'), ('lineups'), ('players'), ('shots'), ('heatmaps'),
         ('network'), ('advanced'), ('advancedPlayers'), ('momentum')
), owners AS (
  SELECT DISTINCT m.user_id
  FROM public.fa360_matches m
  JOIN target t ON t.match_id = m.match_id
  WHERE m.source = 'PitchAPI'
    AND m.league_id = 'l_1qpFVw' AND m.season = '2026/2027'
    AND m.user_id IS NOT NULL
), owner_scope AS (
  SELECT count(*) AS owner_count FROM owners
), checked AS (
  SELECT t.*, k.data_type, o.owner_count,
    m.match_date, m.home_team_id, m.home_team_name,
    m.away_team_id, m.away_team_name, m.score_home, m.score_away,
    d.fetched_at, d.validation_status, d.connector_version, d.payload,
    CASE
      WHEN o.owner_count = 0 THEN 'no_owner'
      WHEN o.owner_count <> 1 THEN 'ambiguous_owner'
      WHEN m.match_id IS NULL THEN 'calendar_missing'
      WHEN m.status IS DISTINCT FROM 'finished' THEN 'not_finished'
      WHEN m.match_date::date IS DISTINCT FROM t.expected_date
        OR m.score_home IS DISTINCT FROM t.expected_home
        OR m.score_away IS DISTINCT FROM t.expected_away
        OR (CASE WHEN t.odisha_home THEN lower(trim(m.home_team_name))
                 ELSE lower(trim(m.away_team_name)) END)
           IS DISTINCT FROM 'odisha fc'
        THEN 'calendar_disagrees'
      WHEN d.match_id IS NULL THEN 'missing'
      WHEN d.payload IS NULL OR d.payload::jsonb IN ('null'::jsonb, '{}'::jsonb, '[]'::jsonb)
        THEN 'empty_payload'
      ELSE 'available'
    END AS recovery_state
  FROM target t
  CROSS JOIN types k
  CROSS JOIN owner_scope o
  LEFT JOIN owners own ON o.owner_count = 1
  LEFT JOIN public.fa360_matches m
    ON m.user_id = own.user_id AND m.match_id = t.match_id
   AND m.source = 'PitchAPI' AND m.league_id = 'l_1qpFVw' AND m.season = '2026/2027'
  LEFT JOIN public.fa360_match_data d
    ON d.user_id = own.user_id AND d.source = 'PitchAPI'
   AND d.match_id = m.match_id AND d.data_type = k.data_type
)
SELECT 'fa360.pitch-storage-export-v1' AS format_version,
       'PitchAPI' AS source, 'l_1qpFVw' AS league_id,
       '2026/2027' AS season, official_match_id, match_id, expected_date,
       match_date, home_team_id, home_team_name, away_team_id, away_team_name,
       score_home, score_away, data_type, owner_count,
       recovery_state, fetched_at, validation_status, connector_version,
       CASE WHEN recovery_state = 'available' THEN payload ELSE NULL END AS payload
FROM checked
ORDER BY expected_date, data_type;
