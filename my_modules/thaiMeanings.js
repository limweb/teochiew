'use strict';

// Thai meanings for chars/sentences, data/thai_meanings.json {"食": "กิน", "您好": "สวัสดี"}.
// Keys normalized (punctuation/spaces stripped). save() persists live translations.
const fs = require('fs');
const path = require('path');

const FILE = path.join(require('./dataDir'), 'thai_meanings.json');
const file = fs.existsSync(FILE) ? FILE : process.env.TEO_DATA_THAI;
const STRIP = /[，。？！、；：,.?!;:\s]/g;

const dict = {};
if (file) {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const k of Object.keys(raw)) {
        dict[k.replace(STRIP, '')] = raw[k];
    }
}

function lookup(word) {
    return dict[word] || null;
}

function save(word, meaning) {
    if (!word || dict[word] === meaning) return;
    dict[word] = meaning;
    // merge on-disk entries first — another server process may have added keys
    try {
        const onDisk = JSON.parse(fs.readFileSync(FILE, 'utf8'));
        for (const k of Object.keys(onDisk)) {
            if (!(k in dict)) dict[k] = onDisk[k];
        }
    } catch (e) { /* file missing/corrupt — just write ours */ }
    try {
        fs.writeFileSync(FILE, JSON.stringify(dict), 'utf8');
    } catch (e) { /* embedded/readonly — keep in-memory only */ }
}

module.exports = {lookup, save};
