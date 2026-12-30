// Writes home-extras.json, the two parts of the home page that look back:
//   upsets  who won on the last card, and which of them the odds had losing;
//   days    big fights on each of the next 45 dates, for "On this day".
//
// Run by prerender.yml. It is a file, not a live read, because working out
// what the odds said on the morning of a card reads that card's whole price
// history. Same public key as the site. The page hides both parts when the
// file is missing or has nothing for the date.
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../alive.js');
const { isUfcEventName } = require('./promotion');

const OUT = path.join(__dirname, '..', 'home-extras.json');
const DAYS = 45, PER_DAY = 4, MIN_BOOKS = 3;

// The chance the odds gave fighter A on the morning of the card: the middle
// of each sportsbook's last price before 06:00 UTC on the date. Later prices
// can be from during the fights. Only prices from the final day count, and
// under three sportsbooks there is no number.
function chanceBefore(rows, eventDate) {
  const cut = Date.parse(eventDate + 'T06:00:00Z'), last = {};
  (rows || []).forEach(r => {
    const t = Date.parse(r.at), p = Number(r.fair_a);
    if (!(t < cut) || t < cut - 864e5 || !(p > 0 && p < 1)) return;
    if (!last[r.book_id] || last[r.book_id].t < t) last[r.book_id] = { t, p };
  });
  const v = Object.values(last).map(x => x.p).sort((x, y) => x - y), h = v.length >> 1;
  if (v.length < MIN_BOOKS) return null;
  return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2;
}

const howLine = f => {
  const k = A.how(f.method), s = A.secs({ round: f.end_round, time: f.end_time });
  if (k === 'J') return 'Judges';
  const w = k === 'K' ? 'Knockout' : k === 'S' ? 'Tap-out' : 'Stopped early';
  return s && s <= 60 ? w + ', ' + A.clock(s) : w + (f.end_round ? ', round ' + f.end_round : '');
};

function upsets(event, fights, booksByFight) {
  const winners = [];
  fights.forEach(f => {
    if (f.is_active === false || f.winner_id == null || !f.method) return;
    const p = chanceBefore(booksByFight[f.id], event.event_date);
    if (p == null) return;
    const isA = f.winner_id === f.fighter_a_id, mine = isA ? p : 1 - p;
    winners.push({ id: f.id, n: isA ? f.fighter_a_name : f.fighter_b_name, l: isA ? f.fighter_b_name : f.fighter_a_name,
      p: Math.round(mine * 100), u: mine < 0.495 ? 1 : 0, how: howLine(f) });
  });
  const main = x => { const f = fights.find(y => y.id === x.id); return f.is_main_event ? 0 : 1; };
  winners.sort((x, y) => main(x) - main(y) || y.id - x.id);
  return winners.length ? { event: String(event.name).split(':')[0], date: event.event_date, winners } : null;
}

// Title fights carry a flag in our data that also marks the finals of a
// feeder tournament. Those are three rounds; a UFC title fight has been five
// since 2001.
const isTitle = (f, date) => !!f.is_title_fight && (date < '2001' || Number(f.scheduled_rounds) >= 5);

function historyDays(rows, today) {
  const out = {};
  for (let i = 0; i < DAYS; i += 1) {
    const d = new Date(Date.parse(today + 'T12:00:00Z') + i * 864e5).toISOString().slice(5, 10);
    const list = rows.filter(f => f.event_date.slice(5) === d && f.event_date < today && f.winner_id != null && f.is_active !== false &&
      isUfcEventName(f.event_name) && (f.is_main_event || isTitle(f, f.event_date)) && A.how(f.method) !== 'N')
      .sort((x, y) => isTitle(y, y.event_date) - isTitle(x, x.event_date) || (y.is_main_event ? 1 : 0) - (x.is_main_event ? 1 : 0) || y.event_date.localeCompare(x.event_date))
      .slice(0, PER_DAY)
      .sort((x, y) => y.event_date.localeCompare(x.event_date));
    if (!list.length) continue;
    out[d] = list.map(f => {
      const isA = f.winner_id === f.fighter_a_id, k = A.how(f.method), s = A.secs({ round: f.end_round, time: f.end_time });
      return { id: f.id, y: f.event_date.slice(0, 4), t: isTitle(f, f.event_date) ? 1 : 0,
        w: isA ? f.fighter_a_name : f.fighter_b_name, l: isA ? f.fighter_b_name : f.fighter_a_name,
        how: k === 'J' ? 'on the judges’ cards' : A.howWords(f.method) + (s && s <= 60 ? ' in ' + A.clock(s) : ' in round ' + f.end_round) };
    });
  }
  return out;
}

module.exports = { chanceBefore, upsets, historyDays, howLine };

async function main() {
  const { createClient } = require('@supabase/supabase-js');
  const sb = createClient('https://uftancejftcryfvbggll.supabase.co', 'sb_publishable_boJGOA1CFN-SF14HHFGUAw_YEEm0DU8');
  const all = async q => {
    const out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await q().range(from, from + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) return out;
    }
  };
  const today = new Date().toISOString().slice(0, 10);
  const COLS = 'id, event_id, fighter_a_id, fighter_b_id, fighter_a_name, fighter_b_name, winner_id, method, end_round, end_time, scheduled_rounds, is_title_fight, is_main_event, is_active';

  const events = await all(() => sb.from('events').select('id, name, event_date').lte('event_date', today).order('id'));
  const byId = {};
  events.forEach(e => { byId[e.id] = e; });
  const big = (await all(() => sb.from('fights').select(COLS).or('is_main_event.is.true,is_title_fight.is.true').not('winner_id', 'is', null).order('id')))
    .filter(f => byId[f.event_id]).map(f => Object.assign(f, { event_date: byId[f.event_id].event_date, event_name: byId[f.event_id].name }));
  if (big.length < 500) throw new Error('only ' + big.length + ' past main events came back, expected hundreds');

  // The newest card with results on it.
  let up = null;
  for (const ev of events.slice().sort((x, y) => y.event_date.localeCompare(x.event_date)).slice(0, 3)) {
    const { data: fights, error } = await sb.from('fights').select(COLS).eq('event_id', ev.id);
    if (error) throw error;
    const done = fights.filter(f => f.winner_id != null && f.method);
    if (done.length < 4) continue;
    const books = {};
    for (const f of done) books[f.id] = await all(() => sb.from('v_fight_chart_books').select('book_id, at, fair_a').eq('fight_id', f.id).order('at').order('book_id'));
    up = upsets(ev, done, books);
    break;
  }
  const next = JSON.stringify({ upsets: up, days: historyDays(big, today) }, null, 1) + '\n';
  const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === next;
  if (!same) fs.writeFileSync(OUT, next);
  console.log('home-extras.json ' + (same ? 'unchanged' : 'written') + ': ' + (up ? up.winners.length + ' winners from ' + up.event : 'no last card') + ', ' + Object.keys(JSON.parse(next).days).length + ' dates');
}
if (require.main === module) main().catch(e => { console.error('home-extras failed, the old file stays: ' + e.message); process.exit(1); });
