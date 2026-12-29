"""Records the narrator: one small file for each line, in English and in Hindi, with the open Kokoro voice model.
Needs Python with `kokoro` and `soundfile` (pip install "kokoro>=0.9" soundfile "misaki[en]"), espeak-ng, and a Mac's afconvert.
  node tools/voice-lines.mjs > lines.json && python tools/record-voice.py lines.json [en|hi] [part/parts] [--again key,key]
Lines that already have a file are left alone, so it can be stopped and started. Files of lines that are gone are listed, not removed."""
import json, os, re, subprocess, sys, tempfile, time
os.environ.setdefault('PYTORCH_ENABLE_MPS_FALLBACK', '1')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'voice')
VOICE, SPEED, RATE = 'hm_omega', {'en': 0.95, 'hi': 0.95}, 24000
# how names are said, where the model's own guess was heard wrongly; `slow` holds a speed for single lines, mostly short titles, that were unclear at the usual one
SAY = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voice-names.json'), encoding='utf8'))
UNIT = {'m': 'metre', 'km': 'kilometre', 'cm': 'centimetre', 'kg': 'kilogram', 'ft': 'foot', 'in': 'inch'}
SOUND = {}
def sounds(pipe):
    # Hindi sounds the English voice cannot make are swapped for the nearest ones
    for k, v in SAY['en'].items(): SOUND[k] = ''.join(r.phonemes for r in pipe(v)).strip(' .').replace('ɾ', 'ɹ').replace('r', 'ɹ').replace('ʰ', '')
def english(t):
    t = t.replace('ʼ', "'").replace('(', ', ').replace(')', ',').replace(' ,', ',').replace(',,', ',').replace(',.', '.').replace('"', '').replace('BCE', 'B C E').replace(',:', ',').strip(' ,')
    def unit(m):
        n, u = m.group(1), UNIT[m.group(2)]; return f'{n} ' + (u if n in ('1',) else {'foot': 'feet', 'inch': 'inches'}.get(u, u + 's'))
    t = re.sub(r'(\d[\d,.]*) (km|cm|kg|ft|m)\b', unit, t); t = re.sub(r'(\d+ feet) (\d+) in\b', r'\1 \2 inches', t)
    t = re.sub(r'\b(Singh|Jung|Krishna) (III|II|I)\b', lambda m: m.group(1) + ' the ' + {'I': 'First', 'II': 'Second', 'III': 'Third'}[m.group(2)], t)
    # all names in one pass, longest first, so that a name inside a longer one is not marked twice
    t = re.sub(r'(?<![\w-])(' + '|'.join(map(re.escape, sorted(SAY['en'], key=len, reverse=True))) + r")(?=$|[^\w-])", lambda m: f"[{m[1]}](/{SOUND.get(m[1], m[1])}/)", t)
    return t
ORD = {'5वीं': 'पाँचवीं', '8वीं': 'आठवीं', '9वीं': 'नौवीं', '10वीं': 'दसवीं', '11वीं': 'ग्यारहवीं', '12वीं': 'बारहवीं', '13वीं': 'तेरहवीं', '14वीं': 'चौदहवीं', '15वीं': 'पंद्रहवीं', '16वीं': 'सोलहवीं', '17वीं': 'सत्रहवीं', '18वीं': 'अठारहवीं', '23वें': 'तेईसवें', '24वें': 'चौबीसवें'}
def hindi(t):
    t = re.sub(r'(?<=\d),(?=\d\d\d)', '', t); t = re.sub('|'.join(map(re.escape, sorted(ORD, key=len, reverse=True))), lambda m: ORD[m.group(0)], t)
    t = re.sub(r'(\d+)\.(\d)', r'\1 दशमलव \2', t).replace('ॐ', 'ओम').replace('“', '').replace('”', '').replace('(', ', ').replace(')', ',').replace('।', '. ')
    for k in sorted(SAY['hi'], key=len, reverse=True): t = t.replace(k, SAY['hi'][k])
    return t
def main():
    import numpy as np, soundfile as sf, torch
    from kokoro import KModel, KPipeline
    a = sys.argv[1:]; lines = json.load(open(a[0], encoding='utf8')); langs = [x for x in a[1:] if x in ('en', 'hi')] or ['en', 'hi']; part = next((x for x in a if re.fullmatch(r'\d+/\d+', x)), '0/1'); p, n = map(int, part.split('/')); again = set(a[a.index('--again') + 1].split(',')) if '--again' in a else set()
    dev = os.environ.get('VOICE_ON') or ('mps' if torch.backends.mps.is_available() else 'cpu'); torch.set_num_threads(2); m = KModel(repo_id='hexgrad/Kokoro-82M').to(dev).eval(); t0 = time.time(); done = secs = 0
    if 'en' in langs: sounds(KPipeline(lang_code='h', model=False, repo_id='hexgrad/Kokoro-82M'))
    for lang in langs:
        os.makedirs(os.path.join(OUT, lang), exist_ok=True); pipe = KPipeline(lang_code='b' if lang == 'en' else 'h', model=m, repo_id='hexgrad/Kokoro-82M'); keys = {l['k'] for l in lines}
        if p == 0: print('no longer used:', [f for f in os.listdir(os.path.join(OUT, lang)) if f[:-4] not in keys])
        for i, l in enumerate(lines):
            f = os.path.join(OUT, lang, l['k'] + '.m4a')
            if i % n != p or (l['k'] not in again if again else os.path.exists(f)): continue
            x = np.concatenate([r.audio.cpu().numpy() for r in pipe((english if lang == 'en' else hindi)(l[lang]), voice=VOICE, speed=SAY.get('slow', {}).get(lang, {}).get(l['k'], SPEED[lang]))])
            on = np.flatnonzero(np.abs(x) > 0.008); x = x[max(0, on[0] - 600):on[-1] + 2400]; loud = np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)); x = x * min(0.14 / loud, 0.92 / np.abs(x).max()); x[-1200:] *= np.linspace(1, 0, 1200)
            with tempfile.TemporaryDirectory() as d:
                w = os.path.join(d, 'a.wav'); sf.write(w, x, RATE, subtype='PCM_16'); subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '24000', '-q', '127', w, os.path.join(d, 'a.m4a')], check=True); os.replace(os.path.join(d, 'a.m4a'), f + '.new'); os.replace(f + '.new', f)
            done += 1; secs += len(x) / RATE
            if done % 25 == 0: print(lang, done, f'{secs / 60:.1f} min of voice in {(time.time() - t0) / 60:.1f} min', flush=True)
    print('done', done, round(secs / 60, 1))
if __name__ == '__main__': main()
