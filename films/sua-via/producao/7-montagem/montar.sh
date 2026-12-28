#!/bin/bash
# Do plano ao filme pronto, de uma vez: copia os planos, gera a linha do tempo, renderiza, finaliza e revisa.
# uso, na oficina: FILME=../.. bash montar.sh
set -e; cd "$(dirname "$0")"; F=$(cd "${FILME:-/home/user/remotion/films/sua-via}" && pwd); [ ! -d ml ] || . ml/bin/activate
t0=$(date +%s); passo() { echo "[$(($(date +%s) - t0)) s] $*"; }
mkdir -p "$F/public/planos"; for p in out/plano/*.mp4; do cmp -s "$p" "$F/public/planos/${p##*/}" || cp "$p" "$F/public/planos/"; done
python gerar_montagem.py --publica "$F/public" --saida "$F/src/SuaVia.tsx" > montagem.log; grep ATEN montagem.log || true; passo "linha do tempo pronta"
(cd "$F" && npx tsc --noEmit && npm run render --silent -- --log=error); passo "render pronto"
(cd "$F" && bash producao/finalizar.sh); passo "finalizado"
python conferir_filme.py "$F/out/sua-via-final.mp4"; passo "revisado"
