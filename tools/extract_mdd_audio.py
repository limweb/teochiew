"""Extract syllable audio (*.spx) from the MDict .mdd and convert to .m4a.

Usage: python extract_mdd_audio.py <path-to-.mdd>
Outputs: ../public/audio/<syllable>.m4a  and  ../data/teochew_audio_map.json
Requires: readmdict (stub `lzo` module is enough), ffmpeg on PATH.
"""
import json
import os
import subprocess
import sys
import tempfile
import types

# readmdict imports lzo at module load; this mdd uses zlib blocks only, so a stub suffices
lzo = types.ModuleType('lzo')
lzo.decompress = lambda *a, **k: (_ for _ in ()).throw(RuntimeError('lzo required'))
lzo.LZOError = Exception
sys.modules.setdefault('lzo', lzo)

from readmdict import MDD  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR = os.path.join(HERE, '..', 'public', 'audio')
MAP_PATH = os.path.join(HERE, '..', 'data', 'teochew_audio_map.json')


def main():
    mdd_path = sys.argv[1]
    os.makedirs(AUDIO_DIR, exist_ok=True)

    audio_map = {}
    with tempfile.TemporaryDirectory() as tmp:
        for key, data in MDD(mdd_path).items():
            name = key.decode('utf-8', errors='replace')
            if not name.startswith('\\voice\\') or not name.endswith('.spx'):
                continue
            syllable = name[len('\\voice\\'):-len('.spx')]

            spx = os.path.join(tmp, syllable + '.spx')
            with open(spx, 'wb') as f:
                f.write(data)

            m4a = os.path.join(AUDIO_DIR, syllable + '.m4a')
            subprocess.run(
                ['ffmpeg', '-y', '-loglevel', 'error', '-i', spx,
                 '-ac', '1', '-ar', '16000', '-c:a', 'aac', '-b:a', '48k', m4a],
                check=True)
            audio_map[syllable] = syllable + '.m4a'

    with open(MAP_PATH, 'w', encoding='utf-8') as f:
        json.dump(audio_map, f, ensure_ascii=False, indent=0, sort_keys=True)
    print(f'{len(audio_map)} audio files -> {AUDIO_DIR}')


if __name__ == '__main__':
    main()
