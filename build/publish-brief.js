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

// Pure: rows in, brief out. Exported so tests can drive it without a database.
function build(rows, nowIso, storylines) {
  const fighters = {};
  (rows.fighters || []).forEach(f => {
    fighters[f.id] = Object.assign({}, f, { age: f.age != null ? f.age : ageOn(f.dob, nowIso) });
  });
  const market = {};
  (rows.market || []).forEach(m => { market[m.fight_id] = m; });
  const readings = {};
  (rows.fights || []).forEach(f => {
    const a = fighters[f.fighter_a_id], b = fighters[f.fighter_b_id];
    if (!a || !b) return;
    const m = market[f.id];
    const ctx = { weightClass: f.weight_class, cardioMap: rows.cardioMap || {}, baseRates: rows.baseRates || {},
                  bookCount: m && m.book_count != null ? +m.book_count : null };
    readings[f.id] = Insights.buildMatchupNotes(a, b, ctx)
      .map(n => ({ text: n.text, basis: 'CFL\'s reading of the UFCStats figures above. A measured difference, not a forecast.' }))
      .concat(Insights.buildMatchupCaveats(a, b, ctx)
        .map(t => ({ text: t, basis: 'A limit on how much this fight\'s data can tell you.' })));
  });
  return Brief.compose({ event: rows.event, fights: rows.fights, fighters, market, readings,
                         storylines: storylines || {}, now: nowIso });
}

async function main() {
  const nowIso = new Date().toISOString();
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
  const { data: fighters } = await sb.from('fighters').select('*').in('id', ids);
  const { data: market, error: mErr } = await sb.from('v_fight_market_movement').select('*').eq('event_id', event.id);
  if (mErr) console.warn('[brief] market view unavailable; the brief will say no price was captured:', mErr.message);

  let storylines = {};
  const sPath = arg('storylines');
  if (sPath && sPath !== true) storylines = JSON.parse(fs.readFileSync(path.resolve(sPath), 'utf8'));

  const brief = build({ event, fights: live, fighters: fighters || [], market: market || [] }, nowIso, storylines);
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
  const row = { event_id: event.id, title: brief.title, sample: brief.sample, body: brief.body,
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

module.exports = { build, ageOn };
if (require.main === module) main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
