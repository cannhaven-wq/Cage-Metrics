#!/usr/bin/env node
// =============================================================================
// brief-rows.js — read the rows a Fight Intelligence brief is built from.
// =============================================================================
// PLAIN ENGLISH: a brief is built from a file of rows, never straight from the
// database, so that anybody can check a printed number against the rows that
// produced it. This script writes that file. It only READS, through the public
// REST API and the publishable key every visitor's browser already has.
//
// THE ONE RULE: nothing dated on or after the card. Every fight it reads is
// filtered to events dated strictly BEFORE the card's date, and it never asks
// for a result column of a bout on the card itself. That holds whether the
// card is next week or already over — which is what lets a brief for a
// finished card be rebuilt with no hindsight in it.
//
// What it reads:
//   event      the card's name, date and location
//   fights     the bouts on the card: who, at what weight. No results.
//   fighters   date of birth, reach, stance and the stored career rates.
//              NOT for a finished card: the stored rates are refreshed after
//              a fighter fights and the row's own timestamp does not move, so
//              with --from-draft these too are read back from the frozen
//              brief and the fighters table is asked for names only.
//   history    every completed fight the card's fighters have before the card
//   opp_history  every completed fight their recent opponents have before the
//              card (for "what was the opponent's record entering that fight")
//   rounds     round-by-round totals for the fights in `history`
//   market     v_fight_market_movement for the card — ONLY for a card that has
//              not happened. For a finished card that view no longer holds
//              what was captured before it, so pass --from-draft and the
//              market lines are taken from the brief that was frozen then.
//
// Run:  node build/brief-rows.js --event 5014 --out rows.json
//       node build/brief-rows.js --event 5014 --from-draft frozen.draft.json --out rows.json
// =============================================================================
'use strict';
const fs = require('fs');
const path = require('path');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://uftancejftcryfvbggll.supabase.co';
const LAST_N = 5;

function arg(name) {
  const i = process.argv.indexOf('--' + name);
  if (i === -1) return null;
  const v = process.argv[i + 1];
  return (v && !v.startsWith('--')) ? v : true;
}

function publishableKey() {
  if (process.env.SUPABASE_KEY) return process.env.SUPABASE_KEY;
  const m = fs.readFileSync(path.join(__dirname, '..', '_shared.js'), 'utf8').match(/sb_publishable_[A-Za-z0-9_-]+/);
  if (!m) throw new Error('no publishable key found in _shared.js');
  return m[0];
}

// GET with paging. A page that comes back full is followed by another, so a
// read can never stop silently at the 1000-row cap.
async function getAll(key, pathAndQuery) {
  const out = [], size = 1000;
  for (let from = 0; ; from += size) {
    const res = await fetch(SUPABASE_URL + '/rest/v1/' + pathAndQuery, {
      headers: { apikey: key, Authorization: 'Bearer ' + key, Range: from + '-' + (from + size - 1), 'Range-Unit': 'items' } });
    if (!res.ok) throw new Error('read failed (' + res.status + '): ' + pathAndQuery.slice(0, 120) + ' ' + (await res.text()).slice(0, 200));
    const page = await res.json();
    out.push.apply(out, page);
    if (page.length < size) return out;
  }
}

const chunks = (list, n) => { const o = []; for (let i = 0; i < list.length; i += n) o.push(list.slice(i, i + n)); return o; };

const HIST_COLS = 'id,event_id,fighter_a_id,fighter_b_id,fighter_a_name,fighter_b_name,winner_id,method,end_round,end_time,' +
  'scheduled_rounds,a_kd,b_kd,is_active,events!inner(event_date,name)';
const OPP_COLS = 'id,fighter_a_id,fighter_b_id,winner_id,method,is_active,events!inner(event_date)';
const ROUND_COLS = 'fight_id,round_number,fighter_a_id,fighter_b_id,a_kd,b_kd,a_sig_str_landed,b_sig_str_landed,' +
  'a_td_landed,b_td_landed,a_ctrl_seconds,b_ctrl_seconds';
const FIGHTER_COLS = 'id,name,dob,reach_in,height_in,stance,wins,losses,draws,slpm,sapm,str_acc,str_def,td_avg,td_acc,td_def,sub_avg,updated_at';

// Completed fights for a set of fighters, strictly before `cutoff`.
async function historyFor(key, ids, cutoff, cols) {
  const seen = {}, out = [];
  for (const part of chunks(ids, 40)) {
    const list = part.join(',');
    const rows = await getAll(key, 'fights?select=' + cols + '&or=(fighter_a_id.in.(' + list + '),fighter_b_id.in.(' + list + '))' +
      '&method=not.is.null&events.event_date=lt.' + cutoff + '&order=id.asc');
    rows.forEach(r => {
      if (seen[r.id] || r.is_active === false || !r.events) return;
      if (!(Date.parse(r.events.event_date) < Date.parse(cutoff))) throw new Error('a fight on or after the card came back: ' + r.id);
      seen[r.id] = true;
      const flat = Object.assign({}, r, { event_date: r.events.event_date });
      if (r.events.name) flat.event_name = r.events.name;
      delete flat.events; delete flat.is_active;
      out.push(flat);
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// A brief frozen before the card is the only record of what the market looked
// like then. These read its market lines back into the rows they were printed
// from. Nothing is inferred: a line that does not parse stops the run.
// ---------------------------------------------------------------------------
function marketFromDraft(section, fight) {
  const lines = section.measured.filter(m => m.source === 'odds');
  const text = lines.map(m => m.text);
  const row = { fight_id: fight.id, event_id: fight.event_id, last_updated: (lines[0] || {}).as_of || null };
  const cons = text.map(t => t.match(/^Across (\d+) sportsbooks?, with the bookmaker's margin removed, the market puts (.+) at (\d+)%/)).filter(Boolean)[0];
  if (!cons) return null;                                   // "has not captured a two-sided price"
  row.book_count = +cons[1];
  row.market_p_a = cons[2] === fight.fighter_a_name ? +cons[3] / 100 : 1 - (+cons[3] / 100);
  row.market_p_a = Math.round(row.market_p_a * 100) / 100;
  [['a', fight.fighter_a_name], ['b', fight.fighter_b_name]].forEach(side => {
    const prefix = 'Best captured price on ' + side[1] + ': ';
    const t = text.filter(x => x.indexOf(prefix) === 0)[0];
    const m = t && t.slice(prefix.length).match(/^([+-]\d+) at (.+)\.$/);
    if (m) { row['best_american_' + side[0]] = +m[1]; row['best_book_' + side[0]] = m[2]; }
  });
  const sp = text.map(t => t.match(/^Sportsbooks disagree by ([\d.]+) points/)).filter(Boolean)[0];
  if (sp) row.book_spread_pts = +sp[1];
  const mv = text.map(t => t.match(/^The market has moved ([\d.]+) points toward (.+) since CFL's first broad capture on (\d{4}-\d\d-\d\d) \((\d+) sportsbooks compared\)/)).filter(Boolean)[0];
  const flat = text.map(t => t.match(/^The market has barely moved since CFL's first broad capture on (\d{4}-\d\d-\d\d) \((\d+) sportsbooks compared\)/)).filter(Boolean)[0];
  const withheld = text.filter(t => /is withheld/.test(t))[0];
  const single = text.map(t => t.match(/^No movement figure yet: CFL first captured this fight across three sportsbooks on (\d{4}-\d\d-\d\d)/)).filter(Boolean)[0];
  const none = text.filter(t => /^No movement figure: fewer than three/.test(t))[0];
  if (withheld) row.movement_withheld = withheld;
  else if (mv) { row.movement_pts_a = (mv[2] === fight.fighter_a_name ? 1 : -1) * +mv[1]; row.baseline_at = mv[3]; row.matched_book_count = +mv[4]; }
  else if (flat) { row.movement_pts_a = 0; row.baseline_at = flat[1]; row.matched_book_count = +flat[2]; }
  else if (single) { row.baseline_at = row.last_updated; }
  else if (none) { row.movement_pts_a = null; }
  else throw new Error('the frozen brief has a market line this script cannot read back for fight ' + fight.id);
  return row;
}

// One fighter's printed figures, read back from the frozen brief. Only what
// was printed comes back; nothing else about the fighter is taken from today's
// database, because today's stored rates may include the card itself.
function fighterFromDraft(section, id, name) {
  const f = { id: id, name: name };
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pick = (re) => section.measured.filter(m => m.source === 'ufcstats').map(m => ({ m: m, hit: m.text.match(re) })).filter(x => x.hit)[0];
  const one = (key, re, conv) => { const x = pick(re); if (x) { f[key] = conv(x.hit[1]); return x.m; } return null; };
  one('age', new RegExp('^' + esc + ' is (\\d+)\\.$'), Number);
  one('reach_in', new RegExp('^' + esc + '\'s reach is ([\\d.]+) inches\\.$'), Number);
  one('stance', new RegExp('^' + esc + ' fights (.+)\\.$'), v => v.replace(/^./, c => c.toUpperCase()));
  const rate = [['slpm', ' lands ([\\d.]+) significant'], ['sapm', ' absorbs ([\\d.]+) significant'], ['td_avg', ' averages ([\\d.]+) takedowns'], ['td_def', ' stops (\\d+)% of takedowns']]
    .map(r => one(r[0], new RegExp('^' + esc + r[1]), Number)).filter(Boolean)[0];
  const as = rate && String(rate.sample || '').match(/last refreshed (\d{4}-\d\d-\d\d)/);
  if (as) f.stats_as_of = as[1];
  return f;
}

// The bout list as the frozen brief printed it: weight classes and card parts
// were taken from the official page then, not from the stored columns (T-114).
function fightFromDraft(section, stored, order) {
  const parts = String(section.billing || '').split(' · ');
  const first = section.measured[0] || {};
  const checked = first.source === 'ufc' && first.text.match(/\(checked (\d{4}-\d\d-\d\d)\)/);
  return {
    id: stored.id, event_id: stored.event_id, fighter_a_id: stored.fighter_a_id, fighter_b_id: stored.fighter_b_id,
    fighter_a_name: stored.fighter_a_name, fighter_b_name: stored.fighter_b_name,
    is_main_event: parts.indexOf('Main event') !== -1, is_title_fight: parts.indexOf('Title fight') !== -1,
    weight_class: parts[0] || null, card_part: parts[parts.length - 1] || null, order: order,
    card_source: first.source === 'ufc' ? 'ufc' : null, card_checked_on: checked ? checked[1] : null
  };
}

async function main() {
  const eventId = Number(arg('event'));
  if (!Number.isInteger(eventId) || eventId <= 0) { console.error('[rows] --event <id> is required'); process.exit(2); }
  const key = publishableKey();
  const draftPath = arg('from-draft');
  const frozen = draftPath && draftPath !== true ? JSON.parse(fs.readFileSync(path.resolve(draftPath), 'utf8')) : null;

  const events = await getAll(key, 'events?select=id,name,event_date,location&id=eq.' + eventId);
  if (!events.length) { console.error('[rows] no such event'); process.exit(1); }
  const event = events[0], cutoff = event.event_date;

  // Identity columns only. The result columns of this card's bouts are never asked for.
  const stored = await getAll(key, 'fights?select=id,event_id,fighter_a_id,fighter_b_id,fighter_a_name,fighter_b_name,' +
    'is_main_event,is_title_fight,weight_class,is_active&event_id=eq.' + eventId + '&order=id.asc');
  let fights;
  if (frozen) {
    fights = frozen.body.sections.map((s, i) => {
      const st = stored.filter(f => f.id === s.fight_id)[0];
      if (!st) throw new Error('the frozen brief has a fight the database does not: ' + s.fight_id);
      return fightFromDraft(s, st, i + 1);
    });
  } else {
    fights = stored.filter(f => f.is_active !== false).map(f => { const o = Object.assign({}, f); delete o.is_active; return o; });
  }
  if (!fights.length) { console.error('[rows] the card has no fights'); process.exit(1); }

  const ids = Array.from(new Set(fights.flatMap(f => [f.fighter_a_id, f.fighter_b_id]).filter(Boolean)));
  let fighters, readings = null;
  if (frozen) {
    const names = await getAll(key, 'fighters?select=id,name&id=in.(' + ids.join(',') + ')&order=id.asc');
    fighters = [];
    readings = {};
    frozen.body.sections.forEach(s => {
      const f = fights.filter(x => x.id === s.fight_id)[0];
      [f.fighter_a_id, f.fighter_b_id].forEach(id => {
        const n = names.filter(x => x.id === id)[0];
        if (!n) throw new Error('no fighter row for id ' + id);
        fighters.push(fighterFromDraft(s, id, n.name));
      });
      readings[s.fight_id] = s.reading;
    });
  } else {
    fighters = await getAll(key, 'fighters?select=' + FIGHTER_COLS + '&id=in.(' + ids.join(',') + ')&order=id.asc');
    fighters.forEach(f => { f.stats_as_of = f.updated_at; });
  }

  const history = await historyFor(key, ids, cutoff, HIST_COLS);
  // The opponents of each fighter's most recent fights, for their records going in.
  const oppIds = new Set();
  ids.forEach(id => {
    history.filter(h => h.fighter_a_id === id || h.fighter_b_id === id)
      .sort((x, y) => Date.parse(y.event_date) - Date.parse(x.event_date) || y.id - x.id).slice(0, LAST_N)
      .forEach(h => oppIds.add(h.fighter_a_id === id ? h.fighter_b_id : h.fighter_a_id));
  });
  const oppHistory = await historyFor(key, Array.from(oppIds).filter(Boolean).sort((a, b) => a - b), cutoff, OPP_COLS);

  const rounds = [];
  for (const part of chunks(history.map(h => h.id), 150)) {
    rounds.push.apply(rounds, await getAll(key, 'fight_rounds?select=' + ROUND_COLS + '&fight_id=in.(' + part.join(',') + ')&order=fight_id.asc,round_number.asc'));
  }

  let market;
  if (frozen) {
    market = frozen.body.sections.map(s => marketFromDraft(s, fights.filter(f => f.id === s.fight_id)[0])).filter(Boolean);
  } else {
    if (Date.parse(cutoff) <= Date.now() - 86400000) {
      console.error('[rows] this card is over. The market view no longer holds what was captured before it; pass --from-draft with the brief frozen then.');
      process.exit(1);
    }
    market = await getAll(key, 'v_fight_market_movement?select=*&event_id=eq.' + eventId);
  }

  const rows = {
    _note: 'Rows read for a Fight Intelligence brief by build/brief-rows.js. Every fight in history, opp_history and rounds is from an event dated before ' +
      cutoff + '. No result of a bout on this card is in this file.' +
      (frozen ? ' Market rows, the bout list, each fighter\'s age, reach, stance and career rates, and the readings are read back from the brief frozen before the card (' + path.basename(draftPath) + '); nothing was read from the market views or the stored fighter totals after the card.' : ''),
    read_at: new Date().toISOString(),
    cutoff: cutoff,
    frozen_from: frozen ? { file: path.basename(draftPath), built_at: frozen.built_at, data_as_of: frozen.data_as_of } : null,
    event: event, fights: fights, fighters: fighters, market: market, readings: readings || undefined,
    history: history, opp_history: oppHistory, rounds: rounds
  };
  const out = arg('out');
  const json = JSON.stringify(rows, null, 0).replace(/\},\{/g, '},\n{') + '\n';
  if (out && out !== true) {
    fs.writeFileSync(path.resolve(out), json);
    console.log('[rows] wrote ' + out + ': ' + fights.length + ' bouts, ' + fighters.length + ' fighters, ' + history.length +
      ' earlier fights, ' + oppHistory.length + ' opponent fights, ' + rounds.length + ' rounds, ' + market.length + ' market rows. Cutoff ' + cutoff + '.');
  } else process.stdout.write(json);
}

module.exports = { marketFromDraft, fightFromDraft, fighterFromDraft, LAST_N };
if (require.main === module) main().then(() => process.exit(0)).catch(e => { console.error('[rows] ' + e.message); process.exit(1); });
