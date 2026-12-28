"""Divide o modelo de deformação nos dois GridSample 3D, para o OpenVINO rodar as convoluções."""
import onnx,json
from onnx.utils import extract_model
O='../models/ditto/ditto_onnx/warp_network_ori.onnx'
m=onnx.load(O); g=m.graph; ini={i.name for i in g.initializer}; prod={o:k for k,n in enumerate(g.node) for o in n.output}
gs=[k for k,n in enumerate(g.node) if n.op_type=='GridSample']
def anc(t,s):
    for x in t:
        if x in prod and prod[x] not in s: s.add(prod[x]); anc(g.node[prod[x]].input,s)
    return s
A=anc(g.node[gs[0]].input,set()); B=anc(g.node[gs[1]].input,set())-A-{gs[0]}; C=set(range(len(g.node)))-A-B-set(gs)
part={**{k:0 for k in A},**{k:1 for k in B},**{k:2 for k in C}}
ent=[{x.name for x in g.input} for _ in range(3)]; cruza={}
def io(S):
    i,o=[],[]
    for k in sorted(S):
        for x in g.node[k].input:
            if x and x not in ini and (x not in prod or prod[x] not in S) and x not in i: i.append(x)
    fora=[n for k,n in enumerate(g.node) if k not in S]
    for k in sorted(S):
        for y in g.node[k].output:
            if (any(y in n.input for n in fora) or y in {q.name for q in g.output}) and y not in o: o.append(y)
    return i,o
inf=onnx.shape_inference.infer_shapes(m); onnx.save(inf,'motor/warp_inf.onnx'); mapa={}
for nome,S in zip('ABC',(A,B,C)):
    i,o=io(S); extract_model('motor/warp_inf.onnx',f'motor/warp_{nome}.onnx',i,o); mapa[nome]=dict(ent=i,sai=o); print(nome,len(S),i,'->',o)
mapa['gs1']=dict(ent=list(g.node[gs[0]].input),sai=list(g.node[gs[0]].output)); mapa['gs2']=dict(ent=list(g.node[gs[1]].input),sai=list(g.node[gs[1]].output))
json.dump(mapa,open('motor/mapa.json','w'),indent=1)
