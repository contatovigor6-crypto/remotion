"""Continua uma gravação já aprovada: mesma voz, falas novas, com direção de cena própria.
uso: python tts_cont.py jobs.json   {vozes:{k:{wav,texto,ini,fim}}, falas:[{name,voz,text,instruct,seeds,max,temp}]}"""
import sys,time,json,os,torch,soundfile as sf,numpy as np
torch.set_num_threads(int(os.environ.get('NT','4')))
from qwen_tts import Qwen3TTSModel
t=time.time(); J=json.load(open(sys.argv[1])); m=Qwen3TTSModel.from_pretrained('../models/tts_vd',device_map='cpu',dtype=torch.float32,attn_implementation='sdpa'); print('carregado',round(time.time()-t,1),flush=True)
M=m.model; M.generate_speaker_prompt=lambda p:[None]; C={}
def ref(k):
    if k not in C:
        v=J['vozes'][k]; a,sr=sf.read(v['wav'],dtype='float32'); a=a.mean(1) if a.ndim>1 else a; a=a[int(v.get('ini',0)*sr):int(v['fim']*sr) if v.get('fim') else None]
        C[k]=(M.speech_tokenizer.encode([a],sr=sr).audio_codes[0],v['texto']); print('referência',k,tuple(C[k][0].shape),flush=True)
    return C[k]
with torch.inference_mode():
    for j in J['falas']:
        cod,txt=ref(j['voz'])
        for s in j.get('seeds',[1]):
            f=f"out/voz/{j['name']}_{s}.wav"
            if os.path.exists(f): continue
            torch.manual_seed(s); t=time.time()
            kw=m._merge_generate_kwargs(max_new_tokens=j.get('max',80),**({'temperature':j['temp']} if j.get('temp') else {}))
            r,_=M.generate(input_ids=m._tokenize_texts([m._build_assistant_text(j['text'])]),instruct_ids=[m._tokenize_texts([m._build_instruct_text(j['instruct'])])[0]],ref_ids=[m._tokenize_texts([m._build_ref_text(txt)])[0]],
                voice_clone_prompt=dict(ref_code=[cod],ref_spk_embedding=[None],x_vector_only_mode=[False],icl_mode=[True]),languages=['Portuguese'],non_streaming_mode=j.get('inteiro',True),**kw)
            w,sr=M.speech_tokenizer.decode([{'audio_codes':torch.cat([cod.to(r[0].device),r[0]],0)}]); a=np.asarray(w[0]); a=a[int(len(cod)/(len(cod)+len(r[0]))*len(a)):]
            sf.write(f,a,sr); print(j['name'],s,'dur',round(len(a)/sr,2),'s em',round(time.time()-t,1),'s',flush=True)
