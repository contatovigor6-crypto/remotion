#!/bin/bash
# Monta a oficina: a pasta de trabalho plana para a qual os scripts foram escritos.
# uso: bash producao/oficina.sh [destino]        padrão: oficina/, ao lado de producao/ (fora do Git)
#
#   oficina/models/   pesos dos modelos (producao/modelos.sh baixa)
#   oficina/work/     todos os scripts e definições juntos; tudo roda de dentro dela
#
# Pode rodar de novo quando quiser: só substitui na oficina o que estiver mais velho do que em producao/.
set -euo pipefail
AQUI=$(cd "$(dirname "$0")" && pwd)
D=${1:-$AQUI/../oficina}
mkdir -p "$D/models" "$D"/work/{motor,fontes,sfx} "$D"/work/out/{voz,img,tex,trilha,som}
D=$(cd "$D" && pwd)
find "$AQUI"/[1-9]-*/ "$AQUI"/clipes-opcionais/ -type f \( -name '*.py' -o -name '*.json' -o -name '*.sh' \) -exec cp -pu {} "$D/work/" \;
echo "Oficina pronta em $D"
[ -n "$(ls -A "$D/models")" ] || echo "Faltam os pesos dos modelos: bash producao/modelos.sh"
