# Build src/data/tanzil/quran-simple.json from Tanzil's official quran-simple text.
#
#   curl -L -o quran-simple.txt "https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=true&tatweel=true&quranType=simple&outType=txt-2&agree=true"
#   python3 scripts/quran/build_tanzil.py quran-simple.txt            # write the JSON
#   python3 scripts/quran/build_tanzil.py quran-simple.txt --verify   # exact-match check of the bundled JSON
#
# The text is copied verbatim (Tanzil's terms do not allow changing it) and the
# Tanzil copyright block is kept in the "notice" field.
import json, sys

OUT = 'src/data/tanzil/quran-simple.json'

def parse(path):
    surahs, notice = [[] for _ in range(114)], []
    for line in open(path, encoding='utf-8-sig'):  # -sig: drop the file's byte-order mark
        line = line.rstrip('\n')
        if line.startswith('#'):
            notice.append(line)
            continue
        if not line.strip():
            continue
        s, a, text = line.split('|', 2)
        s, a = int(s), int(a)
        assert a == len(surahs[s - 1]) + 1, (s, a)
        surahs[s - 1].append(text)
    return surahs, '\n'.join(notice).strip()

surahs, notice = parse(sys.argv[1])
assert len(surahs) == 114 and sum(map(len, surahs)) == 6236
data = {
    'source': 'Tanzil Quran Text (Simple), https://tanzil.net',
    'license': 'CC BY 3.0',
    'notice': notice,
    'surahs': surahs,
}
if '--verify' in sys.argv:
    bundled = json.load(open(OUT, encoding='utf8'))
    bad = [(i + 1, j + 1) for i, s in enumerate(surahs) for j, t in enumerate(s)
           if bundled['surahs'][i][j] != t]
    same_counts = [len(x) for x in bundled['surahs']] == [len(x) for x in surahs]
    print(f"surahs {len(bundled['surahs'])}, ayat {sum(map(len, bundled['surahs']))}, "
          f"counts match: {same_counts}, mismatched ayat: {len(bad)}, notice match: {bundled['notice'] == notice}")
    sys.exit(0 if not bad and same_counts and bundled['notice'] == notice else 1)
with open(OUT, 'w', encoding='utf8') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
print('wrote', OUT)
