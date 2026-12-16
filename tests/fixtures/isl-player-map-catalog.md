# Reviewed map fixtures

`isl-player-map-catalog-2026-12-10.json` and
`isl-club-totals-current-2026-12-10.json` are exact copies of the published files
at commit `0b62611`. The catalog contains seven real matches, 217 player-match
records, 206 provider player IDs and 9,375 documented actions. The fixtures do
not replace any player evidence: every spatial file is still read from its
original project path and checked against its recorded SHA-256.

The seven-match snapshot keeps meaningful regression scenarios stable: a club
with one available map, Punjab with two separate matches, a missing sample,
late responses, altered bytes, and isolation between seasons or competitions.
The browser helper replaces only the same-origin catalog response. It runs
before fault-injection wrappers, so those wrappers can still fail the catalog
or alter a spatial response deliberately. Daily calendar fixtures remain
explicitly synthetic navigation data.

The temporary coverage-generator harness uses the matching club manifest and
10 December totals, so a newer production manifest cannot point outside the
harness. The production coverage check still reads the current manifest.

These fixtures are not a publication gate on their own.
`isl-published-player-maps.test.mjs` verifies every current catalog entry,
its real bytes and source audit, independently counts the player IDs/actions,
and checks the 31-match acquisition and excluded captures. Browser cases named
“Catálogo publicado” use the live local catalog, including explicit selection
of newly acquired maps and aggregation of all available maps. Future data
updates must retain those current-catalog checks instead of only updating this
historical snapshot.
