"""Download syllable mp3s from teochewspot.com for syllables missing from
the local .mdd extraction, and merge them into teochew_audio_map.json.

Usage: python fetch_missing_audio.py
"""
import json
import os
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'data')
AUDIO_DIR = os.path.join(HERE, '..', 'public', 'audio')
BASE = 'https://www.teochewspot.com/audio/'


def main():
    audio_map = json.load(open(os.path.join(DATA, 'teochew_audio_map.json'), encoding='utf-8'))
    chaoyin_map = json.load(open(os.path.join(DATA, 'chaoyin_audio_map.json'), encoding='utf-8'))
    pinyin_chaoyin = json.load(open(os.path.join(DATA, 'mandarin_teochew.json'), encoding='utf-8'))

    referenced = set()
    for m in pinyin_chaoyin.values():
        for v in m.values():
            for c in v.split('|'):
                referenced.add(c.split('(')[0])

    fetched, failed = 0, []
    for syl in sorted(referenced - set(audio_map)):
        hashed = chaoyin_map.get(syl)
        if not hashed:
            failed.append(syl)
            continue
        dest = os.path.join(AUDIO_DIR, syl + '.mp3')
        try:
            with urllib.request.urlopen(BASE + hashed + '.mp3', timeout=15) as r:
                data = r.read()
            if len(data) < 500:  # error page, not audio
                raise RuntimeError('too small')
            with open(dest, 'wb') as f:
                f.write(data)
            audio_map[syl] = syl + '.mp3'
            fetched += 1
        except Exception as e:
            print(f'{syl}: {e}')
            failed.append(syl)
        time.sleep(0.1)

    with open(os.path.join(DATA, 'teochew_audio_map.json'), 'w', encoding='utf-8') as f:
        json.dump(audio_map, f, ensure_ascii=False, indent=0, sort_keys=True)
    print(f'fetched {fetched}, still missing {len(failed)}: {failed[:30]}')


if __name__ == '__main__':
    main()
