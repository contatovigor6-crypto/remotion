"""Crachá da Marlene: o texto que a câmera estampa sobre a plaqueta branca do jaleco.
uso: python cracha.py            grava out/tex/cracha.png"""
import os
from PIL import Image, ImageDraw, ImageFont

os.makedirs("out/tex", exist_ok=True)
im = Image.new("RGBA", (640, 220), (255, 255, 255, 0))
d = ImageDraw.Draw(im)
for texto, tamanho, y, cor in (("MARLENE", 128, 88, (12, 62, 66)), ("HÁ 40 ANOS COM VOCÊ", 40, 176, (40, 60, 60))):
    d.text((320, y), texto, font=ImageFont.truetype("fontes/ttf/barlow-500.ttf", tamanho), fill=(*cor, 255), anchor="mm")
im.save("out/tex/cracha.png")
print("out/tex/cracha.png", im.size)
