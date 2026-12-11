# Arma la librería de efectos de sonido (public/sfx/*.mp3)
# Fuente: wyzowl/sfx-kit (CC0) + algunos sintetizados aquí.
# Uso: python3 build_sfx.py <ruta sfx-kit/sounds> <salida>
import sys, os, subprocess, numpy as np, wave
K=sys.argv[1].rstrip('/'); O=sys.argv[2].rstrip('/'); SR=44100
os.makedirs(O,exist_ok=True)
def rd(name):
    cat={'whoosh':'whooshes','reverse':'reverse-whooshes','riser':'risers-and-fallers','faller':'risers-and-fallers','impact':'impacts','cinematic':'cinematic-hits','bass':'booms-and-bass','boom':'booms-and-bass','pop':'pops','celebration':'celebration','money':'money','notification':'notifications','time':'time','sting':'logo-stings','shimmer':'shimmers','tone':'tones','foley':'foley','props':'everyday-props','move':'bounce-spin-zoom','click':'interface','appear':'appear-and-vanish'}[name.split('-')[0]]
    p=f'{K}/{cat}/{name}.wav'
    out=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(out,np.float32).reshape(-1,2).copy()
def mono(x): return np.stack([x,x],1)
def mix(*parts):  # (audio, start_sec, gain)
    n=max(int(s*SR)+len(a) for a,s,g in parts); y=np.zeros((n,2),np.float32)
    for a,s,g in parts: i=int(s*SR); y[i:i+len(a)]+=a*g
    return y
def norm(y,peak=.92):
    m=np.abs(y).max() or 1; return y*(peak/m)
def env(n,a=.005,r=.1):
    e=np.ones(n,np.float32); na=int(a*SR); nr=int(r*SR)
    if na: e[:na]=np.linspace(0,1,na)
    if nr: e[-nr:]*=np.linspace(1,0,nr)
    return e
def osc(f,dur,kind='sine'):
    t=np.arange(int(dur*SR))/SR
    f=np.broadcast_to(np.asarray(f,np.float32),t.shape) if np.ndim(f) else np.full(t.shape,f,np.float32)
    ph=2*np.pi*np.cumsum(f)/SR
    if kind=='sine': return np.sin(ph)
    if kind=='square': return np.sign(np.sin(ph))
    if kind=='saw': return 2*((ph/(2*np.pi))%1)-1
def save(y,name,br='128k'):
    y=norm(y); tmp=f'/tmp/{name}.f32'; y.astype(np.float32).tofile(tmp)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i',tmp,'-c:a','libmp3lame','-b:a',br,f'{O}/{name}.mp3'],check=True)
    os.remove(tmp); print(name, round(len(y)/SR,2),'s', os.path.getsize(f'{O}/{name}.mp3')//1024,'KB')
def lp(x,a=.15):  # pasa-bajas simple
    y=np.empty_like(x); acc=0.
    for i in range(len(x)): acc+=a*(x[i]-acc); y[i]=acc
    return y

# ---------- sintetizados ----------
def buzzer():  # chicharra clásica de concurso
    d=.9; t=np.arange(int(d*SR))/SR
    x=.5*osc(110,d,'square')+.4*osc(116.5,d,'square')+.3*osc(55,d,'saw')
    x*=env(len(x),.01,.12)*(1+.15*np.sin(2*np.pi*30*t))
    return mono(x*.6)
def snare_roll(d=2.6):
    n=int(d*SR); y=np.zeros(n,np.float32); rng=np.random.default_rng(1)
    hits=np.arange(0,d-.05,1/26)
    for k,h in enumerate(hits):
        i=int(h*SR); L=int(.07*SR); nz=rng.standard_normal(L)*np.exp(-np.arange(L)/(.018*SR))
        g=.35+.65*(k/len(hits))**1.5
        y[i:i+L]+=nz[:n-i]*g
    return mono(y*.5)
def ruleta():
    click=rd('impact-light-hard')*.9; ts=[]; t=0; gap=.045
    while t<4.4: ts.append(t); t+=gap; gap*=1.075
    parts=[(click,s,1-0.3*(s/4.6)) for s in ts]
    parts.append((rd('time-timer'),ts[-1]+.25,.9))
    return mix(*parts)
def corneta():  # air horn
    d=1.4; t=np.arange(int(d*SR))/SR
    x=sum(osc(f*(1+.004*np.sin(2*np.pi*6*t)),d,'saw')*g for f,g in [(466,1),(554,.8),(698,.6),(233,.5)])
    x=np.tanh(x*1.8)*env(len(x),.02,.15)
    x=np.concatenate([x[:int(.32*SR)]*env(int(.32*SR),.01,.04),np.zeros(int(.08*SR)),x])
    return mono(x*.5)
def trombon():  # wah wah wah waaah
    seg=[]
    for f0,d,slide in [(392,.45,0),(370,.45,0),(349,.45,0),(330,1.4,1)]:
        t=np.arange(int(d*SR))/SR
        f=f0*(1+(.02*np.sin(2*np.pi*5.5*t) if slide else 0))*(1-(.05*t if slide else 0))
        x=.6*osc(f,d,'saw')+.4*osc(f/2,d,'saw')
        x=lp(x.astype(np.float32),.08)*env(len(x),.04,.12 if not slide else .5)
        x*= (1-.5*np.cos(2*np.pi*(2 if not slide else 3.5)*t))*.5+.5
        seg.append(x)
    return mono(np.concatenate(seg)*.8)
def grillos():
    d=3.0; y=np.zeros(int(d*SR),np.float32)
    for k in range(12):
        s=.15+k*.24+ (k%3==2)*.08; t=np.arange(int(.05*SR))/SR
        ch=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*90*t)**2)*env(len(t),.003,.01)
        i=int(s*SR); y[i:i+len(ch)]+=ch*(.6 if k%2 else .45)
    return mono(y)

# ---------- librería ----------
L={}
L['aplausos']=rd('celebration-applause-big')
L['aplauso']=rd('celebration-applause-small')
L['fanfarria']=mix((rd('sting-bold-long'),0,1),(rd('shimmer-long-bright'),1.0,.5))
L['ganador']=mix((rd('notification-success-flourish'),0,.9),(rd('celebration-popper'),.05,.8),(rd('celebration-applause-big'),.2,.8),(rd('shimmer-long-sparkle'),.1,.5))
L['correcto']=rd('notification-success-ding-ding')
L['incorrecto']=buzzer()
L['tache']=mix((buzzer(),0,1),(rd('impact-heavy-hard'),0,.7))
L['redoble']=mix((snare_roll(),0,1),(rd('cinematic-drum-big'),2.6,1))
L['suspenso']=rd('riser-4s-strong')
L['revelar']=mix((rd('boom-hit-strong'),0,1),(rd('shimmer-medium-bright'),0,.7))
L['whoosh']=rd('whoosh-medium-hard')
L['pop']=rd('pop-large-in')
L['ruleta']=ruleta()
L['salud']=mix((rd('foley-glass-touch'),0,1),(rd('foley-glass-touch'),.12,.8),(rd('celebration-popper'),.25,.8),(rd('celebration-applause-small'),.35,.7))
L['confeti']=rd('celebration-confetti')
L['fuegos']=rd('celebration-fireworks')
L['caja']=rd('money-register')
L['tictac']=rd('time-clock-fast')
L['tick']=rd('click-tap-firm')
L['tiempo']=rd('time-timer')
L['cuenta']=rd('time-countdown')
L['boom']=rd('boom-drop-strong')
L['campana']=rd('tone-ding-high')
L['corneta']=corneta()
L['trombon']=trombon()
L['grillos']=grillos()
L['entrada']=mix((rd('reverse-whoosh-medium-strong'),0,.9),(rd('cinematic-drum-big'),.68,1))
for k,v in L.items(): save(v,k)
