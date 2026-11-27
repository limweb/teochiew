# -*- coding: utf-8 -*-
# Import word->reading pairs from rime-teochew DP dicts into data/word_reading.json.
# Reads  teochew_dp_en.dict.yaml  entries:  詞 (zêg⁸ziah⁴)\tgloss\tweight
#        teochew_dp_zh.dict.yaml  entries:  普通話☞潮語 (si¹ui⁵)\tpinyin\tweight
# DP uses superscript tone digits and ⁿ for nasal finals -> convert to backend
# spelling (plain digit, trailing n):  zêg⁸->zêg8  maiⁿ³->main3
import json, re, sys, io
from pathlib import Path

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

SRC = Path(__file__).resolve().parents[2] / 'rime-teochew-master'
OUT = Path(__file__).resolve().parents[1] / 'data' / 'word_reading.json'

SUP = str.maketrans('¹²³⁴⁵⁶⁷⁸', '12345678')
SYL = re.compile(r"[a-zê]+n?[1-8]")
EN = re.compile(r'^(\S+)\s+\(([^)]+)\)')
ZH = re.compile(r'☞(\S+)\s+\(([^)]+)\)')

# backend syllable inventory (teochew audio) used to validate rewrites
AUDIO = json.loads((Path(__file__).resolve().parents[1] / 'data'
                    / 'teochew_audio_map.json').read_text(encoding='utf-8'))

INITIALS = ['bh', 'gh', 'ng', 'b', 'p', 'm', 'd', 't',
            'n', 'l', 'g', 'k', 'h', 'z', 'c', 'r', 's']

def candidates(body):
    # DP spelling -> backend spelling variants worth trying
    c = []
    if body.endswith('on'):
        c.append(body[:-2] + 'oin')
    if body.endswith('un'):
        c.append(body[:-2] + 'uin')
    if body.endswith('in'):
        c.append(body[:-2] + 'ien')
    if body.endswith('en'):
        c.append(body[:-2] + 'ên')
    if body.endswith('em'):
        c.append(body[:-2] + 'iem')
    if body.endswith('eb'):
        c.append(body[:-2] + 'ieb')
    if body.endswith('eg'):
        c.append(body[:-2] + 'êg')
    if body.endswith('eh'):
        c.append(body[:-2] + 'êh')
    if body.endswith('eng'):
        c.append(body[:-3] + 'êng')
    if body.endswith('iu'):
        c.append(body[:-2] + 'iou')
    if body.endswith('ou'):
        c.append(body[:-2] + 'u')
    if body == 'e':
        c.append('ê')
    if body == 'm':
        c.append('em')
    for ini in INITIALS:
        if ini and body == ini + 'ng':      # syllabic nasal: dng -> deng
            c.append(ini + 'eng')
    return c

def normalize(syl):
    body, tone = syl[:-1], syl[-1]
    # deterministic convention diffs: iau->iao, -d coda -> -g
    body = body.replace('iau', 'iao')
    if body.endswith('d'):
        body = body[:-1] + 'g'
    s = body + tone
    if s in AUDIO:
        return s
    for nb in candidates(body):
        if nb + tone in AUDIO:
            return nb + tone
    return s

def syllables(reading):
    s = reading.translate(SUP).replace('ⁿ', 'n').lower()
    toks = SYL.findall(s)
    # reject if anything left over — malformed entry
    if ''.join(toks) != s.replace(' ', ''):
        return None
    return [normalize(c) for c in toks]

def collect(path, pat, out):
    n = 0
    for line in path.read_text(encoding='utf-8').split('\n'):
        m = pat.search(line)
        if not m:
            continue
        word, reading = m.group(1), m.group(2)
        if len(word) < 2:
            continue
        cys = syllables(reading)
        if not cys or len(cys) != len(word):
            continue
        if word not in out:
            out[word] = cys
            n += 1
    print(f'{path.name}: +{n} entries')

out = {}
collect(SRC / 'teochew_dp_en.dict.yaml', EN, out)
collect(SRC / 'teochew_dp_zh.dict.yaml', ZH, out)

OUT.write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')
print('total:', len(out), '->', OUT)
