"""Converte para TTF as fontes baixadas por fontes.sh (o Pillow não abre woff2).
uso: python fontes_ttf.py        grava fontes/ttf/vt323-400.ttf e fontes/ttf/barlow-500.ttf"""
import os
from fontTools.ttLib import TTFont

os.makedirs("fontes/ttf", exist_ok=True)
for familia, peso in (("vt323", 400), ("barlow", 500)):
    f = TTFont(f"fontes/{familia}/files/{familia}-latin-{peso}-normal.woff2", recalcTimestamp=False)
    f.flavor = None
    f.save(f"fontes/ttf/{familia}-{peso}.ttf")
    print(f"fontes/ttf/{familia}-{peso}.ttf")
