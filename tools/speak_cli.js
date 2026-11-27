// Local CLI for /speak — same output as the web copy button.
// Usage:
//   node tools/speak_cli.js "香格里拉是英國小說家"
//   node tools/speak_cli.js input.txt            (file -> stdout)
//   node tools/speak_cli.js input.txt out.txt    (file -> document file)
//   node tools/speak_cli.js < input.txt          (stdin -> stdout)
'use strict';

const fs = require('fs');
const path = require('path');
const {speak} = require(path.join(__dirname, '..', 'controllers', 'speakController'));

const arg = process.argv[2];
const inIsFile = arg !== undefined && fs.existsSync(arg);
const outFile = process.argv[3]
    || (inIsFile ? arg.replace(/\.[^.]+$/, '') + '_teochew.txt' : null);
const text = arg === undefined ? fs.readFileSync(0, 'utf8')
    : inIsFile ? fs.readFileSync(arg, 'utf8')
    : arg;

const res = {
    json: ({segments}) => {
        const rows = segments.map(seg => {
            const us = seg.units || seg;
            // pronounced cells only — latin/punct units keep their hanzi slot
            // but would otherwise leave wide gaps in the reading rows
            const pr = us.filter(u => u.chaoyin || u.pinyin);
            if (!pr.length) return null;
            const lines = [
                us.map(u => u.char).join(''),
                pr.map(u => u.thai || '').join(' '),
                pr.map(u => u.chaoyin || '').join(' '),
                pr.map(u => u.pinyin || '').join(' '),
            ];
            if (seg.meaning_thai) lines.push(seg.meaning_thai);
            return lines.join('\n');
        }).filter(Boolean).join('\n\n') + '\n';
        if (outFile) {
            fs.writeFileSync(outFile, rows, 'utf8');
            console.log(`written: ${outFile} (${rows.length} chars)`);
        } else {
            process.stdout.write(rows);
        }
    },
};

Promise.resolve(speak({params: {text}, lineMode: true}, res)).catch(e => {
    console.error(e);
    process.exit(1);
});
