#!/usr/bin/env node
// =============================================================================
// render-brief-md.js — print a brief file as one readable Markdown document.
// =============================================================================
// PLAIN ENGLISH: takes a brief (a draft file made by build/publish-brief.js)
// and lays it out as a document a person can read from top to bottom: first
// exactly what a visitor who has not paid would see, then the whole thing.
//
// IT WRITES NO NUMBER AND NO SENTENCE ABOUT A FIGHT. Every figure and every
// line about a fighter is copied from the brief file; this script only
// arranges them, so a number cannot be mistyped on the way to the page. The
// brief is checked (brief.js::validate) before anything is printed.
//
// Run:  node build/render-brief-md.js <brief.json> [--notes notes.json] [--out file.md]
//
// --notes is an optional file a person wrote: { "produced": [..lines..],
//   "not_yet": [..lines..] }. Those are about the document, never about a fight.
// =============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const Brief = require('../brief.js');

function arg(name) {
  const i = process.argv.indexOf('--' + name);
  if (i === -1) return null;
  const v = process.argv[i + 1];
  return (v && !v.startsWith('--')) ? v : true;
}

const cell = v => String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
function table(columns, rows) {
  return ['| ' + columns.map(cell).join(' | ') + ' |', '|' + columns.map(() => '---').join('|') + '|']
    .concat(rows.map(r => '| ' + r.map(cell).join(' | ') + ' |')).join('\n');
}

function render(brief, notes) {
  const problems = Brief.validate(brief);
  if (problems.length) throw new Error('the brief fails its own checks: ' + problems.join('; '));
  const src = {};
  brief.sources.forEach(s => { src[s.id] = s.name; });
  const label = k => '**' + Brief.LABELS[k].name + '**';
  const o = brief.overview;

  // Each distinct method gets a short code, printed in full once at the end.
  const methods = [];
  const code = m => { if (!m) return ''; let i = methods.indexOf(m); if (i === -1) { methods.push(m); i = methods.length - 1; } return 'M' + (i + 1); };
  const basis = x => [src[x.source] || x.source, x.sample, x.kind === 'calculated' && x.method ? 'method ' + code(x.method) : null].filter(Boolean).join(' · ');
  const lineRows = list => list.map(x => [label(x.kind), x.text, basis(x)]);
  const devRows = list => list.map(d => [label('reported'), d.text, '[' + d.source_name + '](' + d.source_url + ')' + (d.reported_on ? ', ' + d.reported_on : '') + '. Not confirmed by CFL.']);

  function overviewMd() {
    const out = ['### Event overview', ''];
    out.push(table(['Label', 'Line', 'Source and basis'], lineRows(o.lines).concat(devRows(o.reported || []))), '');
    out.push('### How to read this brief', '');
    out.push(table(['Label', 'What it means'], o.labels.map(l => ['**' + l.name + '**', l.what])), '');
    out.push('**' + o.no_predictions + '**', '');
    out.push('### What changed since this was written', '', o.since_written, '');
    return out.join('\n');
  }

  function sectionMd(s, level) {
    const h = '#'.repeat(level);
    const out = [h + ' ' + s.title, '', '*' + (s.billing || '') + '*', ''];
    if (s.talking_points) {
      const titles = { measured: 'Measured' };
      (s.blocks || []).forEach(b => { titles[b.id] = b.title; });
      out.push('**Talking points** (each restates a figure in this section; none is a forecast)', '');
      if (s.talking_points.length) s.talking_points.forEach(t => out.push('- ' + label(t.kind) + ' ' + t.text + ' *(from: ' + t.refs.map(r => titles[r] || r).join('; ') + ')*'));
      else out.push('- No talking points for this fight: there are too few figures on record to restate.');
      out.push('');
    }
    out.push('**Measured**', '', table(['Label', 'Line', 'Source and basis'], lineRows(s.measured)), '');
    (s.blocks || []).forEach(b => {
      out.push('**' + b.title + '** ' + label(b.kind) + ' *(' + basis(b) + ')*', '');
      if (b.table && b.table.rows.length) out.push(table(b.table.columns, b.table.rows), '');
      (b.lines || []).forEach(l => out.push('- ' + l));
      if ((b.lines || []).length) out.push('');
      if (b.note) out.push('> ' + b.note, '');
    });
    out.push('**CFL\'s reading** (interpretation, not a forecast)', '');
    if (s.reading.length) s.reading.forEach(r => out.push('- ' + label('reading') + ' ' + r.text + ' *(' + r.basis + ')*'));
    else out.push('- No reading for this fight: the measured lines above do not differ enough to say anything.');
    out.push('', '**Reported developments**', '');
    if (s.developments.length) s.developments.forEach(d => out.push('- ' + label('reported') + ' ' + d.text + ' *([' + d.source_name + '](' + d.source_url + ')' + (d.reported_on ? ', ' + d.reported_on : '') + '. Not confirmed by CFL.)*'));
    else out.push('- Nothing reported for this fight that CFL could source.');
    out.push('', '**Storyline**', '');
    out.push(s.storyline ? '- ' + s.storyline.text + ' *(Written by ' + s.storyline.author + ', ' + Brief.stampUtc(s.storyline.written_at) + '. Opinion.)*'
                         : '- No storyline has been written for this fight.', '');
    return out.join('\n');
  }

  const sourcesMd = () => brief.sources.map(s => '- **' + s.name + '.** ' + s.what).join('\n');
  const limitsMd = () => brief.limitations.map(l => '- ' + l).join('\n');
  const built = Brief.stampUtc(brief.built_at || o.built_at);
  const historical = o.edition && o.edition.kind === 'historical_demonstration';
  const doc = [];

  doc.push('# ' + brief.title, '');
  doc.push('**' + (historical ? 'Historical demonstration. ' : '') + 'Sample of the Cannon Fight Lab Intelligence Brief.**', '');
  doc.push(o.since_written, '');
  doc.push('- **Event:** ' + brief.event_name + ', ' + brief.event_date);
  doc.push('- **Publication timestamp:** built ' + built + '. ' + (brief.published_at ? 'Published ' + Brief.stampUtc(brief.published_at) + '.' : 'Not published: this is a draft, and it has not been put on the site.'));
  doc.push('- **Market data as of:** ' + Brief.stampUtc(brief.data_as_of) + ' (the last sportsbook capture in it)');
  doc.push('- **Labels:** every line carries one of four: ' + o.labels.map(l => l.name).join(', ') + '.');
  doc.push('- **This document contains no predictions and is not betting advice.** No winner is named and CFL gives no chance of winning.');
  (notes.produced || []).forEach(l => doc.push('- ' + l));
  doc.push('');

  doc.push('---', '', '# PART 1: FREE PREVIEW', '', 'Exactly what a visitor who has not paid sees: the event overview, one whole fight (the main event), the list of what is behind the paywall, the sources and the limitations.', '');
  doc.push(overviewMd());
  doc.push(sectionMd(brief.sample, 3));
  doc.push('### The rest of this brief is for members', '');
  doc.push('The other ' + (brief.body.sections.length - 1) + ' fights are written the same way, and members also get the card-level unusual findings.', '');
  brief.body.sections.filter(s => s.id !== brief.sample.id).forEach(s => doc.push('- ' + s.title + ' (members)'));
  doc.push('', '### Where the numbers come from', '', sourcesMd(), '', '### What this brief cannot tell you', '', limitsMd(), '');

  doc.push('---', '', '# PART 2: COMPLETE PREMIUM BRIEF', '', 'Everything a member sees: the overview again, the unusual findings across the card, then all ' + brief.body.sections.length + ' fights.', '');
  doc.push(overviewMd());
  if (brief.body.unusual && brief.body.unusual.length) {
    doc.push('## Unusual findings on this card', '', table(['Label', 'Finding', 'Source and basis'], lineRows(brief.body.unusual)), '');
  }
  brief.body.sections.forEach((s, i) => doc.push('---', '', sectionMd(Object.assign({}, s, { title: (i + 1) + '. ' + s.title }), 2)));

  doc.push('---', '', '# Sources', '', sourcesMd(), '');
  doc.push('# Methods', '', 'Each calculated line above names its method by code.', '', methods.map((m, i) => '- **M' + (i + 1) + '.** ' + m).join('\n'), '');
  doc.push('# Limitations', '', limitsMd(), '');
  if ((notes.not_yet || []).length) doc.push('# What this sample does not yet have', '', notes.not_yet.map(l => '- ' + l).join('\n'), '');
  return doc.join('\n').replace(/\n{3,}/g, '\n\n');
}

function main() {
  const file = process.argv[2];
  if (!file || file.startsWith('--')) { console.error('usage: node build/render-brief-md.js <brief.json> [--notes notes.json] [--out file.md]'); process.exit(2); }
  const brief = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const nPath = arg('notes');
  const notes = nPath && nPath !== true ? JSON.parse(fs.readFileSync(path.resolve(nPath), 'utf8')) : {};
  const md = render(brief, notes);
  const out = arg('out');
  if (out && out !== true) { fs.writeFileSync(path.resolve(out), md); console.log('[brief-md] wrote ' + out + ' (' + md.split('\n').length + ' lines)'); }
  else process.stdout.write(md);
}

module.exports = { render };
if (require.main === module) main();
