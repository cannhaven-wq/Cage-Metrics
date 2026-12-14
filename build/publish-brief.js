#!/usr/bin/env node
// =============================================================================
// publish-brief.js — build the Fight Intelligence brief for the next card.
// =============================================================================
// PLAIN ENGLISH: reads the next card's fighters and market from the database,
// arranges them into a brief (brief.js), checks it (every number has a source,
// no pick language), and saves it as a DRAFT. A person then reads it and runs
// this again with --publish. Nothing is published by a schedule.
//
// IT WRITES NO SENTENCE OF ITS OWN ABOUT A FIGHT. Measured lines come from
// brief.js, readings from fight-insights.js::buildMatchupNotes (the same
// neutral notes Card Lab shows), and storylines only from a file a person
// wrote and signed (--storylines path.json: { "<fight_id>": { text, author,
// written_at } }).
//
// Run:  node build/publish-brief.js                    draft, next card
//       node build/publish-brief.js --event 6827       draft, that card
//       node build/publish-brief.js --publish          publish what validates
//       node build/publish-brief.js --print            print it, write nothing
//
// Needs SUPABASE_SERVICE_ROLE_KEY to write (event_briefs is service_role
// only). Without it, it prints the brief and writes nothing — a dry run.
// It is on NO cron and no workflow, on purpose.
// =============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const Brief = require('../brief.js');
const Insights = require('../fight-insights.js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://uftancejftcryfvbggll.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';

function arg(name) {
  const i = process.argv.indexOf('--' + name);
  if (i === -1) return null;
  const v = process.argv[i + 1];
  return (v && !v.startsWith('--')) ? v : true;
}

function ageOn(dob, nowIso) {
  if (!dob) return null;
  const d = new Date(dob), n = new Date(nowIso);
  if (!isFinite(d.getTime())) return null;
  let a = n.getUTCFullYear() - d.getUTCFullYear();
  if (n.getUTCMonth() < d.getUTCMonth() ||
      (n.getUTCMonth() === d.getUTCMonth() && n.getUTCDate() < d.getUTCDate())) a--;
  return a;
}

// Pure. A fighter's record, last fight and layoff, COUNTED from completed
// fights before the card — not read from fighters.ufc_wins, which is a stored
// column that goes stale and was found wrong for a main-event fighter on the
// first real brief. `history` rows: { fighter_a_id, fighter_b_id,
// fighter_a_name, fighter_b_name, winner_id, method, end_round, event_date,
// event_name }.
function withHistory(fighters, history, eventDate) {
  const cutoff = Date.parse(eventDate);
  return (fighters || []).map(f => {
    const mine = (history || []).filter(h => (h.fighter_a_id === f.id || h.fighter_b_id === f.id) &&
      h.method && Date.parse(h.event_date) < cutoff)
      .sort((x, y) => Date.parse(y.event_date) - Date.parse(x.event_date));
    const last = mine[0];
    return Object.assign({}, f, {
      ufc_wins: mine.filter(h => h.winner_id === f.id).length,
      ufc_losses: mine.filter(h => h.winner_id != null && h.winner_id !== f.id).length,
      ufc_draws: 0,
      ufc_no_winner: mine.filter(h => h.winner_id == null).length,
      stats_as_of: f.stats_as_of || f.updated_at || null,
      last_fight: last ? {
        date: last.event_date, event: last.event_name,
        opponent: last.fighter_a_id === f.id ? last.fighter_b_name : last.fighter_a_name,
        result: last.winner_id == null ? 'no winner' : (last.winner_id === f.id ? 'won' : 'lost'),
        method: last.method, round: last.end_round
      } : null
    });
  });
}

// Pure: rows in, brief out. Exported so tests can drive it without a database.
//
// `rows.history` / `rows.rounds` / `rows.opp_history` (written by
// build/brief-rows.js) are the fights before the card. When they are there,
// records and layoffs are counted from them and every section gains its
// history blocks and talking points; when they are not, the brief is built
// from the stored totals and the measured lines alone.
//
// `rows.age_as_of` fixes the day ages are worked out on, so a brief frozen on
// one day can be re-issued later without a birthday changing a line.
// `rows.edition` says what kind of issue this is (see brief.js::overview).
function build(rows, nowIso, storylines, developments) {
  const fighters = {};
  const hasHistory = Array.isArray(rows.history);
  const ageDay = rows.age_as_of || nowIso;
  const fighterRows = hasHistory ? withHistory(rows.fighters || [], rows.history, rows.event.event_date)
                                 : (rows.fighters || []);
  const stored = {};
  (rows.fighters || []).forEach(f => { stored[f.id] = f; });
  fighterRows.forEach(f => {
    const given = (stored[f.id] || {}).age;
    fighters[f.id] = Object.assign({}, f, { age: given != null ? given : ageOn(f.dob, ageDay) });
  });
  const market = {};
  (rows.market || []).forEach(m => { market[m.fight_id] = m; });
  const readings = {};
  (rows.fights || []).forEach(f => {
    const a = fighters[f.fighter_a_id], b = fighters[f.fighter_b_id];
    if (!a || !b) return;
    // A brief re-issued from one frozen earlier keeps that brief's readings
    // word for word: they were made from the figures as they stood then.
    if (rows.readings && rows.readings[f.id]) { readings[f.id] = rows.readings[f.id]; return; }
    const m = market[f.id];
    // A reading may only rest on a number the brief also prints. Rates are
    // not printed for a fighter with too few fights, so they are not compared.
    const thin = x => ((+x.ufc_wins || 0) + (+x.ufc_losses || 0) + (+x.ufc_draws || 0)) < Brief.MIN_FIGHTS_FOR_RATES;
    const noRates = x => Object.assign({}, x, { slpm: null, sapm: null, str_acc: null, str_def: null, td_avg: null, td_acc: null, td_def: null, sub_avg: null });
    const eitherThin = thin(a) || thin(b);
    const ra = eitherThin ? noRates(a) : a, rb = eitherThin ? noRates(b) : b;
    const ctx = { weightClass: f.weight_class, cardioMap: rows.cardioMap || {}, baseRates: rows.baseRates || {},
                  bookCount: m && m.book_count != null ? +m.book_count : null };
    readings[f.id] = Insights.buildMatchupNotes(ra, rb, ctx)
      .map(n => ({ text: n.text, basis: 'CFL\'s reading of the UFCStats figures above. A measured difference, not a forecast.' }))
      .concat(Insights.buildMatchupCaveats(ra, rb, ctx)
        .map(t => ({ text: t, basis: 'A limit on how much this fight\'s data can tell you.' })));
  });
  return Brief.compose({ event: rows.event, fights: rows.fights, fighters, market, readings,
                         storylines: storylines || {}, developments: developments || {}, now: nowIso,
                         history: hasHistory ? rows.history : undefined, rounds: rows.rounds, oppHistory: rows.opp_history,
                         edition: rows.edition || null });
}

// OFFLINE: build a draft from a rows file somebody already read out of the
// database, and write it to a file. Touches no database at all. This is how a
// brief is drafted where the migration that creates `event_briefs` has not
// been applied, and how a person reads a draft before anything is published.
//   node build/publish-brief.js --rows rows.json --developments dev.json --out draft.json
// The rows file comes from build/brief-rows.js.
function offline(nowIso) {
  const rows = JSON.parse(fs.readFileSync(path.resolve(arg('rows')), 'utf8'));
  const dPath = arg('developments'), sPath = arg('storylines');
  const devs = dPath && dPath !== true ? JSON.parse(fs.readFileSync(path.resolve(dPath), 'utf8')) : {};
  const stories = sPath && sPath !== true ? JSON.parse(fs.readFileSync(path.resolve(sPath), 'utf8')) : {};
  // --historical <day the data was frozen>: this card is over, and the brief
  // is being assembled afterwards from rows dated before it. Said on the page.
  const hist = arg('historical');
  if (hist && hist !== true) {
    rows.edition = { kind: 'historical_demonstration', assembled_on: nowIso.slice(0, 10), data_frozen_on: hist };
    if (!rows.age_as_of) rows.age_as_of = (rows.frozen_from && rows.frozen_from.built_at) || hist;
  }
  const brief = build(rows, nowIso, stories, devs.developments || devs);
  const problems = Brief.validate(brief);
  if (problems.length) {
    console.error('[brief] NOT SAVED. It does not pass its own checks:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  const draft = Object.assign({ status: 'draft', built_at: nowIso, published_at: null, updated_at: nowIso,
    event_name: rows.event.name, event_date: rows.event.event_date },
    rows.edition ? { edition: rows.edition.kind === 'historical_demonstration' ? 'historical demonstration' : rows.edition.kind } : {}, brief);
  const out = arg('out');
  if (out && out !== true) {
    fs.writeFileSync(path.resolve(out), JSON.stringify(draft, null, 1) + '\n');
    console.log('[brief] saved as DRAFT to ' + out + ': ' + brief.title + ' (' + brief.body.sections.length + ' fights). Not published.');
  } else console.log(JSON.stringify(draft, null, 2));
}

async function main() {
  const nowIso = arg('now') && arg('now') !== true ? new Date(arg('now')).toISOString() : new Date().toISOString();
  if (arg('rows') && arg('rows') !== true) return offline(nowIso);
  const printOnly = !!arg('print') || !SERVICE_KEY;
  const { createClient } = require('@supabase/supabase-js');
  const key = SERVICE_KEY || process.env.SUPABASE_KEY;
  if (!key) { console.error('[brief] no Supabase key in the environment; nothing to read. Exiting.'); process.exit(2); }
  const sb = createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const eventArg = arg('event');
  let q = sb.from('events').select('id, name, event_date, location');
  q = eventArg && eventArg !== true ? q.eq('id', Number(eventArg))
    : q.eq('is_upcoming', true).order('event_date', { ascending: true }).limit(1);
  const { data: evs, error: evErr } = await q;
  if (evErr || !evs || !evs.length) { console.error('[brief] no event found', evErr && evErr.message); process.exit(1); }
  const event = evs[0];

  const { data: fights } = await sb.from('fights')
    .select('id, event_id, fighter_a_id, fighter_b_id, fighter_a_name, fighter_b_name, is_main_event, is_title_fight, weight_class, is_active')
    .eq('event_id', event.id);
  const live = (fights || []).filter(f => f.is_active !== false);
  if (!live.length) { console.error('[brief] the card has no fights; refusing to build an empty brief'); process.exit(1); }
  const ids = Array.from(new Set(live.flatMap(f => [f.fighter_a_id, f.fighter_b_id]).filter(Boolean)));
  const { data: fighterRows } = await sb.from('fighters').select('*').in('id', ids);
  // Every completed fight these fighters have at a UFC event, for the counted
  // record and the layoff. NOT YET RUN against the real database (T-112).
  const { data: hist, error: hErr } = await sb.from('fights')
    .select('fighter_a_id, fighter_b_id, fighter_a_name, fighter_b_name, winner_id, method, end_round, is_active, events(event_date, name)')
    .or('fighter_a_id.in.(' + ids.join(',') + '),fighter_b_id.in.(' + ids.join(',') + ')')
    .not('method', 'is', null);
  if (hErr) { console.error('[brief] could not read fight history; refusing to guess records:', hErr.message); process.exit(1); }
  const history = (hist || []).filter(h => h.is_active !== false && h.events)
    .map(h => Object.assign({}, h, { event_date: h.events.event_date, event_name: h.events.name }));
  const fighters = withHistory(fighterRows || [], history, event.event_date);
  const { data: market, error: mErr } = await sb.from('v_fight_market_movement').select('*').eq('event_id', event.id);
  if (mErr) console.warn('[brief] market view unavailable; the brief will say no price was captured:', mErr.message);

  let storylines = {}, developments = {};
  const sPath = arg('storylines'), dPath = arg('developments');
  if (sPath && sPath !== true) storylines = JSON.parse(fs.readFileSync(path.resolve(sPath), 'utf8'));
  if (dPath && dPath !== true) {
    const d = JSON.parse(fs.readFileSync(path.resolve(dPath), 'utf8'));
    developments = d.developments || d;
  }

  const brief = build({ event, fights: live, fighters: fighters || [], market: market || [] }, nowIso, storylines, developments);
  const problems = Brief.validate(brief);
  if (problems.length) {
    console.error('[brief] NOT SAVED. It does not pass its own checks:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  if (printOnly) {
    console.log(JSON.stringify(brief, null, 2));
    console.error('[brief] dry run: nothing written' + (SERVICE_KEY ? '' : ' (no SUPABASE_SERVICE_ROLE_KEY)'));
    return;
  }
  const publish = !!arg('publish');
  const row = { event_id: event.id, title: brief.title, sample: brief.sample, overview: brief.overview,
                body: Object.assign({ format: brief.format }, brief.body),
                sources: brief.sources, limitations: brief.limitations, data_as_of: brief.data_as_of,
                updated_at: nowIso, status: publish ? 'published' : 'draft' };
  if (publish) {
    const { data: was } = await sb.from('event_briefs').select('published_at').eq('event_id', event.id).maybeSingle();
    row.published_at = (was && was.published_at) || nowIso;   // first publication time is kept
  }
  const { error } = await sb.from('event_briefs').upsert(row, { onConflict: 'event_id' });
  if (error) { console.error('[brief] write failed:', error.message); process.exit(1); }
  console.log('[brief] ' + (publish ? 'PUBLISHED' : 'saved as draft') + ': ' + brief.title +
              ' (' + brief.body.sections.length + ' fights)');
}

module.exports = { build, ageOn, withHistory };
if (require.main === module) main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
