"""Gera public/img/ a partir das fotos do Instagram da Debora (fonte/instagram/), dos recortes das mãos
(fonte/recortes/, PNG com fundo transparente em 2x) e das ilustrações (fonte/ilustracoes/).
Uso, da raiz do projeto: python3 fonte/imagens.py   (precisa de pillow, numpy e opencv-python-headless)"""
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageFilter, ImageEnhance

A = Path(__file__).resolve().parent
OUT = A.parent / 'public' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
PAPEL = dict(rosa='#f7b6c8', limao='#f7d95c', coral='#ff7d4d', vinho='#5a1230', lilas='#b9a5e6', petroleo='#14807b', framboesa='#c01f5f', azul='#2c3f8f', menta='#a9dccb')

def salva(im, nome, q=82):
    im.convert('RGB').save(OUT / f'{nome}.webp', quality=q, method=6)

def mao(n):
    """o recorte, com a borda limpa (sem o halo do tapete) e só a maior forma"""
    im = Image.open(A / 'recortes' / f'{n}.png').convert('RGBA')
    a = np.array(im)
    al = a[..., 3].astype(np.float32) / 255
    al = np.clip((al - .45) / .4, 0, 1)
    if n == 51:  # tapete claro que sobrou perto do punho
        hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV); y0 = int(a.shape[0] * .5)
        pelo = cv2.dilate(((hsv[..., 1] < 62) & (hsv[..., 2] > 110)).astype(np.uint8), np.ones((9, 9), np.uint8))
        al[:y0][pelo[:y0] > 0] = 0
        # o outro braço entra pela direita e ficaria cortado no ar
        braco = np.array([(500, 326), (530, 360), (570, 420), (606, 480), (614, 530), (632, 575), (645, 612), (720, 640), (720, 0), (480, 0), (480, 310)])
        cv2.fillPoly(al, [braco], 0)
    k, lab, st, _ = cv2.connectedComponentsWithStats((al > .5).astype(np.uint8))
    maior = 1 + int(np.argmax(st[1:, 4]))
    m = (lab == maior).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    # erode sem comer a borda da própria foto (o punho encosta nela)
    p = cv2.copyMakeBorder(m, 8, 8, 8, 8, cv2.BORDER_REPLICATE)
    m = cv2.erode(p, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))[8:-8, 8:-8]
    m = cv2.GaussianBlur(cv2.copyMakeBorder(m.astype(np.float32), 8, 8, 8, 8, cv2.BORDER_REPLICATE), (0, 0), 1.2)[8:-8, 8:-8]
    a[..., 3] = (np.clip(m, 0, 1) * 255).astype(np.uint8)
    r = Image.fromarray(a)
    rgb = ImageEnhance.Contrast(ImageEnhance.Color(r.convert('RGB')).enhance(1.08)).enhance(1.05)
    rgb.putalpha(r.getchannel('A'))
    return rgb

def cena(w, h, cor, pecas):
    """papel de uma cor só + mãos (n, escala relativa ao original em 1x, x, y do canto) + sombra dura de flash"""
    base = Image.new('RGBA', (w, h), PAPEL[cor])
    luz = Image.radial_gradient('L').resize((w * 2, h * 2)).crop((w // 2, h // 3, w // 2 + w, h // 3 + h))
    base = Image.composite(Image.new('RGBA', (w, h), tuple(int(c * .86) for c in base.getpixel((0, 0))[:3]) + (255,)), base, luz.point(lambda v: int(v * .7)))
    for n, e, x, y in pecas:
        m = mao(n)
        m = m.resize((round(m.width * e / 2), round(m.height * e / 2)), Image.LANCZOS)
        d = max(6, round(m.width * .035))
        som = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        esc = Image.new('RGBA', m.size, (30, 5, 15, 255)); esc.putalpha(m.getchannel('A').point(lambda v: int(v * .34)))
        som.paste(esc, (round(x) + d, round(y) + round(d * 1.3)), esc)
        som = som.filter(ImageFilter.GaussianBlur(max(1.5, w / 260)))
        base.alpha_composite(som)
        t = Image.new('RGBA', (w, h), (0, 0, 0, 0)); t.paste(m, (round(x), round(y)))
        base.alpha_composite(t)
    return base

def foto(n, w, h, box=None):
    im = Image.open(A / 'instagram' / f'{n}.jpg').convert('RGB')
    if box: im = im.crop(box)
    W, H = im.size
    e = max(w / W, h / H)
    cw, ch = w / e, h / e
    l, t = max(0, (W - cw) / 2), max(0, (H - ch) / 2)
    im = im.resize((w, h), Image.LANCZOS, box=(l, t, min(W, l + cw), min(H, t + ch)))
    return im.filter(ImageFilter.UnsharpMask(1.6, 45, 2))

# ---- as cartas: (nome, papel, mão, escala, x, y) num quadro de 480 x 558
CARTAS = {
    'manicure': ('limao', 40, .92, 480 - 513 * .92, 0),
    'gel': ('rosa', 24, 1.16, 22, 0),
    'nail-art': ('coral', 39, .86, 38, 0),
    'esmaltacao': ('framboesa', 25, 1.34, 0, 0),
    'francesinha': ('vinho', 54, .92, 64, 0),
}
def carta(nome, w, h):
    cor, n, e, x, y = CARTAS[nome]
    k = w / 480
    if w == h: k *= .79 if n in (39, 40) else .94  # quadrado: a mão um pouco menor para caber inteira
    dx = 0 if n == 25 else (w - 480 * k if n == 40 else (w - 480 * k) / 2)
    return cena(w, h, cor, [(n, e * k, x * k + dx, y * k)])
for nome in CARTAS:
    salva(carta(nome, 480, 558), f'carta-{nome}-480', 86)
    salva(carta(nome, 600, 600), f'arte-{nome}-600')
    salva(carta(nome, 400, 500), f'ladrilho-{nome}')
for nome, arq in {'pedicure': 'pe', 'sobrancelhas': 'olho', 'depilacao': 'cera'}.items():
    im = Image.open(A / 'ilustracoes' / f'il-{arq}.png').convert('RGB')
    salva(im.resize((480, 558), Image.LANCZOS), f'carta-{nome}-480', 90)

# ---- fotos como saíram do celular dela
SEM_TARJA = (2, 84, 359, 554)
FOTOS = {'animal-print': (35, (0, 190, 360, 550)), 'fe': (53, (0, 240, 360, 600)), 'tons-de-verao': (46, (0, 230, 360, 590)),
         'branquinho': (51, (0, 215, 360, 575)), 'glitter': (58, (0, 350, 290, 640)), 'leitosa': (31, SEM_TARJA)}
for nome, (n, box) in FOTOS.items():
    salva(foto(n, 600, 600, box), f'arte-{nome}-600')
    salva(foto(n, 400, 500, box), f'ladrilho-{nome}')
salva(foto(48, 400, 500, (0, 100, 360, 640)), 'ladrilho-vermelho')
salva(foto(43, 400, 500, (20, 215, 360, 640)), 'ladrilho-esmaltes')
salva(foto(50, 400, 500, (0, 190, 360, 640)), 'ladrilho-frascos')

# ---- a coleção: palco largo (1600 x 700), 900 e o recorte em pé do celular
COLECAO = {
    'rosa': ('coral', [(39, 1.12, 560, 0), (40, 1.05, 1600 - 513 * 1.05, 0)], [(39, 1.28, 60, 0)]),
    'azul': ('rosa', [(25, 1.32, 0, 0), (24, 1.4, 660, 0)], [(24, 1.72, 60, 0)]),
    'nude': ('vinho', [(54, 1.12, 780, 0), (51, .98, 0, 0)], [(54, 1.36, 110, 0)]),
}
for nome, (cor, larga, cel) in COLECAO.items():
    im = cena(1600, 700, cor, larga)
    salva(im, f'colecao-{nome}-1600', 80); salva(im.resize((900, 394), Image.LANCZOS), f'colecao-{nome}-900')
    salva(cena(720, 880, cor, cel), f'colecao-{nome}-cel')

# ---- a Debora: tira a marca d'água do app e recorta em 2:3
im = cv2.imread(str(A / 'instagram' / '36.jpg'))
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
masc = np.zeros(im.shape[:2], np.uint8)
masc[239:273, 13:46] = 255; masc[273:291, 4:56] = 255; masc[290:309, 4:109] = 255
im = cv2.inpaint(im, masc, 4, cv2.INPAINT_TELEA)
d = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)).crop((45, 0, 410, 547))
d = d.resize((1000, 1500), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 50, 2))
salva(d, 'debora-1000', 80)

# ---- apoio
salva(foto(22, 900, 506, (0, 420, 361, 623)), 'em-casa-900')
g = Image.open(A / 'instagram' / '44.jpg').convert('RGB').rotate(90, expand=True).resize((900, 506), Image.LANCZOS)
salva(g, 'bancada-900')
salva(foto(48, 900, 1100, (0, 10, 360, 450)), 'esmalte-900')
salva(foto(43, 900, 900, (0, 232, 360, 592)), 'esmaltes-900')
salva(cena(1000, 1000, 'framboesa', [(39, 1.4, 430, 0)]), 'agende-1000')
for nome, n, cx, cy, r in [('rosa', 40, 137, 474, 44), ('azul', 24, 232, 318, 52), ('nail', 39, 262, 368, 42)]:
    im = Image.open(A / 'instagram' / f'{n}.jpg').convert('RGB').crop((cx - r, cy - r, cx + r, cy + r))
    salva(im.resize((96, 96), Image.LANCZOS), f'miudo-{nome}-96', 88)
print(len(list(OUT.glob('*.webp'))), 'imagens')
