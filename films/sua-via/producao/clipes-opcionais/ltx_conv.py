"""Converte o LTX-Video 2B para OpenVINO INT8 (transformador) e meia precisão (codificador e decodificador de imagem)."""
import torch,time,gc,os,openvino as ov,nncf,sys
from safetensors import safe_open
from openvino.frontend.pytorch.patch_model import __make_16bit_traceable as leve
from diffusers import LTXVideoTransformer3DModel,AutoencoderKLLTXVideo
from diffusers.loaders.single_file_utils import convert_ltx_transformer_checkpoint_to_diffusers,convert_ltx_vae_checkpoint_to_diffusers
P='../models/ltxv/ltxv-2b-0.9.8-distilled.safetensors'; O='../models/ltxv/ov/'; os.makedirs(O,exist_ok=True); t0=time.time(); log=lambda *a: print(f'[{time.time()-t0:5.1f}]',*a,flush=True)
f=safe_open(P,'pt'); parte=sys.argv[1]; torch.set_grad_enabled(False)
if parte=='dit':
    sd=convert_ltx_transformer_checkpoint_to_diffusers({k:f.get_tensor(k) for k in f.keys() if k.startswith('model.')})
    with torch.device('meta'): m=LTXVideoTransformer3DModel()
    print(m.load_state_dict(sd,strict=True,assign=True)); m=m.eval(); del sd; log('pesos')
    class E(torch.nn.Module):
        def __init__(s,m): super().__init__(); s.m=m
        def forward(s,x,txt,t,mask,coords): return s.m(hidden_states=x,encoder_hidden_states=txt,timestep=t,encoder_attention_mask=mask,video_coords=coords,return_dict=False)[0]
    w=E(m).eval(); leve(w); n=96
    ex=(torch.randn(1,n,128),torch.randn(1,20,4096),torch.full((1,n),500.),torch.ones(1,20,dtype=torch.int64),torch.rand(1,3,n))
    o=ov.convert_model(w,example_input=ex); log('traçado',[(i.any_name,i.partial_shape) for i in o.inputs]); del w,m; gc.collect()
    o=nncf.compress_weights(o,mode=nncf.CompressWeightsMode.INT8_ASYM); ov.save_model(o,O+'dit.xml',compress_to_fp16=True); log('DiT gravado')
elif parte=='vae':  # cada metade num processo próprio, para caber na memória
    import subprocess
    for q in ('cod','dec'): subprocess.run([sys.executable,'ltx_conv.py',q],check=True)
else:
    sd=convert_ltx_vae_checkpoint_to_diffusers({k:f.get_tensor(k) for k in f.keys() if k.startswith('vae.')})
    sd={k:v.float() for k,v in sd.items() if not k.startswith('decoder.' if parte=='cod' else 'encoder.')}
    with torch.device('meta'): v=AutoencoderKLLTXVideo(in_channels=3,out_channels=3,latent_channels=128,block_out_channels=(128,256,512,1024,2048),down_block_types=("LTXVideo095DownBlock3D",)*4,decoder_block_out_channels=(256,512,1024),layers_per_block=(4,6,6,2,2),decoder_layers_per_block=(5,5,5,5),spatio_temporal_scaling=(True,)*4,decoder_spatio_temporal_scaling=(True,)*3,decoder_inject_noise=(False,)*4,downsample_type=("spatial","temporal","spatiotemporal","spatiotemporal"),upsample_residual=(True,)*3,upsample_factor=(2,2,2),timestep_conditioning=True,patch_size=4,patch_size_t=1,resnet_norm_eps=1e-6,scaling_factor=1.0,encoder_causal=True,decoder_causal=False,spatial_compression_ratio=32,temporal_compression_ratio=8)
    r=v.load_state_dict(sd,strict=False,assign=True); print('faltam na metade usada:',[k for k in r.missing_keys if k.startswith('encoder.' if parte=='cod' else 'decoder.')],'sobram:',r.unexpected_keys); del sd; v=v.eval(); torch.save(dict(mean=v.latents_mean,std=v.latents_std),O+'estat.pt'); log('vae',float(v.latents_mean.abs().mean()),float(v.latents_std.mean()))
    class C(torch.nn.Module):
        def __init__(s,v): super().__init__(); s.v=v
        def forward(s,x): return s.v.encoder(x)
    class D(torch.nn.Module):
        def __init__(s,v): super().__init__(); s.v=v
        def forward(s,z,t): return s.v.decoder(z,t)
    if parte=='cod': o=ov.convert_model(C(v),example_input=torch.randn(1,3,1,128,128)); ov.save_model(o,O+'cod.xml'); log('codificador')
    else: o=ov.convert_model(D(v),example_input=(torch.randn(1,128,3,4,4),torch.tensor([0.05]))); ov.save_model(o,O+'dec.xml'); log('decodificador')
