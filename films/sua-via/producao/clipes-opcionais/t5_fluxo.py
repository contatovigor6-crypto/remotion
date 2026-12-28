"""Codifica os textos dos clipes com o T5-XXL lendo uma camada por vez, para caber na memória.
uso: python t5_fluxo.py clipes.json   -> out/t5/<md5>.pt"""
import sys,json,hashlib,os,time,math,numpy as np,torch
from gguf import GGUFReader
from gguf.quants import dequantize
from transformers import T5Tokenizer
from transformers.models.t5.modeling_t5 import T5Attention
torch.set_num_threads(int(os.environ.get('NT','4'))); os.makedirs('out/t5',exist_ok=True); t0=time.time()
arq=lambda s:'out/t5/'+hashlib.md5(s.encode()).hexdigest()+'.pt'
ps=[s for s in dict.fromkeys(j['prompt'] for j in json.load(open(sys.argv[1]))) if not os.path.exists(arq(s))]
if not ps: sys.exit('textos já codificados')
tk=T5Tokenizer.from_pretrained('../models/ltxv/tok',legacy=True); ids=[tk(s,max_length=128,truncation=True).input_ids for s in ps]; print([len(i) for i in ids])
r=GGUFReader('../models/t5/t5-v1_1-xxl-encoder-Q8_0.gguf'); T={t.name:t for t in r.tensors}
W=lambda n: torch.from_numpy(np.array(dequantize(T[n].data,T[n].tensor_type),dtype=np.float32))
rms=lambda x,w: x*torch.rsqrt(x.pow(2).mean(-1,keepdim=True)+1e-6)*w
with torch.no_grad():
    e=W('token_embd.weight'); X=[e[torch.tensor(i)] for i in ids]; del e
    rb=W('enc.blk.0.attn_rel_b.weight'); rb=rb if rb.shape[0]==32 else rb.T; PB=[]
    for x in X: n=len(x); c=torch.arange(n); PB.append(rb[T5Attention._relative_position_bucket(c[None]-c[:,None],bidirectional=True,num_buckets=32,max_distance=128)].permute(2,0,1))
    for b in range(24):
        p=f'enc.blk.{b}.'; q,k,v,o,g,u,d=(W(p+s+'.weight') for s in ('attn_q','attn_k','attn_v','attn_o','ffn_gate','ffn_up','ffn_down')); n1,n2=W(p+'attn_norm.weight'),W(p+'ffn_norm.weight')
        for i,x in enumerate(X):
            h=rms(x,n1); n=len(x); Q,K,V=((h@m.T).view(n,64,64).transpose(0,1) for m in (q,k,v))
            x=x+(torch.softmax(Q@K.transpose(1,2)+PB[i],-1)@V).transpose(0,1).reshape(n,-1)@o.T
            h=rms(x,n2); X[i]=x+(torch.nn.functional.gelu(h@g.T,approximate='tanh')*(h@u.T))@d.T
    f=W('enc.output_norm.weight')
    for s,x in zip(ps,X): torch.save(rms(x,f)[None],arq(s)); print(arq(s),tuple(x.shape),round(float(rms(x,f).std()),3))
print(round(time.time()-t0),'s')
