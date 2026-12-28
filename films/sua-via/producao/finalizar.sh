#!/usr/bin/env bash
# Master de "Sua Via": out/sua-via.mp4 -> out/sua-via-final.mp4
# Imagem: croma deslocado 1 px, grão fino animado, H.264 High BT.709 em duas passadas, menos de 70 MB.
# Som: loudnorm em duas passadas a -14 LUFS e no máximo -1 dBTP, AAC 320k.
# uso: producao/finalizar.sh [entrada] [saída]
set -euo pipefail
export LC_ALL=C
cd "$(dirname "$0")/.."
entrada=${1:-out/sua-via.mp4}
saida=${2:-out/sua-via-final.mp4}
tmp=$(mktemp -d "$(dirname "$saida")/tmp_finalizar_XXXXXX")
trap 'rm -rf "$tmp"' EXIT

ff() { ffmpeg -hide_banner -nostdin -y -loglevel error "$@"; }
conta() { awk "BEGIN {print ($1)}"; } # com parênteses: sem eles o awk lê "a > b" como gravar no arquivo b
duracao=$(ffprobe -v error -select_streams v:0 -show_entries stream=duration -of csv=p=0 "$entrada")

# ---- som
# O ganho do loudnorm é linear (não mexe na mixagem), mas só se os picos couberem no teto.
# Por isso um limitador segura antes os picos que passariam. O AAC também sobe picos:
# se o arquivo pronto passar de -1 dBTP, o teto desce e o som é refeito.
mede() { # filtro -> loudness integrado, pico, faixa dinâmica, limiar, desvio
	ffmpeg -hide_banner -nostdin -i "$entrada" -map 0:a:0 -af "${1}loudnorm=I=-14:TP=$teto:LRA=20:print_format=json" -f null - 2>&1 |
		sed -n 's/.*"\(input_i\|input_tp\|input_lra\|input_thresh\|target_offset\)" : "\(.*\)".*/\2/p' | xargs
}
for teto in -1.3 -1.6 -2.0 -2.6; do
	limitador=
	read -r i tp lra limiar desvio <<<"$(mede "")"
	[[ $i == -inf ]] && { echo "$entrada não tem som" >&2; exit 1; }
	original="$i LUFS, $tp dBTP, LRA $lra"
	for _ in 1 2 3; do
		excesso=$(conta "$tp + (-14 - ($i)) - ($teto)")
		(($(conta "$excesso > 0"))) || break
		pico=$(conta "exp(($teto - (-14 - ($i)) - 0.2) / 20 * log(10))")
		limitador="aresample=192000,alimiter=limit=$pico:attack=2:release=60:level=0:latency=1,aresample=48000,"
		read -r i tp lra limiar desvio <<<"$(mede "$limitador")"
	done
	ffmpeg -hide_banner -nostdin -y -i "$entrada" -map 0:a:0 \
		-af "${limitador}loudnorm=I=-14:TP=$teto:LRA=20:measured_I=$i:measured_TP=$tp:measured_LRA=$lra:measured_thresh=$limiar:offset=$desvio:linear=true:print_format=summary,aresample=48000,atrim=end=$duracao" \
		-c:a aac -b:a 320k "$tmp/som.m4a" 2>"$tmp/som.log"
	pronto=$(ffmpeg -hide_banner -nostdin -i "$tmp/som.m4a" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary:/,$p' | sed -n 's/.*\(I\|LRA\|Peak\): *\([-0-9.]*\).*/\2/p' | xargs)
	read -r i_final lra_final tp_final <<<"$pronto"
	(($(conta "$tp_final <= -1"))) && break
done
echo "som: $original -> $i_final LUFS, $tp_final dBTP, LRA $lra_final ($(sed -n 's/Normalization Type: *//p' "$tmp/som.log")${limitador:+, com limitador antes})"

# ---- imagem
# 6 Mbps, ou o que couber em 68 MB se o filme crescer.
video=$(conta "int(($duracao * 6000 < 68000 * 8 - $duracao * 330) ? 6000 : 68000 * 8 / $duracao - 330)")
# O grão é ruído de média zero em volta de 128: grainmerge soma e devolve o 128, sem clarear nem escurecer.
# Ele só mexe na luminância: nos planos de cor, "normal" devolve o filme (opacidade 0 devolveria o cinza do grão).
filtro="[0:v]format=yuv444p,chromashift=cbh=-1:crh=1:edge=smear[v];
	color=black:size=1080x1920:rate=25,format=yuv444p,lutyuv=y=128:u=128:v=128,noise=c0_seed=214:c0_strength=${GRAO:-13}:c0_flags=t,gblur=sigma=0.6:planes=1[grao];
	[v][grao]blend=c0_mode=grainmerge:c1_mode=normal:c2_mode=normal:shortest=1,format=yuv420p[saida]"
x264=(-c:v libx264 -preset slow -profile:v high -b:v "${video}k" -maxrate "$((video * 2))k" -bufsize "$((video * 3))k" -g 50 -bf 3 -aq-mode 3 -r 25
	-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -passlogfile "$tmp/passada")
ff -i "$entrada" -filter_complex "$filtro" -map "[saida]" "${x264[@]}" -pass 1 -an -f null /dev/null
ff -i "$entrada" -i "$tmp/som.m4a" -filter_complex "$filtro" -map "[saida]" -map 1:a "${x264[@]}" -pass 2 -c:a copy -movflags +faststart "$tmp/pronto.mp4"
mv "$tmp/pronto.mp4" "$saida"
echo "imagem: ${video} kbps -> $saida ($(du -h "$saida" | cut -f1))"
