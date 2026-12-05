"""Icono de Talento.

La T de la marca, en la misma Poppins Bold del nombre en la pantalla de
ingreso, con una barra naranja debajo: la linea de una ficha, y de paso el
color de acento de la app. Todo centrado opticamente sobre el teal.
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

RAIZ = Path(r"C:/Users/Matias Agudelo/OneDrive/Documentos/Clases/FRONTEND")
FUENTE = RAIZ / "node_modules/@expo-google-fonts/poppins/700Bold/Poppins_700Bold.ttf"
ASSETS = RAIZ / "assets"

TEAL = (15, 118, 110, 255)
NARANJA = (194, 65, 12, 255)
BLANCO = (255, 255, 255, 255)
LADO = 1024


def fuente_de_alto(alto, texto="T"):
    """La fuente cuyo alto de tinta real es `alto` pixeles."""
    medidor = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    tam = int(alto * 1.4)
    for _ in range(40):
        f = ImageFont.truetype(str(FUENTE), tam)
        c = medidor.textbbox((0, 0), texto, font=f)
        actual = c[3] - c[1]
        if abs(actual - alto) <= 1:
            return f
        tam = max(8, round(tam * alto / max(actual, 1)))
    return ImageFont.truetype(str(FUENTE), tam)


def dibujar_marca(lienzo, alto_t, color_letra, color_barra):
    """La T con su barra, centradas en el lienzo como un solo bloque."""
    d = ImageDraw.Draw(lienzo)
    w, h = lienzo.size

    f = fuente_de_alto(alto_t)
    caja = d.textbbox((0, 0), "T", font=f)
    ancho_t = caja[2] - caja[0]
    alto_real = caja[3] - caja[1]

    grosor = max(2, round(alto_real * 0.105))      # como el asta de la T
    hueco = round(alto_real * 0.17)
    alto_bloque = alto_real + hueco + grosor

    arriba = h / 2 - alto_bloque / 2
    # La T se dibuja por su caja de tinta, no por la linea base.
    d.text((w / 2 - ancho_t / 2 - caja[0], arriba - caja[1]), "T", font=f, fill=color_letra)

    if color_barra:
        y = arriba + alto_real + hueco
        d.rounded_rectangle(
            [w / 2 - ancho_t / 2, y, w / 2 + ancho_t / 2, y + grosor],
            radius=grosor / 2,
            fill=color_barra,
        )


def lienzo(color=(0, 0, 0, 0)):
    return Image.new("RGBA", (LADO, LADO), color)


# icon.png — iOS y Expo Go; el sistema redondea las esquinas.
icono = lienzo(TEAL)
dibujar_marca(icono, 400, BLANCO, NARANJA)
icono.save(ASSETS / "icon.png")

# Android adaptativo: el primer plano solo puede usar el 66% central, porque
# el lanzador recorta los bordes segun la forma que tenga configurada.
frente = lienzo()
dibujar_marca(frente, 270, BLANCO, NARANJA)
frente.save(ASSETS / "android-icon-foreground.png")

lienzo(TEAL).save(ASSETS / "android-icon-background.png")

# Monocromo (iconos tematicos de Android): silueta, sin color de marca.
mono = lienzo()
dibujar_marca(mono, 270, BLANCO, BLANCO)
mono.save(ASSETS / "android-icon-monochrome.png")

# Arranque: la marca en teal sobre transparente.
splash = lienzo()
dibujar_marca(splash, 300, TEAL, NARANJA)
splash.save(ASSETS / "splash-icon.png")

# Favicon.
icono.resize((64, 64), Image.LANCZOS).save(ASSETS / "favicon.png")
print("iconos regenerados")
