'use strict';

// peng'im -> Thai transliteration, per thaiteochew/teochiew.md
// with per-syllable overrides from thaiteochew/AGENTS.md

const OVERRIDES = {
    bhug4: 'ปุก', bhoh8: 'หมอ', ioh4: 'เหย่า', siang7: 'เซี่ยง',
    rim6: 'ยิม', ho2: 'โฮ่', nang5: 'หนัง', gai5: 'ตี',
    'sên1': 'แซ', uah8: 'อั๊วะ', 'guê2': 'อวย', doin2: 'ต้อย',
    dou1: 'โตว', zi2: 'จี้', si6: 'ซี', 'iên2': 'เอี่ย',
    'hê2': 'หน่า', guang1: 'กวง', bu5: 'บ่อ', han6: 'หัง',
    ta5: 'ทา', mng5: 'ม้อ', bho6: 'หมก', 'gêg4': 'โห่ว',
    bag8: 'ปั่ก', kue3: 'ท่อย', rv6: 'หยี่', diang2: 'เตี้ยง',
    dioh8: 'เตี๊ยะ', lau6: 'เหลา', sion6: 'เสีย', hau7: 'ห่าว',
    lai5: 'ไล้', gi5: 'กี้', sig8: 'ซิ๊ก', sui5: 'ซุ๊ย',
    'gê1': 'แก', 'zêg8': 'เจ๊ก', di7: 'ตี', hue1: 'ฮวย',
    dek8: 'ตี', u6: 'อู', dio5: 'เตี่ย', ziu1: 'จิว',
    im1: 'อิม', do6: 'ได้', zue3: 'จ่วย', ziu6: 'จิว', tai3: 'ไท',
    ig4: 'เอ็ก'
};

const INITIALS = ['bh', 'gh', 'ng', 'b', 'p', 'm', 'd', 't',
                    'n', 'l', 'g', 'k', 'h', 'z', 'c', 'r', 's'];

// sonorants use ห-clusters so tone marks read right in Thai
const THAI_INITIAL = {
    '': 'อ', b: 'ป', p: 'ผ', bh: 'บ', m: 'หม', d: 'ต', t: 'ท',
    n: 'หน', l: 'หล', g: 'ก', k: 'ข', gh: 'ง', ng: 'หง',
    h: 'ฮ', z: 'จ', c: 'ช', r: 'หย', s: 'ซ'
};

// Thai tone mark: 1 สามัญ 2 โท 3 เอก 4 เอก(คำตาย ไม่ใส่) 5 ตรี
// 6 จัตวา 7 เอก 8 ตรี(คำตาย)
const TONE_MARK = {
    1: '', 2: '้', 3: '่', 4: '',
    5: '๊', 6: '๋', 7: '่', 8: '๊'
};

// X = initial consonant, T = tone mark (goes after the vowel sign
// attached to the consonant, e.g. XัTว -> อั้ว); trailing n = nasalized
const FINALS = {
    a: 'XาT', e: 'XืTอ', 'ê': 'แXT', i: 'XีT', o: 'XอT', u: 'XูT',
    ai: 'ไXT', ao: 'เXาT', ia: 'เXีTย', io: 'เXีTย', iu: 'XิTว',
    oi: 'โXTย', ou: 'โXTว', ua: 'XัTว', 'uê': 'XTวย', ui: 'XุTย',
    iao: 'เXีTยว', iou: 'เXีTยว', uai: 'ไXTว',
    // nasalized
    an: 'XาT', 'ên': 'แXT', in: 'XีT', ain: 'ไXT', aon: 'เXาT',
    ian: 'เXีTย', ion: 'เXีTย', iun: 'XิTว', oin: 'โXTย', oun: 'โXTว',
    uan: 'XัTว', 'uên': 'XTวย', uin: 'XุTย',
    // codas
    am: 'XัTม', ab: 'XัTบ', ang: 'XัTง', ag: 'XัTก',
    eng: 'XึTง', eg: 'XึTก', 'êng': 'เX็Tง', 'êg': 'เX็Tก',
    im: 'XิTม', ib: 'XิTบ', ing: 'XิTง', ig: 'XิTก',
    ong: 'XอTง', og: 'XอTก', ung: 'XุTง', ug: 'XุTก',
    iam: 'เXีTยม', iab: 'เXีTยบ', iang: 'เXีTยง', iag: 'เXีTยก',
    iong: 'XยTง', iog: 'XยTก', uam: 'XTวม', uab: 'XTวบ',
    uang: 'XTวง', uag: 'XTวก', 'iêng': 'เXีTยง', 'iêg': 'เXีTยก',
    'uêng': 'XTวง', 'uêg': 'XTวก',
    // glottal stop
    ah: 'XTะ', 'êh': 'แXTะ', ih: 'XิT', oh: 'เXTาะ', uh: 'XุT',
    auh: 'เXาT', aoh: 'เXาT', oih: 'โXTย', iah: 'เXีTยะ',
    ioh: 'เXีTยะ', uah: 'XัTวะ', 'uêh': 'เXTวะ',
    // syllabic
    m: 'XึTม', ng: 'XึTง'
};

function toThai(chaoyin) {
    if (!chaoyin) {
        return null;
    }
    if (OVERRIDES[chaoyin]) {
        return OVERRIDES[chaoyin];
    }

    const m = chaoyin.match(/^(.*?)([1-8])$/);
    if (!m) {
        return chaoyin;
    }
    const [, body, tone] = m;

    for (const ini of INITIALS.concat('')) {
        if (!body.startsWith(ini)) {
            continue;
        }
        const fin = body.slice(ini.length);
        if (!FINALS[fin]) {
            continue;
        }
        const thaiIni = ini === '' && FINALS[fin].startsWith('Xย')
                ? ''  // iong/iog: glide ย is the consonant itself (ย่ง)
                : THAI_INITIAL[ini];
        return FINALS[fin]
                .replace('X', thaiIni)
                .replace('T', TONE_MARK[tone]);
    }
    return chaoyin;
}

module.exports = {toThai};
