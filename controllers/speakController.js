'use strict';

const pinyinChaoyinDict = require('../data/mandarin_teochew.json');
const teochewAudioDict = require('../data/teochew_audio_map.json');
const {genToneSandhi, genToneSandhiSingle} = require('../my_modules/playChaoyin');
const {toThai} = require('../my_modules/thaiChaoyin');
const cedict = require('../my_modules/cedict');
const thaiMeanings = require('../my_modules/thaiMeanings');
const translate = require('../my_modules/translate');

const PAUSE_CHARS = '。？！；：?!;: 《》〈〉「」『』【】（）()—–-…\'"\n\r\t';
// soft pauses only split when the current segment is already long
const SOFT_PAUSE_CHARS = '，、,.·';
const SEG_MAX_CHARS = 20;

// forced readings where the dict's first choice isn't the spoken one
const CHAR_READING = {'一': {chaoyin: 'ig4', pinyin: 'yi1'}};

// forced readings for whole words (word reading != sum of char preferences)
// imported rime-teochew DP words (traditional keys -> simplified), curated wins
const WORD_READING = {};
for (const [word, cys] of Object.entries(require('../data/word_reading.json'))) {
    WORD_READING[word.split('').map(c => cedict.trad2simp(c)).join('')] = cys;
}
// curated overrides live in data/word_reading_curated.json — edit freely,
// traditional or simplified keys both work; restart to reload
const fs = require('fs');
const path = require('path');
const CUR_FILE = path.join(require('../my_modules/dataDir'), 'word_reading_curated.json');
const curFile = fs.existsSync(CUR_FILE) ? CUR_FILE : process.env.TEO_DATA_CURATED;
if (curFile) {
    for (const [word, cys] of Object.entries(JSON.parse(fs.readFileSync(curFile, 'utf8')))) {
        WORD_READING[word.split('').map(c => cedict.trad2simp(c)).join('')] = cys;
    }
}
const WORD_KEYS = Object.keys(WORD_READING).sort((a, b) => b.length - a.length);

function applyWordReadings(seg) {
    const segText = seg.simp.join('');
    for (const word of WORD_KEYS) {
        const cys = WORD_READING[word];
        let i = segText.indexOf(word);
        while (i !== -1) {
            cys.forEach((cy, j) => {
                seg.chaoyins[i + j] = {chaoyin: cy, pinyin: seg.chaoyins[i + j].pinyin};
            });
            i = segText.indexOf(word, i + 1);
        }
    }
}

// prefer colloquial (白) reading, then unmarked, then first listed
function pickChaoyin(char) {
    if (CHAR_READING[char]) {
        return CHAR_READING[char];
    }
    const mapping = pinyinChaoyinDict[char];
    if (!mapping) {
        return {chaoyin: null, pinyin: null};
    }

    const entries = [];
    for (const pinyin of Object.getOwnPropertyNames(mapping)) {
        for (const marked of mapping[pinyin].split('|')) {
            entries.push({pinyin, marked});
        }
    }

    // shortcut: neutral-tone (5) pinyin wins over first-listed — it's the
    // function-word reading dominant in text (的/了/着/地/得), upgrade: POS-tagged readings
    const pick = entries.find(e => e.marked.includes('(白)'))
            || entries.find(e => e.pinyin.endsWith('5'))
            || entries.find(e => !e.marked.includes('('))
            || entries[0];
    return {chaoyin: pick.marked.split('(')[0], pinyin: pick.pinyin};
}

// tone sandhi over one phrase; fall back per-syllable when the whole
// phrase cannot resolve (missing audio)
function sandhiPhrase(chaoyins) {
    const joined = chaoyins.every(Boolean)
            ? genToneSandhi([...chaoyins], teochewAudioDict)
            : '';
    if (joined) {
        return joined.split(' ');
    }

    return chaoyins.map((c, i) => {
        if (!c) {
            return null;
        }
        const sandhi = i < chaoyins.length - 1
                ? genToneSandhiSingle(c, teochewAudioDict)
                : c;
        return teochewAudioDict[sandhi] ? sandhi
                : (teochewAudioDict[c] ? c : null);
    });
}

exports.speak = async function (req, res) {
    const text = req.params.text;
    const lineMode = req.lineMode === true;   // split only on \n — CLI/documents
    const segments = [];
    let cur = {chars: [], simp: [], chaoyins: []};

    const flush = () => {
        if (cur.chars.length) {
            segments.push(cur);
            cur = {chars: [], simp: [], chaoyins: []};
        }
    };

    for (let char of text) {
        if (lineMode ? (char === '\n' || char === '\r')
                     : PAUSE_CHARS.includes(char)) {
            flush();
            continue;
        }
        if (!lineMode && SOFT_PAUSE_CHARS.includes(char)) {
            if (cur.chars.length >= SEG_MAX_CHARS) flush();
            continue;
        }
        if (!isNaN(char) && char.trim()) {
            char = ['〇','一','二','三','四','五','六','七','八','九'][parseInt(char, 10)];
        }
        cur.chars.push(char);
        cur.simp.push(cedict.trad2simp(char));
        cur.chaoyins.push(pickChaoyin(cur.simp[cur.simp.length - 1]));
    }
    flush();

    const out = segments.map(seg => {
        applyWordReadings(seg);
        const pronounced = sandhiPhrase(seg.chaoyins.map(c => c && c.chaoyin));
        const units = seg.chars.map((char, i) => {
            const chaoyin = pronounced[i];
            const ced = cedict.lookup(char);
            return {
                char,
                chaoyin: chaoyin || seg.chaoyins[i].chaoyin,
                thai: toThai(chaoyin || seg.chaoyins[i].chaoyin),
                pinyin: seg.chaoyins[i].pinyin || (ced && ced.pinyin),
                meaning: thaiMeanings.lookup(char),
                audio: chaoyin && teochewAudioDict[chaoyin]
                        ? '/audio/' + teochewAudioDict[chaoyin]
                        : null
            };
        });
        const simpText = seg.simp.join('');
        return {units, simpText,
                meaning_thai: thaiMeanings.lookup(simpText)};
    });

    // live translation disabled — only cached thai_meanings are shown.
    // restore this block to re-enable Qwen translation:
    // await Promise.all(out.map(async seg => {
    //     const text = seg.simpText;
    //     if (seg.meaning_thai || !/[一-鿿]/.test(text)) {
    //         return;
    //     }
    //     const t = await translate.translate(text);
    //     if (t) {
    //         thaiMeanings.save(text, t);
    //         seg.meaning_thai = t;
    //     }
    // }));

    res.json({segments: out});
};
