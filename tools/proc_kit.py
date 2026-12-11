# Procesa el kit "programa de TV" de GPT (fondos negros) -> webp con transparencia
import sys, numpy as np, os
from PIL import Image
from scipy import ndimage as ndi
R=sys.argv[1].rstrip('/')+'/'; O=sys.argv[2].rstrip('/')+'/'
def load(n): return np.asarray(Image.open(R+n).convert('RGB')).astype(np.float32)
def lum(a, floor=12):
    m=a.max(2); al=np.clip((m-floor)/(255-floor),0,1)
    rgb=np.where(al[...,None]>0.004, np.clip(a/np.maximum(al[...,None],1e-3),0,255), 0)
    return rgb, al
def solid(a, th=40, er=3, glow=True, keep=0.03):
    rgb,al=lum(a)
    m=a.max(2)>th
    m=ndi.binary_opening(m,iterations=1); m=ndi.binary_closing(m,iterations=3); m=ndi.binary_fill_holes(m); m=ndi.binary_erosion(m,iterations=er)
    if keep:
        lab,n=ndi.label(m)
        if n>1:
            sz=ndi.sum(m,lab,range(1,n+1)); big=sz.max()
            m=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>=big*keep])
    soft=ndi.gaussian_filter(m.astype(np.float32),1.5)
    al2=np.maximum(al if glow else al*0,soft)
    rgb=np.where(soft[...,None]>0.5, a, rgb)
    return rgb, al2
def crop(rgb,al,pad=6,th=0.04):
    ys,xs=np.where(al>th)
    y0,y1,x0,x1=max(ys.min()-pad,0),min(ys.max()+pad,al.shape[0]),max(xs.min()-pad,0),min(xs.max()+pad,al.shape[1])
    return rgb[y0:y1,x0:x1], al[y0:y1,x0:x1]
def save(rgb,al,name,maxw=None,maxh=None,q=86):
    im=Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8),'RGBA')
    if maxw or maxh: im.thumbnail((maxw or 99999, maxh or 99999), Image.LANCZOS)
    im.save(O+name,'WEBP',quality=q,method=6); print(name, im.size, os.path.getsize(O+name)//1024,'KB'); return im
def bands(m, axis, mingap=12):
    prof=m.sum(axis=axis)>2
    idx=np.where(prof)[0]; out=[]; s=idx[0]; p=idx[0]
    for i in idx[1:]:
        if i-p>mingap: out.append((s,p)); s=i
        p=i
    out.append((s,p)); return out

def main():
    save(*crop(*solid(load('01_Logo_principal.png'),glow=False),th=.3),'logo.webp',maxw=760,q=84)
    save(*crop(*solid(load('Extra_Logo_principal_alternativo.png'),glow=False),th=.3),'logo-alt.webp',maxw=760,q=84)
    save(*crop(*solid(load('02_Logo_mini.png'),glow=False),th=.3),'logo-mini.webp',maxw=700)
    Image.open(R+'03_Fondo_pantalla_gigante.png').convert('RGB').resize((1920,1080),Image.LANCZOS).save(O+'bg-pantalla.webp','WEBP',quality=80)
    Image.open(R+'04_Fondo_celular.png').convert('RGB').save(O+'bg.webp','WEBP',quality=78)
    save(*crop(*solid(load('05_Tarjeta_grande.png'),glow=False),pad=0,th=.3),'card.webp',q=88)
    save(*crop(*solid(load('06_Placa_horizontal.png'),glow=False),pad=0,th=.3),'plate.webp',maxw=1200,q=88)
    save(*crop(*solid(load('Extra_Placa_horizontal_alternativa.png'),glow=False),pad=0,th=.3),'plate-alt.webp',maxw=1200,q=88)
    # botones
    a=load('07_Botones.png'); rgb,al=solid(a,glow=False)
    for (y0,y1),c in zip(bands(al>.5,1),['pink','cyan','yellow','lime']):
        save(*crop(rgb[y0:y1+1],al[y0:y1+1],pad=0,th=.3),f'btn-{c}.webp',maxw=700,q=90)
    # iconos 4x4
    a=load('08_Iconos.png'); H,W=a.shape[:2]
    names=['cerveza','diana','agua','corona','trofeo','crono','micro','check','tache','estrella','boleto','candado','camara','personas','fuego','brindis']
    for i,n in enumerate(names):
        r,c=divmod(i,4); sub=a[r*H//4:(r+1)*H//4, c*W//4:(c+1)*W//4]
        save(*crop(*solid(sub,th=34,er=2,glow=False),th=.3),f'ic-{n}.webp',maxw=220,maxh=220)
    # tache y palomita: 2 componentes más grandes
    a=load('09_Tache_y_palomita.png'); m=a.max(2)>40; m=ndi.binary_fill_holes(ndi.binary_closing(m,iterations=2))
    lab,n=ndi.label(m); sz=ndi.sum(m,lab,range(1,n+1)); top=np.argsort(sz)[::-1][:2]+1
    cx=[np.where(lab==t)[1].mean() for t in top]
    for t,name in zip([top[i] for i in np.argsort(cx)],['big-x','big-ok']):
        mm=ndi.binary_erosion(lab==t,iterations=2); soft=ndi.gaussian_filter(mm.astype(np.float32),1.5)
        save(*crop(a,soft,th=.3),name+'.webp',maxw=460)
    save(*crop(*solid(load('10_Boleto_de_rifa.png'),glow=False),pad=0,th=.3),'boleto.webp',maxw=900)
    save(*lum(load('11_Estallido.png'),floor=16),'burst.webp',maxw=1000,q=78)


# ---- kit adicional: python3 -I proc_kit.py <dir> <out> --extra ----
def grid(file, cols, rows, names, prefix, size=260):
    a=load(file); H,W=a.shape[:2]
    for i,n in enumerate(names):
        r,c=divmod(i,cols); sub=a[r*H//rows:(r+1)*H//rows, c*W//cols:(c+1)*W//cols]
        save(*crop(*solid(sub,th=34,er=2,glow=False),th=.3),f'{prefix}{n}.webp',maxw=size,maxh=size)
def extra():
    grid('A_Iconos_Duelos.png',3,2,['torre','encestador','marcas','aviones','cuchara','ppt'],'duel-')
    grid('B_Iconos_Premios_Oscar.png',2,2,['humo','dupla','impro','chisme'],'aw-')
    emo=['🦄','🔥','🍕','🐙','🌵','🚀','🎸','🍉','👑','🦖','🍩','⚡']
    cps=['-'.join(f'{ord(ch):x}' for ch in e if ord(ch)!=0xfe0f) for e in emo]
    grid('F_Emojis_Parejas.png',4,3,cps,'pair-',size=240)
    save(*crop(*solid(load('C_Avatar.png'),glow=False),pad=0,th=.3),'avatar.webp',maxw=300)
    save(*crop(*solid(load('D_Premios_de_la_Peda.png'),glow=False),th=.3),'logo-premios.webp',maxw=1000,q=84)
    save(*crop(*solid(load('E_La_Gran_Rifa.png'),glow=False),th=.3),'logo-rifa.webp',maxw=900,q=84)

if '--extra' in sys.argv: extra()
else: main()
