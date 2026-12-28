import sys,time,json,torch,soundfile as sf,numpy as np
torch.set_num_threads(4)
from qwen_tts import Qwen3TTSModel
t=time.time()
m=Qwen3TTSModel.from_pretrained('../models/tts_vd',device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
print('carregado',round(time.time()-t,1),flush=True)
jobs=json.load(open(sys.argv[1]))
for j in jobs:
    torch.manual_seed(j.get('seed',1)); t=time.time()
    w,sr=m.generate_voice_design(text=j['text'],language='Portuguese',instruct=j['instruct'],max_new_tokens=j.get('max',420))
    a=np.asarray(w[0]); sf.write(f"out/voz/{j['name']}.wav",a,sr)
    print(j['name'],'dur',round(len(a)/sr,2),'s em',round(time.time()-t,1),'s',flush=True)
