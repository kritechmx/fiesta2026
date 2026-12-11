# Recorta las fotos de producto (fondo blanco/gris liso → transparente) o las deja como foto con esquinas redondas.
# Uso: python3 -I proc_products.py <carpeta> <salida>
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
MAP = {  # archivo -> (id, modo)
 'carton huevos.avif': ('huevos', 'card'), 'bolsa hermes.jpg': ('birkin', 'card'), 'arroz.jpg': ('arroz', 'cut'),
 'iPhone-18-Pro-Max-Burgundy-256GB-HERO.avif': ('iphone', 'alpha'), 'kipa.avif': ('kipa', 'cut'), 'rolex.jpeg': ('rolex', 'cut'),
 'GUIAFEDEX.jpeg': ('fedex', 'photo'), 'tenisnike.jpg': ('af1', 'card'), 'tequila.webp': ('dobel', 'cut'),
 'lavadora.avif': ('lavadora', 'card'), 'pizza kosher.jpeg': ('pizza', 'photo'), 'difusor.webp': ('difusor', 'dark'),
}
def cut(im, tol=26):
    a = np.asarray(im.convert('RGB')).astype(np.float32); H, W = a.shape[:2]
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); bg = np.median(edge, 0)
    d = np.sqrt(((a - bg) ** 2).sum(2))
    m = d < tol
    lab, n = ndi.label(m); border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(border))
    fg = ~bgm; fg = ndi.binary_fill_holes(ndi.binary_opening(fg, iterations=1))
    labf, nf = ndi.label(fg)
    if nf > 1:
        sz = ndi.sum(fg, labf, range(1, nf + 1)); fg = np.isin(labf, [i + 1 for i, v in enumerate(sz) if v >= sz.max() * .02])
    al = ndi.gaussian_filter(ndi.binary_erosion(fg, iterations=1).astype(np.float32), 1.0)
    rgba = np.dstack([a, al * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')
def dark(im, th=120):
    a = np.asarray(im.convert('RGB')).astype(np.float32); m = a.max(2) < th
    m = ndi.binary_fill_holes(ndi.binary_closing(m, iterations=3)); lab, n = ndi.label(m)
    sz = ndi.sum(m, lab, range(1, n + 1)); m = lab == (np.argmax(sz) + 1)
    al = ndi.gaussian_filter(m.astype(np.float32), 1.0)
    return Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8), 'RGBA')
def trim(im, pad=8):
    al = np.asarray(im)[..., 3]; ys, xs = np.where(al > 10)
    return im.crop((max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad, im.width), min(ys.max() + pad, im.height)))
def photo(im, pad=0):
    im = im.convert('RGB')
    if pad:
        a = np.asarray(im); edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); c = tuple(int(x) for x in np.median(edge, 0))
        s0 = max(im.size); s1 = int(s0 * (1 + pad)); bg = Image.new('RGB', (s1, s1), c); bg.paste(im, ((s1 - im.width) // 2, (s1 - im.height) // 2)); im = bg
    s = min(im.size); im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2)).resize((800, 800), Image.LANCZOS)
    mk = Image.new('L', im.size, 0); ImageDraw.Draw(mk).rounded_rectangle((0, 0, 799, 799), 60, fill=255)
    im.putalpha(mk); return im
for f, (pid, mode) in MAP.items():
    im = Image.open(os.path.join(src, f))
    r = dark(im) if mode == 'dark' else cut(im, {'lavadora': 18, 'af1': 9}.get(pid, 26)) if mode == 'cut' else im.convert('RGBA') if mode == 'alpha' else photo(im, .16 if mode == 'card' else 0)
    if mode not in ('photo', 'card'): r = trim(r)
    r.thumbnail((800, 800), Image.LANCZOS)
    r.save(os.path.join(out, f'prod-{pid}.webp'), 'WEBP', quality=86); print(pid, r.size)
