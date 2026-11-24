// Executes the pure logic from public/room301.html under Node by extracting
// the script block — proves the same code that ships in the page passes.
const fs = require('fs');
const html = fs.readFileSync('public/room301.html', 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('script block not found'); process.exit(1); }
const src = m[1]
  .split("// ---------- UI presentation (all DOM access lives here) ----------")[0];

const sandbox = {};
new Function('exports', '"use strict";' + src + '\nexports.fns = { timeToMinutes, validateSlotInput, checkAvailability, runAcceptanceTests, EXISTING_BOOKINGS };')(sandbox);
const { runAcceptanceTests, EXISTING_BOOKINGS, checkAvailability, timeToMinutes, validateSlotInput } = sandbox.fns;

console.log('--- T1..T8 executed by Node ---');
let failed = 0;
for (const r of runAcceptanceTests()) {
  if (!r.pass) failed++;
  console.log(`${r.id}: ${r.pass ? 'PASS' : 'FAIL'} — ${r.name}${r.pass ? '' : ' [' + r.detail + ']'}`);
}
console.log(failed === 0 ? 'ALL 8 TESTS PASSED' : failed + ' TEST(S) FAILED');

console.log('\n--- sanity: booking array unchanged ---');
const before = JSON.stringify(EXISTING_BOOKINGS);
checkAvailability({ startMin: timeToMinutes('14:30'), endMin: timeToMinutes('15:30'), nowMin: timeToMinutes('13:00'), date: '2026-11-24', blocked: false, bookings: EXISTING_BOOKINGS });
console.log(JSON.stringify(EXISTING_BOOKINGS) === before ? 'UNCHANGED' : 'MUTATED');

console.log('\n--- sanity: AC6 invalid input feedback ---');
for (const bad of [{ date: '', now: '13:00', start: '', end: '' }, { date: '2026-11-24', now: '13:00', start: '15:30', end: '15:30' }, { date: '2026-11-24', now: '13:00', start: 'abc', end: '15:30' }]) {
  console.log(JSON.stringify(validateSlotInput(bad).errors));
}
process.exit(failed === 0 ? 0 : 1);
