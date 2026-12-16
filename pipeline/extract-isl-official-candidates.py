#!/usr/bin/env python3
"""Normalize already captured public ISL HTML, without running page JavaScript.

This script performs no network requests. It does not call internal APIs or
load-more URLs. Candidates are emitted only after all three 13-club tables and
the finished calendar reconcile with the independent project results snapshot.
"""

import argparse
import hashlib
import json
import re
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote


class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.current = None
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.current = ""

    def handle_data(self, data):
        if self.current is not None:
            self.current += data

    def handle_endtag(self, tag):
        if tag == "script" and self.current is not None:
            self.scripts.append(self.current)
            self.current = None


def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write_json(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def page_payload(path, assignment=None, encoded_key=None):
    parser = Scripts()
    parser.feed(Path(path).read_text(encoding="utf-8"))
    found = []
    for script in parser.scripts:
        if assignment:
            match = re.search(r"window\." + re.escape(assignment) + r"\s*=\s*", script)
            if match:
                value, _ = json.JSONDecoder().raw_decode(script[match.end():])
                found.append(value)
        else:
            for match in re.finditer(r'window\["[^"\]]+"\]\s*=\s*("(?:[^"\\]|\\.)*")', script):
                value = json.loads(unquote(json.loads(match.group(1))))
                if encoded_key in value:
                    found.append(value)
    if len(found) != 1:
        raise ValueError(f"Expected exactly one {assignment or encoded_key} payload in {path}, got {len(found)}")
    return found[0]


def integer(value, label):
    if isinstance(value, bool) or not re.fullmatch(r"\d+", str(value)):
        raise ValueError(f"Invalid nonnegative integer for {label}: {value!r}")
    return int(value)


def unique_by(rows, key):
    out = {}
    for row in rows:
        row_id = str(row[key])
        if row_id in out:
            raise ValueError(f"Duplicate {key}: {row_id}")
        out[row_id] = row
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--capture-dir", required=True, type=Path)
    ap.add_argument("--baseline", required=True, type=Path)
    ap.add_argument("--reference-snapshot", required=True, type=Path)
    ap.add_argument("--snapshot-date", help="Optional assertion of capture date in UTC, YYYY-MM-DD")
    args = ap.parse_args()
    dest = args.capture_dir
    evidence_manifest = load_json(dest / "retrieval-manifest.json")
    sources = {r["name"]: r for r in evidence_manifest["sources"]}
    for name in ("standings", "shots_club", "chances_club", "calendar"):
        r = sources[name]
        actual = hashlib.sha256((dest / (name + ".html")).read_bytes()).hexdigest()
        if r.get("status") != 200 or not r.get("robots_allowed") or r["sha256"] != actual:
            raise ValueError(f"Capture or hash failed: {name}")

    previous = load_json(args.reference_snapshot)
    canonical = unique_by(previous["clubs"], "isl_club_id")
    expected_ids = set(canonical)
    if len(expected_ids) != 13:
        raise ValueError("Reference must identify 13 canonical clubs")
    baseline = load_json(args.baseline)
    if baseline["competition"] != previous["competition"] or baseline["season"] != "2026/27":
        raise ValueError("Baseline competition/season mismatch")
    baseline_clubs = unique_by(baseline["teams"], "isl_club_id")
    if set(baseline_clubs) != expected_ids:
        raise ValueError("Baseline club membership mismatch")

    standings = page_payload(dest / "standings.html", encoded_key="standingsData")
    shots = page_payload(dest / "shots_club.html", assignment="statslisting_12_1")
    chances = page_payload(dest / "chances_club.html", assignment="statslisting_12_1")
    calendar = page_payload(dest / "calendar.html", assignment="fixtures_11_1")
    if standings["series_id"] != 944 or len(standings["standingsData"]) != 1:
        raise ValueError("Unexpected official series or standings groups")
    extra = json.loads(standings["meta_info"]["extraData"])
    if extra["default_filter_year"]["selected_year"] != "2026-27":
        raise ValueError("Standings season mismatch")
    club_tables = {"standings": unique_by(standings["standingsData"][0]["teams"]["team"], "team_id")}
    for name, payload, stat_id in (("shots", shots, "129"), ("chances_created", chances, "198")):
        if str(payload["urlSeriesId"]) != "944" or str(payload["urlStatsId"]) != stat_id or str(payload["teamStats"]["stat_id"]) != stat_id:
            raise ValueError(f"Unexpected official season/metric: {name}")
        season = [v for v in payload["metaInfo"]["filter"]["Season"]["items"] if str(v["id"]) == "944"]
        if len(season) != 1 or season[0]["display_name"] != "2026-27":
            raise ValueError(f"Ambiguous season name: {name}")
        club_tables[name] = unique_by(payload["teamStats"]["data"], "team_id")
    if any(set(table) != expected_ids for table in club_tables.values()):
        raise ValueError("Table truncated, duplicate IDs, or wrong club membership")

    mapping = []
    goals = []
    seen_official_ids = set()
    baseline_by_key = {}
    for row in baseline["matches"]:
        key = (row["date"], str(row["home_id"]), str(row["away_id"]))
        if key in baseline_by_key:
            raise ValueError("Ambiguous result join")
        baseline_by_key[key] = row
    for event in calendar["matches"]:
        if event.get("event_state") != "R":
            continue
        if event.get("series_id") != "944" or event.get("event_stage") != "league" or event.get("event_status") != "Match Completed":
            raise ValueError("Unexpected final match classification")
        match_id = str(event["game_id"])
        if match_id in seen_official_ids:
            raise ValueError("Duplicate official match ID")
        seen_official_ids.add(match_id)
        home, away = event["participants"]
        if str(home["id"]) not in expected_ids or str(away["id"]) not in expected_ids:
            raise ValueError("Unknown participant in final match")
        kickoff = datetime.fromisoformat(event["start_date"])
        date = kickoff.date().isoformat()
        key = (date, str(home["id"]), str(away["id"]))
        official_score = (integer(home["value"], "home score"), integer(away["value"], "away score"))
        result = baseline_by_key.get(key)
        if result is None or (result["home_goals"], result["away_goals"]) != official_score:
            raise ValueError(f"Official/calendar result mismatch: {key}")
        mapping.append({
            "official_match_id": match_id, "project_result_id": result["id"],
            "date": date, "kickoff_source": event["start_date"],
            "home_id": str(home["id"]), "away_id": str(away["id"]),
            "home": home["name"], "away": away["name"],
            "home_goals": official_score[0], "away_goals": official_score[1],
            "status": "finished", "source_url": f"https://www.indiansuperleague.com/matchcentre/{match_id}",
        })
        for side, participant in (("home", home), ("away", away)):
            scorers = [g for g in participant.get("players_involved", []) if g.get("type") == "goal-scorer"]
            if len(scorers) != integer(participant["value"], "goal count"):
                raise ValueError(f"Goal-event coverage mismatch: {match_id}/{side}")
            for index, goal in enumerate(scorers):
                raw = goal["value"]
                timing = re.fullmatch(r"(\d+)'(?:\((OG|P)\))?", raw)
                if timing is None:
                    raise ValueError(f"Unsupported goal time: {raw}")
                goals.append({
                    "id": f"isl-{match_id}-{side}-goal-{index+1}", "official_match_id": match_id,
                    "beneficiary_club_id": str(participant["id"]), "side": side,
                    "player_id": str(goal["id"]), "player_name": goal["name"],
                    "source_minute": int(timing[1]), "minute_added": None,
                    "second": None, "period": None, "raw_time": raw,
                    "own_goal": timing[2] == "OG", "penalty": timing[2] == "P",
                    "source_url": f"https://www.indiansuperleague.com/matchcentre/{match_id}",
                })
    if len(mapping) != len(baseline_by_key) or len(mapping) != baseline["match_count"]:
        raise ValueError("Official calendar does not cover every project result")
    mapping.sort(key=lambda m: (m["date"], m["official_match_id"]))

    checked_at = max(sources[x]["retrieved_at"] for x in ("standings", "shots_club", "chances_club", "calendar"))
    cutoff = max(m["date"] for m in mapping)
    clubs = []
    source_names = {"standings": "standings", "shots": "shots_club", "chances_created": "chances_club"}
    source_urls = {metric: sources[capture]["url"] for metric, capture in source_names.items()}
    reconciliation_fields = {"played": "played", "won": "wins", "drawn": "draws", "lost": "losses", "gf": "goals_for", "ga": "goals_against", "points": "points"}
    for cid, source_row in club_tables["standings"].items():
        row = {"isl_club_id": cid, "name": source_row["team_name"], "official_display_name": source_row["team_name"],
               "official_rank": integer(source_row["position"], "rank")}
        for output, source in (("played", "played"), ("won", "wins"), ("drawn", "draws"), ("lost", "lost"), ("gf", "gf"), ("ga", "ga"), ("points", "points")):
            row[output] = integer(source_row[source], output)
            if row[output] != baseline_clubs[cid][reconciliation_fields[output]]:
                raise ValueError(f"Standings mismatch with project results: {cid}/{output}")
        if row["played"] != row["won"] + row["drawn"] + row["lost"] or row["points"] != 3 * row["won"] + row["drawn"]:
            raise ValueError(f"Standings arithmetic mismatch: {cid}")
        row["metric_provenance"] = {}
        for metric, capture in source_names.items():
            payload = shots if metric == "shots" else chances
            sample = source_row if metric == "standings" else club_tables[metric][cid]
            games = row["played"] if metric == "standings" else integer(sample["match_played"], "metric match count")
            if games != row["played"]:
                raise ValueError(f"Mixed denominator: {cid}/{metric}")
            if metric != "standings":
                row[metric] = integer(sample["value"], metric)
            row["metric_provenance"][metric] = {
                "games_played": games, "source_url": source_urls[metric],
                "checked_at": sources[capture]["retrieved_at"],
                "source_updated_at": None,
                "source_updated_raw": None if metric == "standings" else payload["teamStats"].get("last_updated"),
                "source_updated_timezone": None,
                "capture_sha256": sources[capture]["sha256"],
            }
        if row["chances_created"] > row["shots"]:
            raise ValueError(f"More chances than shots: {cid}")
        clubs.append(row)
    clubs.sort(key=lambda c: c["official_rank"])
    if [c["official_rank"] for c in clubs] != list(range(1, 14)):
        raise ValueError("Missing or duplicate official rank")
    totals = {key: sum(c[key] for c in clubs) for key in ("played", "gf", "ga", "points", "shots", "chances_created")}
    if totals["played"] != 2 * len(mapping) or totals["gf"] != totals["ga"] or totals["gf"] != len(goals):
        raise ValueError("League totals are inconsistent")

    capture_date_utc = checked_at[:10]
    if args.snapshot_date and args.snapshot_date != capture_date_utc:
        raise ValueError(f"Snapshot date must be the UTC capture date {capture_date_utc}, not the local review date")
    snapshot_date = capture_date_utc
    stem = f"isl-club-totals-{snapshot_date}"
    snapshot = {
        "schema": "fa360.isl.club-totals-v1", "competition": previous["competition"], "season": "2026/27",
        "snapshot_date": snapshot_date, "checked_at": checked_at, "results_cutoff": cutoff,
        "origin": "Extracción puntual de datos incluidos en el HTML público de las tablas oficiales ISL. Sin endpoints internos, sin loadmore y sin ejecutar scripts. Trece clubes conciliados con el calendario oficial y los resultados del proyecto.",
        "sources": source_urls, "clubs": clubs,
        "audit_source": f"./data/audits/{stem}-audit.json",
        "rank_note": previous["rank_note"],
        "cutoff_note": "Corte establecido conciliando los PJ de clasificación, remates y ocasiones con los 53 resultados finalizados hasta el 14/12/2026. Las horas last_updated de estadísticas se conservan en crudo porque la fuente no indica su zona horaria. checked_at y snapshot_date son UTC; la revisión corresponde al 16/12/2026 en Madrid.",
        "scope_note": "Totales colectivos oficiales. No contienen posesión, xG, redes de pases ni coordenadas; no actualizan otras familias de datos ni cronologías por sí solos.",
    }
    audit = {
        "schema": "fa360.isl.club-totals-audit-v1", "competition": previous["competition"], "season": "2026/27",
        "snapshot_date": snapshot_date, "results_cutoff": cutoff, "checked_at": checked_at,
        "source": source_urls, "status": "official_html_tables_reconciled", "clubs_checked": 13,
        "club_ids_unique": True, "ranks_complete": True, "games_per_metric_match_standings": True,
        "played_sum": totals["played"], "documented_matches_expected": len(mapping),
        "goals_for_sum": totals["gf"], "goals_against_sum": totals["ga"],
        "shots_sum": totals["shots"], "chances_created_sum": totals["chances_created"],
        "independent_provider_verification": False,
        "notes": [
            "Las métricas de remates y ocasiones proceden del mismo proveedor oficial; esta conciliación no es una segunda fuente para esas métricas.",
            "Las 13 filas están en el HTML servido, aunque la interfaz pagine visualmente. No se usaron loadmore ni APIs internas.",
            "El archivo de robots permite estas rutas públicas y excluye /api, /apiv3 y loadmore; la consulta puntual no acredita licencia de redistribución masiva continuada.",
            "No se identificó tabla HTML de minutos de jugador en /stats; no se rellenaron ni estimaron minutos.",
        ],
        "result_reconciliation": {"status": "all_13_clubs_match", "matches": len(mapping), "results_cutoff": cutoff,
            "results_checked_at": baseline["checked_at"],
            "results_url": "https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/current/isl-2026-27.json",
            "baseline_sha256": hashlib.sha256(args.baseline.read_bytes()).hexdigest(),
            "fields": list(reconciliation_fields), "mismatches": []},
        "captures": [{k: v for k, v in sources[name].items() if k != "path"} for name in ("standings", "shots_club", "chances_club", "calendar")],
    }
    write_json(dest / (stem + ".json"), snapshot)
    write_json(dest / (stem + "-audit.json"), audit)
    write_json(dest / "isl-club-totals-current-candidate.json", {
        "schema": "fa360.isl.club-totals-manifest-v1", "competition": previous["competition"], "season": "2026/27",
        "path": f"./data/verified/{stem}.json", "results_cutoff": cutoff,
        "snapshot_date": snapshot_date, "checked_at": checked_at, "evidence": list(source_urls.values())})
    write_json(dest / "isl-official-finished-mapping-2026-12-16.json", {
        "schema": "fa360.isl.official-finished-mapping-v1", "competition": previous["competition"], "season": "2026/27",
        "checked_at": sources["calendar"]["retrieved_at"], "results_cutoff": cutoff,
        "source_url": sources["calendar"]["url"], "capture_sha256": sources["calendar"]["sha256"],
        "match_count": len(mapping), "status": "all_project_results_matched", "matches": mapping,
        "upcoming_note": "No se promocionan los futuros: el HTML contiene 162 registros y tipos de fase heterogéneos; este mapping sólo contiene 53 finalizados."})
    write_json(dest / "isl-official-goals-candidates-2026-12-16.json", {
        "schema": "fa360.isl.official-calendar-goals-candidate-v1", "competition": previous["competition"], "season": "2026/27",
        "checked_at": sources["calendar"]["retrieved_at"], "results_cutoff": cutoff,
        "source_url": sources["calendar"]["url"], "capture_sha256": sources["calendar"]["sha256"],
        "match_count": len(mapping), "goal_count": len(goals), "score_counts_reconciled": True,
        "status": "candidate_not_promoted", "goals": goals,
        "notes": ["Conserva minuto base publicado, sin segundos ni descuento distinguido. No inferir el periodo ni tiempo exacto de vídeo.",
                  "beneficiary_club_id indica el equipo cuyo marcador aumenta; en autogoles no identifica el club del autor.",
                  "Cada marcador por equipo coincide con el número de entradas goal-scorer; la autoría y el minuto deben conservar su procedencia y validarse antes de fusionar con fuentes más precisas."]})
    print(json.dumps({"status": "passed", "clubs": len(clubs), "results": len(mapping), "goals": len(goals), "totals": totals, "output": str(dest / (stem + ".json"))}, ensure_ascii=False))


if __name__ == "__main__":
    main()
