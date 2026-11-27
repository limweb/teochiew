'use strict';

// CC-CEDICT loader: simp word -> {pinyin, meaning}
const fs = require('fs');
const path = require('path');

const dict = new Map();
const t2s = new Map();

// real file wins; embedded path (compiled exe) is the fallback
const FILE = path.join(require('./dataDir'), 'cedict_ts.u8');
const file = fs.existsSync(FILE) ? FILE : process.env.TEO_DATA_CEDICT;

const LINE = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/$/;

for (const line of fs.readFileSync(file, 'utf8')
        .split('\n')) {
    const m = line.replace(/\r$/, '').match(LINE);
    if (!m) {
        continue;
    }
    const [, trad, simp, pinyin, defs] = m;
    const meaning = defs.split('/')[0];
    if (!dict.has(simp)) {
        dict.set(simp, {pinyin, meaning});
    }
    if (trad.length === simp.length) {
        for (let i = 0; i < trad.length; i++) {
            if (trad[i] !== simp[i] && !t2s.has(trad[i])) {
                t2s.set(trad[i], simp[i]);
            }
        }
    }
}

module.exports = {
    lookup: word => dict.get(word) || null,
    trad2simp: char => t2s.get(char) || char
};
