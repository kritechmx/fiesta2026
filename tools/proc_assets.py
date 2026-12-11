import numpy as np, os
from PIL import Image
from scipy import ndimage as ndi
R='raw/Fiesta_2026_Graficos/'; O='/home/claude/fiesta2026/public/assets/'
def load(n): return np.asarray(Image.open(R+n).convert('RGB')).astype(np.float32)
def lum(a, floor=10):
    m=a.max(2); al=np.clip((m-floor)/(255-floor),0,1)
    rgb=np.where(al[...,None]>0.004, np.clip(a/np.maximum(al[...,None],1e-3),0,255), 0)
    return rgb, al
def solid(a, th=38):
    rgb,al=lum(a)
    m=a.max(2)>th
    m=ndi.binary_closing(m,iterations=3); m=ndi.binary_fill_holes(m); m=ndi.binary_erosion(m,iterations=4)
    soft=ndi.gaussian_filter(m.astype(np.float32),2)
    al2=np.maximum(al,soft)
    rgb=np.where(soft[...,None]>0.5, a, rgb)
    return rgb, al2
def crop(rgb,al,pad=8):
    ys,xs=np.where(al>0.03)
    y0,y1,x0,x1=max(ys.min()-pad,0),min(ys.max()+pad,al.shape[0]),max(xs.min()-pad,0),min(xs.max()+pad,al.shape[1])
    return rgb[y0:y1,x0:x1], al[y0:y1,x0:x1]
def save(rgb,al,name,maxw=None,maxh=None,q=86):
    im=Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8),'RGBA')
    if maxw or maxh: im.thumbnail((maxw or 99999, maxh or 99999), Image.LANCZOS)
    im.save(O+name,'WEBP',quality=q,method=6); print(name, im.size, os.path.getsize(O+name)//1024,'KB')
def bands(al, axis, th=0.05, mingap=12):
    prof=(al>th).sum(axis=axis)>2
    idx=np.where(prof)[0]; out=[]; s=idx[0]; p=idx[0]
    for i in idx[1:]:
        if i-p>mingap: out.append((s,p)); s=i
        p=i
    out.append((s,p)); return out

# logo principal y fondos
a=load('01_Logo_Fiesta_2026.png'); save(*crop(*lum(a)),'logo.webp',maxw=900)
Image.open(R+'02_Fondo_Pantalla.png').convert('RGB').save(O+'bg-pantalla.webp','WEBP',quality=82)
Image.open(R+'03_Fondo_Celular.png').convert('RGB').save(O+'bg.webp','WEBP',quality=80)
# logos de ronda
for f,n in [('04_Suelta_el_Chisme.png','r1'),('05_Y_Tu_Quien_Eres.png','r2'),('06_Chingones_Dijeron.png','r3'),('07_Atinale_al_Precio.PNG','r4'),('08_Shark_Tank.png','r5'),('09_A_Que_No_Puedes.png','r6')]:
    save(*crop(*solid(load(f))),f'logo-{n}.webp',maxw=820)
# botones
rgb,al=lum(load('10_Marcos_Botones.png'))
for (y0,y1),c in zip(bands(al,1),['pink','cyan','yellow','lime']):
    save(*crop(rgb[y0:y1+1],al[y0:y1+1]),f'btn-{c}.webp')
save(*crop(*lum(load('11_Marco_Tarjeta.png'))),'card.webp')
# iconos 4x4
rgb,al=lum(load('12_Iconos.png')); H,W=al.shape
names=['cerveza','diana','agua','corona','trofeo','crono','micro','check','tache','estrella','boleto','candado','camara','personas','fuego','brindis']
for i,n in enumerate(names):
    r,c=divmod(i,4); ys=slice(r*H//4,(r+1)*H//4); xs=slice(c*W//4,(c+1)*W//4)
    save(*crop(rgb[ys,xs],al[ys,xs]),f'ic-{n}.webp',maxw=220,maxh=220)
# empresas
rgb,al=lum(load('13_Logos_Empresas.png'))
bs=bands(al,1,mingap=10); print('bands empresas',bs)
for (y0,y1),c in zip(bs,['kritech','shipsei','studioaroma','pillobox','mtlogistics']):
    save(*crop(rgb[y0:y1+1],al[y0:y1+1]),f'emp-{c}.webp',maxw=520)
# tache y palomita
rgb,al=lum(load('14_Tache_y_Palomita.png'))
bs=bands(al,0,mingap=10); print('bands xcheck',bs)
for (x0,x1),n in zip(bs,['x','ok']): save(*crop(rgb[:,x0:x1+1],al[:,x0:x1+1]),f'big-{n}.webp',maxw=500)
save(*crop(*solid(load('15_Ruleta.png'))),'ruleta.webp',maxw=1000)
save(*crop(*solid(load('16_Flecha_Ruleta.png'))),'flecha.webp',maxw=300)
save(*crop(*lum(load('17_Boleto_Rifa.png'))),'boleto.webp',maxw=900)
save(*lum(load('18_Confeti.png')),'confeti.webp',maxw=1000)
# --- reintentos con umbral alto para separar ---
rgb,al=lum(load('13_Logos_Empresas.png'))
bs=bands(al,1,th=0.45,mingap=6); print('bands empresas',bs)
mids=[0]+[ (bs[i][1]+bs[i+1][0])//2 for i in range(len(bs)-1)]+[al.shape[0]]
for i,c in enumerate(['kritech','shipsei','studioaroma','pillobox','mtlogistics']):
    y0,y1=mids[i],mids[i+1]; save(*crop(rgb[y0:y1],al[y0:y1]),f'emp-{c}.webp',maxw=520)
rgb,al=lum(load('14_Tache_y_Palomita.png'))
bs=bands(al,0,th=0.45,mingap=6); print('bands xcheck',bs)
m=(bs[0][1]+bs[-1][0])//2
save(*crop(rgb[:,:m],al[:,:m]),'big-x.webp',maxw=420); save(*crop(rgb[:,m:],al[:,m:]),'big-ok.webp',maxw=420)
a=load('01_Logo_Fiesta_2026.png'); save(*crop(*lum(a,floor=14)),'logo.webp',maxw=720,q=80)
save(*lum(load('18_Confeti.png'),floor=14),'confeti.webp',maxw=900,q=72)
