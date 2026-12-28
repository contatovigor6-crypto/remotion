import sys,os,time
from faster_whisper import WhisperModel
m=WhisperModel('../models/whisper',device='cpu',compute_type='int8',cpu_threads=int(os.environ.get('NT','2')))
for f in sys.argv[1:]:
    t=time.time(); s,i=m.transcribe(f,language='pt',beam_size=5,word_timestamps=True,condition_on_previous_text=False)
    ws=[w for x in s for w in (x.words or [])]
    print(os.path.basename(f),'|',''.join(w.word for w in ws).strip(),'|',' '.join(f"{w.word.strip()}@{w.start:.2f}-{w.end:.2f}" for w in ws) if '-t' in os.environ.get('OPT','') else '',f'({time.time()-t:.0f}s)',flush=True)
