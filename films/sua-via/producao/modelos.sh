#!/bin/bash
# Baixa os pesos dos modelos, com os nomes de pasta e de arquivo que os scripts esperam.
# uso: bash producao/modelos.sh [grupo...]       padrão: vozes conferencia imagens atuacao camera
#      grupos: vozes (4,5 GB)  conferencia (2,9 GB)  imagens (8,2 GB)  atuacao (2,3 GB)  camera (0,3 GB)
#              clipes (11,4 GB, opcional)  clone (4,5 GB, só se alguma fala usar tts_clone.py; hoje nenhuma usa)
#      MODELOS=/outra/pasta muda o destino     padrão: oficina/models, ao lado de producao/
# Precisa do comando hf (pip install huggingface_hub). Se cair, rode de novo: continua de onde parou.
# As revisões estão fixadas, para que o resultado não mude se o autor atualizar o repositório.
set -euo pipefail
D=${MODELOS:-$(dirname "$0")/../oficina/models}; mkdir -p "$D"; D=$(cd "$D" && pwd)

baixa() { # repositório@revisão, pasta de destino, [arquivos; vazio = todos]
	local r=${1%@*} v=${1#*@} d=$2; shift 2
	echo "== $r"; hf download "$r" "$@" --revision "$v" --local-dir "$D/$d"
}
baixa_um() { # repositório@revisão, arquivo no repositório, nome que o script espera
	[ -e "$D/$3" ] && return
	baixa "$1" .baixando "$2"
	mkdir -p "$(dirname "$D/$3")"; mv "$D/.baixando/$2" "$D/$3"; rm -r "$D/.baixando"
}

vozes() { baixa Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign@5ecdb67327fd37bb2e042aab12ff7391903235d3 tts_vd; }
clone() { baixa Qwen/Qwen3-TTS-12Hz-1.7B-Base@fd4b254389122332181a7c3db7f27e918eec64e3 tts_base; }
conferencia() {
	baixa facebook/wav2vec2-lv-60-espeak-cv-ft@ae45363bf3413b374fecd9dc8bc1df0e24c3b7f4 fonemas
	baixa deepdml/faster-whisper-large-v3-turbo-ct2@4df90f75321148c3a29a9e2351b7ddf8f5b115a8 whisper
}
imagens() {
	baixa OpenVINO/FLUX.2-klein-4B-int8-ov@55d5dfb459d6062aca6d491e553f6d3890d1f9c8 klein_ov
	baixa_um Carve/LaMa-ONNX@c3c0c9e468934d62e79c329e35d82dd09ff8c444 lama_fp32.onnx aux/lama.onnx
}
atuacao() {
	baixa digital-avatar/ditto-talkinghead@e4a2f60328ee7c32af585ac4b3cce299e4c8e254 ditto LICENSE ditto_cfg/v0.4_hubert_cfg_trt.pkl \
		ditto_onnx/{appearance_extractor,decoder,hubert,landmark203,lmdm_v0.4_hubert,motion_extractor,stitch_network,warp_network_ori}.onnx
}
camera() {
	baixa_um CoderViking/realesr-general-x4v3-onnx@c6a971706797c7502945a2b4c4274fce4900d4ab realesr-general-x4v3.onnx aux/realesr_x4v3.onnx
	baixa_um onnx-community/depth-anything-v2-small@4472b7362082ad9968fee890ca0f1e5aca36b93d onnx/model.onnx aux/depth_v2s.onnx
	baixa_um onnx-community/BiRefNet_lite-ONNX@de15b22ba131738a16dff04aab8bdf8dc32e3ac1 onnx/model.onnx aux/birefnet_lite.onnx
}
clipes() {
	local ltx=Lightricks/LTX-Video@8984fa25007f376c1a299016d0957a37a2f797bb
	baixa $ltx ltxv ltxv-2b-0.9.8-distilled.safetensors
	for f in special_tokens_map.json spiece.model tokenizer_config.json; do baixa_um $ltx tokenizer/$f ltxv/tok/$f; done
	baixa city96/t5-v1_1-xxl-encoder-gguf@005a6ea51a7d0b84d677b3e633bb52a8c85a83d9 t5 t5-v1_1-xxl-encoder-Q8_0.gguf
}

command -v hf >/dev/null || { echo "falta o comando hf: pip install huggingface_hub"; exit 1; }
[ $# -gt 0 ] || set -- vozes conferencia imagens atuacao camera
for g in "$@"; do
	case $g in vozes | clone | conferencia | imagens | atuacao | camera | clipes) $g ;; *) echo "grupo desconhecido: $g"; exit 1 ;; esac
done
echo "Pesos em $D"
