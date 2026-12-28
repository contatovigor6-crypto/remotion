"""Revisão técnica do filme pronto.
uso: python conferir_filme.py filme.mp4   -> out/revisao/*.jpg (pranchas) e relatório no terminal"""
import json,os,re,subprocess,sys
import cv2,numpy as np
f=sys.argv[1]; os.makedirs('out/revisao',exist_ok=True); M=json.load(open('montagem.json'))
i=json.loads(subprocess.run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',f],capture_output=True,text=True).stdout); v=[s for s in i['streams'] if s['codec_type']=='video'][0]; a=[s for s in i['streams'] if s['codec_type']=='audio'][0]
print('vídeo',v['codec_name'],v['profile'],v['width'],'x',v['height'],v['r_frame_rate'],v['pix_fmt'],v.get('color_space'),'quadros',v.get('nb_frames'),'| áudio',a['codec_name'],a['sample_rate'],a['channels'],'canais | dur',i['format']['duration'],'| MB',round(int(i['format']['size'])/1e6,1))
r=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-map','0:a','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; print('som',re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1],'LUFS | pico',re.findall(r'Peak:\s+(-?[\d.]+) dBFS',r)[-1],'dBTP | LRA',re.findall(r'LRA:\s+([\d.]+) LU',r)[-1])
c=cv2.VideoCapture(f); q=0; ant=None; esc=[]; par=[]; cinza=[]; guarda={}; pega={}
for m in M:
    for k,u in enumerate((.04,.35,.65,.96)): pega[m['de']+min(m['quadros']-1,int(u*m['quadros']))]=(m['nome'],k)
while True:
    ok,x=c.read()
    if not ok: break
    p=cv2.resize(x,(270,480),interpolation=cv2.INTER_AREA); g=cv2.cvtColor(p,cv2.COLOR_BGR2GRAY).astype(np.float32)
    if g.max()<20: esc.append(q)
    elif (p.max(2).astype(int)-p.min(2)).mean()<2: cinza.append(q)
    if ant is not None and np.abs(g-ant).mean()<.12: par.append(q)
    ant=g
    if q in pega: cv2.putText(p,f"{pega[q][0][:12]} {q/25:.2f}",(6,472),0,.42,(255,255,255),1,cv2.LINE_AA); guarda.setdefault(pega[q][0],[]).append(p)
    q+=1
print('quadros lidos',q,'| pretos',esc[:20],len(esc),'| parados',par[:20],len(par),'| sem cor',cinza[:20],len(cinza))
if len(cinza)>q*.05: print('ATENÇÃO: o filme perdeu a cor')
ls=list(guarda.values())
for n in range(0,len(ls),6): cv2.imwrite(f'out/revisao/prancha_{n//6+1}.jpg',np.concatenate([np.concatenate(l+[np.zeros_like(l[0])]*(4-len(l)),0) for l in ls[n:n+6]],1),[1,88])
print('pranchas',len(range(0,len(ls),6)))
