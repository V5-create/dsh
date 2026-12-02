// Dump captured API JSON to file for parsing
const fs = require('fs');
const raw = fs.readFileSync('captured_raw.txt', 'utf8');
const m = raw.match(/"value": "([\s\S]*)"\s*\}\s*\}\s*$/);
let val = m ? m[1] : null;
if (!val) { console.error('parse fail'); process.exit(1); }
val = JSON.parse('"' + val.replace(/\n/g, '\\n') + '"');
const outer = JSON.parse(val);
const body = JSON.parse(outer.body[0]);
const items = body.data.items || [];
const out = items.map(it => {
  const nc = it.note_card || {};
  const im = nc.interact_info || {};
  return {
    id: it.id,
    title: (nc.display_title || '').slice(0, 60),
    time: nc.time,
    likes: im.liked_count,
    type: nc.type
  };
});
fs.writeFileSync('captured_notes.json', JSON.stringify(out, null, 1));
console.log('notes:', out.length, 'has_more:', body.data.has_more);
console.log(JSON.stringify(out.slice(0, 3), null, 1));
