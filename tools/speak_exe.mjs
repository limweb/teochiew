// Entry for `bun build --compile` only — embeds fs-loaded data into the exe.
// Plain node stays on tools/speak_cli.js (it can't parse `with {type:'file'}`).
import cedictFile from '../data/cedict_ts.u8' with { type: 'file' };
import thaiFile from '../data/thai_meanings.json' with { type: 'file' };

process.env.TEO_DATA_CEDICT = cedictFile;
process.env.TEO_DATA_THAI = thaiFile;

await import('./speak_cli.js');
