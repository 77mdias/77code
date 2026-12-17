"""Imagem de prévia de link (1200×630) dos projetos que não têm og:image: Lene Studio Beauty, AutoGiro e RANGE77.

Cada uma no estilo do próprio site (cores, fonte, logo e uma imagem real dele); serve às dobras do leque e
pode ir para o site de cada projeto. Só ImageMagick, sem navegador.
Uso: python3 -I scripts/make-og.py   (precisa de design/capturas/projetos/ e das fontes em design/capturas/tmp/fonts/)
Saída: public/static/projects/<slug>/og.webp
"""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAP = ROOT / "design/capturas/projetos"
FONTS = ROOT / "design/capturas/tmp/fonts"
HOME = Path.home() / "projects"
INTER = "/usr/share/fonts/rsms-inter-fonts/Inter-{}.ttf"
TMP = ROOT / "design/capturas/tmp/og"
TMP.mkdir(parents=True, exist_ok=True)


def magick(*a):
    subprocess.run(["magick", *map(str, a)], check=True)


def text(font, size, color, x, y, s, kern=0):
    return ["-font", font, "-pointsize", size, "-fill", color, "-kerning", kern, "-annotate", f"+{x}+{y}", s]


def pill(x, y, w, h, color):
    return ["-fill", color, "-draw", f"roundrectangle {x},{y} {x + w},{y + h} {h // 2},{h // 2}"]


def rounded(src, out, w, h, r, border=0, bcolor="white"):
    """Imagem redimensionada para w×h (cobrindo), com cantos redondos e moldura opcional."""
    magick(src, "-resize", f"{w}x{h}^", "-gravity", "center", "-extent", f"{w}x{h}",
           "(", "+clone", "-alpha", "extract", "-fill", "black", "-colorize", "100",
           "-fill", "white", "-draw", f"roundrectangle 0,0 {w - 1},{h - 1} {r},{r}", ")",
           "-alpha", "off", "-compose", "CopyOpacity", "-composite", out)
    if border:
        magick("-size", f"{w + 2 * border}x{h + 2 * border}", "xc:none", "-fill", bcolor,
               "-draw", f"roundrectangle 0,0 {w + 2 * border - 1},{h + 2 * border - 1} {r + border},{r + border}",
               out, "-geometry", f"+{border}+{border}", "-composite", out)


def save(slug, base):
    out = ROOT / "public/static/projects" / slug / "og.webp"
    magick(base, "-quality", "84", out)
    print(slug, out.stat().st_size // 1024, "KB")


# --- Lene Studio Beauty: creme, vinho rosado, Playfair Display, a foto do cabelo da hero ---
PF = FONTS / "PlayfairDisplay.ttf"
rounded(CAP / "lene-studio-beauty/d-00.png[276x598+857+178]", TMP / "lene-photo.png", 270, 520, 18, 10)
magick(CAP / "lene-studio-beauty/d-00.png[52x52+46+14]", "-resize", "96x96", TMP / "lene-logo.png")
base = TMP / "lene.png"
magick("-size", "1200x630", "xc:#F8F5F4",
       "-fill", "#F3D9E1", "-draw", "rotate 4 roundrectangle 900,40 1160,600 22,22",
       TMP / "lene-photo.png", "-geometry", "+860+45", "-composite",
       TMP / "lene-logo.png", "-geometry", "+78+70", "-composite",
       *text(INTER.format("Medium"), 17, "#8B5657", 190, 112, "HAUTE COIFFURE & ESTHÉTIQUE", 3),
       *text(PF, 74, "#251B1A", 78, 250, "Lene Studio Beauty"),
       *text(PF, 38, "#8B5657", 80, 318, "Sua melhor versão começa aqui."),
       *text(INTER.format("Regular"), 23, "#594A43", 80, 380, "Cortes, penteados, progressivas, luzes e mechas,\ncom cuidado personalizado."),
       *pill(80, 470, 330, 62, "#8B5657"),
       *text(INTER.format("Medium"), 22, "white", 112, 509, "Agende pelo WhatsApp"),
       *text(INTER.format("Regular"), 18, "#948C79", 80, 585, "Presidente Prudente · lenestudiobeauty.vercel.app"),
       base)
save("lene-studio-beauty", base)

# --- AutoGiro: branco, azul, Inter forte, a tela de estoque do app num celular ---
rounded(HOME / "autogiro/public/landing/estoque.png", TMP / "ag-screen.png", 250, 541, 26, 9, "#070E16")
magick(HOME / "autogiro/public/logo-transparent.png", "-trim", "-resize", "x64", TMP / "ag-logo.png")
base = TMP / "autogiro.png"
magick("-size", "1200x630", "xc:#F4F7FA",
       "-fill", "#E3ECF6", "-draw", "circle 975,330 975,40",
       TMP / "ag-screen.png", "-geometry", "+845+40", "-composite",
       TMP / "ag-logo.png", "-geometry", "+80+66", "-composite",
       *text(INTER.format("Medium"), 18, "#336FB2", 82, 196, "PARA LOJAS DE CARROS SEMINOVOS", 2),
       *text(INTER.format("ExtraBold"), 62, "#070E16", 78, 270, "Seus carros na internet,\ncom um link só."),
       *text(INTER.format("Regular"), 25, "#35475A", 80, 420, "Cadastre os carros pelo celular e mande\num link para os clientes."),
       *pill(80, 495, 300, 60, "#336FB2"),
       *text(INTER.format("Medium"), 22, "white", 112, 533, "Testar 15 dias grátis"),
       *text(INTER.format("Regular"), 18, "#648FBE", 410, 532, "Sem cartão · Carros ilimitados"),
       *text(INTER.format("Regular"), 18, "#648FBE", 80, 600, "autogiro.wdias.tech"),
       base)
save("autogiro", base)

# --- RANGE77: branco, preto, amarelo, letra mono, o relatório do jogador de demonstração ---
MONO = HOME / "range77/src/app/fonts/jetbrains-mono-latin-var.woff2"
magick(HOME / "range77/public/assets/images/brand/logo-transparent.png", "-trim", "-resize", "x78", TMP / "r77-logo.png")
magick(CAP / "range77/p-d-player.png", "-resize", "620x", "-crop", "620x430+0+0", "+repage",
       "-bordercolor", "#0A0A0A", "-border", "3", TMP / "r77-shot.png")
base = TMP / "range77.png"
magick("-size", "1200x630", "xc:#F7F8F8",
       "-stroke", "#E6E6E6", "-strokewidth", "1",
       *[a for x in range(0, 1200, 40) for a in ("-draw", f"line {x},0 {x},630")],
       *[a for y in range(0, 630, 40) for a in ("-draw", f"line 0,{y} 1200,{y}")],
       "-stroke", "none",
       TMP / "r77-shot.png", "-geometry", "+560+120", "-composite",
       TMP / "r77-logo.png", "-geometry", "+70+56", "-composite",
       "-fill", "#E5E73C", "-draw", "rectangle 70,170 470,206",
       *text(MONO, 17, "#0A0A0A", 82, 195, "PROTÓTIPO · DADOS SIMULADOS", 1),
       *text(MONO, 46, "#0A0A0A", 68, 280, "Telemetria e\ncoach de IA\npara Valorant"),
       *text(MONO, 20, "#4E4E4B", 70, 470, "Métricas exatas, nota por faixa\ne ganchos de coaching:\na IA não inventa números."),
       *text(MONO, 17, "#7F7F5E", 70, 600, "range77.vercel.app"),
       base)
save("range77", base)
