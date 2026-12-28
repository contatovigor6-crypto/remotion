"""python klein_gen.py lista.json textos|imagens   (um processo por estágio, para a memória ser devolvida)"""
import sys,time,json,os,warnings,hashlib,subprocess
warnings.filterwarnings('ignore')
import torch
from PIL import Image
from optimum.intel.openvino import OVFlux2KleinPipeline
T0=time.time()
def log(*a): print(f'[{time.time()-T0:6.1f}]',*a,flush=True)
os.makedirs('out/emb',exist_ok=True); os.makedirs('out/lat',exist_ok=True)
emb=lambda j:'out/emb/'+hashlib.md5(j['prompt'].encode()).hexdigest()+'.pt'
jobs=json.load(open(sys.argv[1])); so=sys.argv[3:]
jobs=[j for j in jobs if not so or j['name'] in so]
cfg={'INFERENCE_NUM_THREADS':'4','PERFORMANCE_HINT':'LATENCY','DYNAMIC_QUANTIZATION_GROUP_SIZE':'128'}
p=OVFlux2KleinPipeline.from_pretrained('../models/klein_ov',device='CPU',compile=False,ov_config=cfg)
if sys.argv[2]=='textos':
    for j in jobs:
        if not os.path.exists(emb(j)):
            e=p.encode_prompt(prompt=j['prompt'],device=torch.device('cpu'),num_images_per_prompt=1); torch.save(e[0] if isinstance(e,(tuple,list)) else e,emb(j)); log('texto',j['name'])
else:
    for j in jobs:
        f=f"out/lat/{j['name']}.pt"
        if os.path.exists(f) and not j.get('force'): continue
        t=time.time()
        kw=dict(prompt_embeds=torch.load(emb(j)),width=j.get('w',576),height=j.get('h',1024),guidance_scale=1.0,num_inference_steps=j.get('steps',4),generator=torch.Generator().manual_seed(j.get('seed',1)),output_type='latent')
        if j.get('refs'):
            ims=[]
            for r in j['refs']:
                im=Image.open(r['path']).convert('RGB')
                if r.get('crop'): im=im.crop([round(c*s) for c,s in zip(r['crop'],(im.width,im.height,im.width,im.height))])
                s=min(1,r.get('max',512)/max(im.size)); ims.append(im.resize((round(im.width*s/16)*16,round(im.height*s/16)*16),Image.LANCZOS))
            kw['image']=ims
        torch.save(torch.as_tensor(p(**kw).images),f+'.tmp'); os.replace(f+'.tmp',f); t1=time.time()
        subprocess.run([sys.executable,'klein_dec.py'],env={**os.environ,'NT':'4'})
        log(j['name'],'difusão',round(t1-t),'s, decodificação',round(time.time()-t1),'s')
log('fim')
