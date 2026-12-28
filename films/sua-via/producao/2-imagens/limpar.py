"""Apaga letreiros inventados pelo gerador. uso: python limpar.py entrada.png saida.png x0,y0,x1,y1 [...]
Usa o LaMa (ONNX, 512x512) em volta de cada região; só a máscara dos traços escuros/claros é refeita."""
import sys,cv2,numpy as np,onnxruntime as ort,glob
a=cv2.imread(sys.argv[1]); H,W=a.shape[:2]; o=ort.SessionOptions(); o.intra_op_num_threads=1; s=ort.InferenceSession(glob.glob('../models/aux/*lama*')[0],o,providers=['CPUExecutionProvider']); print([(i.name,i.shape,i.type) for i in s.get_inputs()])
for r in sys.argv[3:]:
    x0,y0,x1,y1=map(int,r.split(',')); g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(np.float32); f=cv2.medianBlur(g.astype(np.uint8),21).astype(np.float32); m=np.zeros((H,W),np.uint8); m[y0:y1,x0:x1]=(np.abs(g-f)[y0:y1,x0:x1]>9)*255
    m=cv2.dilate(m,np.ones((5,5),np.uint8)); m[:y0]=0; m[y1:]=0; m[:,x1:]=0; l=min(256,W); cx=int(np.clip((x0+x1)//2-l//2,0,W-l)); cy=int(np.clip((y0+y1)//2-l//2,0,H-l)); p=a[cy:cy+l,cx:cx+l]; q=m[cy:cy+l,cx:cx+l]
    P=cv2.resize(p,(512,512),interpolation=cv2.INTER_CUBIC)[:,:,::-1].astype(np.float32)/255; Q=(cv2.resize(q,(512,512),interpolation=cv2.INTER_NEAREST)>0).astype(np.float32)
    y=s.run(None,{s.get_inputs()[0].name:P.transpose(2,0,1)[None],s.get_inputs()[1].name:Q[None,None]})[0][0].transpose(1,2,0); y=y*255 if y.max()<=2 else y
    y=cv2.resize(y[:,:,::-1].clip(0,255).astype(np.uint8),(l,l),interpolation=cv2.INTER_AREA); k=cv2.GaussianBlur(q,(0,0),1.2)[...,None]/255.; a[cy:cy+l,cx:cx+l]=(y*k+p*(1-k)).astype(np.uint8)
cv2.imwrite(sys.argv[2],a)
