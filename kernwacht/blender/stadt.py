# Stadt: Fassaden- und Bodenkacheln (senkrecht gerendert), Straßenmöbel, Ladeneinrichtung
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import station
from station import P,paneel,rohr,flansch
def pal():
    station.pal();b=dict(sc=.7)
    PAL.update({k:{**b,**v} for k,v in dict(ziegel=dict(c=(.26,.075,.04),r=.85,m=0,wear=.6,wc=(.42,.2,.13),dirt=.7,noise=1,scr=0),ziegel2=dict(c=(.18,.05,.03),r=.85,m=0,wear=.6,wc=(.4,.2,.13),dirt=.7,noise=1,scr=0),moertel=dict(c=(.2,.18,.16),r=.95,m=0,wear=0,dirt=.8,scr=0),stein=dict(c=(.36,.33,.28),r=.8,m=0,wear=.8,wc=(.5,.47,.42),dirt=.9,noise=.6,scr=.3),beton=dict(c=(.27,.27,.265),r=.85,m=0,wear=.7,wc=(.42,.42,.41),dirt=1,noise=.8,scr=.3),putz=dict(c=(.48,.38,.25),r=.9,m=0,wear=.4,wc=(.35,.33,.3),dirt=.9,noise=.4,scr=.2),
     rahmenw=dict(c=(.55,.55,.53),r=.5,m=0,wear=.7,wc=(.3,.25,.2),dirt=.6),rahmend=dict(c=(.03,.033,.038),r=.4,m=.6,wear=.6,dirt=.4),glasd=dict(c=(.02,.028,.036),r=.06,m=.9,wear=0,dirt=.12,scr=0,noise=.1),glasb=dict(c=(.05,.1,.14),r=.05,m=.95,wear=0,dirt=.12,scr=0,noise=.2),warm=dict(g=(1,.56,.2)),warm2=dict(g=(.55,.3,.1)),kalt=dict(g=(.4,.6,.85)),vorhang=dict(c=(.4,.36,.3),r=.9,m=0,wear=0,scr=0),
     asphalt=dict(c=(.045,.046,.05),r=.88,m=0,wear=0,dirt=.5,dc=(.02,.02,.022),noise=1,scr=0,sc=3),teer=dict(c=(.014,.014,.016),r=.5,m=0,wear=0,scr=0),platte=dict(c=(.3,.29,.275),r=.85,m=0,wear=1,wc=(.45,.44,.42),dirt=.9,noise=.7,scr=.2),kies=dict(c=(.2,.19,.18),r=.95,m=0,noise=1,scr=0),diele=dict(c=(.3,.14,.055),r=.42,m=0,wear=.6,wc=(.45,.26,.13),dirt=.5,noise=1,scr=1),diele2=dict(c=(.22,.1,.04),r=.42,m=0,wear=.6,wc=(.4,.22,.1),dirt=.5,noise=1,scr=1),fliesw=dict(c=(.62,.6,.56),r=.18,m=0,wear=.2,dirt=.6),fliesd=dict(c=(.09,.1,.11),r=.18,m=0,wear=.2,dirt=.6),tapete=dict(c=(.5,.46,.38),r=.85,m=0,wear=0,dirt=.7,scr=.1),
     blau=dict(c=(.03,.08,.3),r=.45,m=.2,wear=.9,dirt=.6),gelbp=dict(c=(.7,.45,.03),r=.45,m=.1,wear=.8,dirt=.6),gruenp=dict(c=(.03,.2,.08),r=.5,m=.1,wear=.8,dirt=.6),lila=dict(c=(.25,.05,.3),r=.5,m=.1,dirt=.4),orangep=dict(c=(.65,.2,.02),r=.5,m=0,wear=.4,dirt=.5),pinkp=dict(c=(.6,.1,.25),r=.5,m=0,dirt=.4),tuerkis=dict(c=(.05,.4,.4),r=.5,m=0,dirt=.4),brot=dict(c=(.45,.2,.06),r=.8,m=0,noise=1,scr=0,wear=0),stoffr=dict(c=(.3,.03,.03),r=.9,m=0,wear=0,scr=0),stoffb=dict(c=(.05,.08,.18),r=.9,m=0,wear=0,scr=0),leder=dict(c=(.14,.05,.025),r=.45,m=0,wear=.6,wc=(.3,.14,.08),dirt=.5),glash=dict(c=(.35,.45,.45),r=.08,m=.3,wear=0,dirt=.2,scr=0),chrom=dict(c=(.72,.73,.75),r=.15,m=.95,wear=.2,dirt=.4),rinde2=dict(c=(.08,.05,.03),r=.95,m=0,wear=0,scr=0),gruend=dict(c=(.1,.14,.12),r=.6,m=.2,wear=.9,dirt=.8),messing=dict(c=(.6,.4,.12),r=.25,m=1,wear=.3),neonr=dict(g=(1,.08,.2)),neonb=dict(g=(.1,.45,1)),neong=dict(g=(.1,1,.4)),neonw=dict(g=(1,.95,.85))).items()})
# ---------- Kacheln ----------
def steine(w,h,bw,bh,m,z,rand=.25,aus=None):
    nx,ny=round(w/bw),round(h/bh);bw,bh=w/nx,h/ny
    vs=[];fs=[[],[]]
    for j in range(ny):
        for i in range(-1,nx+1):
            x=-w/2+(i+.5+(.5 if j%2 else 0))*bw;y=-h/2+(j+.5)*bh
            if aus and aus(x,y):continue
            dz=rng.uniform(-.004,.006);a,b=bw/2-.012,bh/2-.011;k=len(vs);e=.008;vs+=[(x-a,y-b,z-.03),(x+a,y-b,z-.03),(x+a,y+b,z-.03),(x-a,y+b,z-.03),(x-a+e,y-b+e,z+dz),(x+a-e,y-b+e,z+dz),(x+a-e,y+b-e,z+dz),(x-a+e,y+b-e,z+dz)];f=[(k+4,k+5,k+6,k+7)]+[(k+q,k+(q+1)%4,k+4+(q+1)%4,k+4+q) for q in range(4)];fs[1 if rng.random()<rand else 0]+=f
    for f,mm in zip(fs,m):
        if f:me=bpy.data.meshes.new('st');me.from_pydata(vs,[],f);me.validate();link(me,mm,smooth=False)
def fenster(x,y,w,h,art,rahmen,licht,z=-.06,teil=(1,2)):
    g={0:'glasd',1:'warm',2:'warm2',3:'kalt'}[licht];box((x,y,z-.06),(w,h,.02),g,bev=0)
    if licht:
        for s in(-1,1):box((x+s*w*.4,y,z-.045),(w*.2,h,.015),'vorhang',bev=.1)
        if licht==1:box((x+w*.1,y-h*.35,z-.045),(w*.25,h*.3,.01),'schwarz',bev=.1)
    for s in(-1,1):box((x+s*(w/2),y,z),(.09,h+.09,.09),rahmen,bev=.15);box((x,y+s*(h/2),z),(w+.09,.09,.09),rahmen,bev=.15)
    for i in range(1,teil[0]+1):
        if teil[0]>1 or teil[0]==1:box((x-w/2+i*w/(teil[0]+1),y,z-.01),(.05,h,.06),rahmen,bev=.15)
    for i in range(1,teil[1]):box((x,y-h/2+i*h/teil[1],z-.01),(w,.05,.06),rahmen,bev=.15)
LI=[1,0,3,2,0,0,1,0]
def grund8(m,aus=None):
    if not aus:box((0,0,-.1),(8.6,8.6,.1),m,bev=0);return
    box((0,0,-.35),(8.6,8.6,.05),'tief',bev=0)
def f_ziegel():
    F=[(x,y) for y in(-2,2) for x in(-2.0,2.0)];aus=lambda x,y:any(abs(x-a)<.72 and abs(y-b-.05)<1.0 for a,b in F)
    box((0,0,-.3),(8.6,8.6,.05),'moertel',bev=0);steine(8,8,.25,.0833,('ziegel','ziegel2'),0,.3,aus)
    b=box((0,0,-.06),(8.6,8.6,.06),'moertel',bev=0);
    for i,(x,y) in enumerate(F):
        c=box((x,y+.05,0),(1.4,1.96,2),None,bev=0);segs[cur[0]]['o'].remove(c);m=b.modifiers.new('b','BOOLEAN');m.object=c;m.operation='DIFFERENCE';m.solver='EXACT';apply(b);bpy.data.objects.remove(c)
        fenster(x,y+.05,1.3,1.86,0,'rahmenw',LI[i],-.12,(1,2));box((x,y-.98,.04),(1.7,.14,.2),'stein',bev=.15);box((x,y+1.12,.03),(1.75,.24,.12),'stein',bev=.12);box((x,y+1.14,.08),(.22,.3,.1),'stein',bev=.15)
    for y in(-3.88,.12):box((0,y,.03),(8.4,.14,.14),'stein',bev=.2)
def f_beton():
    grund8('beton')
    for i,(x,y) in enumerate([(x,y) for y in(-2,2) for x in(-2,2)]):
        for s in(-1,1):paneel(x+s*1.72,y,.5,3.9,'beton',-.0,.03,.1,False)
        paneel(x,y-1.45,2.9,1.0,'beton',-.0,.03,.1,False);box((x,y+1.72,.02),(2.9,.5,.12),'beton',bev=.1);fenster(x,y+.3,2.8,2.3,0,'rahmend',LI[(i+1)%8],-.03,(2,1));box((x,y-.92,.08),(3,.08,.2),'stein',bev=.2);[bolt((x+a*1.25,y-1.45+b*.3,.05),(0,0,1),.02) for a in(-1,1) for b in(-1,1)]
        if i==2:box((x+.75,y-1.35,.2),(.9,.6,.34),'rahmenw',bev=.06);[box((x+.75,y-1.55+q*.07,.38),(.8,.025,.02),'tief') for q in range(6)]
def f_glas():
    box((0,0,-.12),(8.6,8.6,.05),'tief',bev=0)
    for j in range(4):
        for i in range(6):
            x,y=-4+(i+.5)*8/6,-4+(j+.5)*2;l=((i*7+j*5)%9==0)and 1 or ((i*3+j*7)%11==0)and 3 or 0;br=j%2==0;box((x,y,-.05),(1.3,1.94,.04),'glasb' if not l else {1:'warm2',3:'kalt'}[l],bev=.05)
            if br:box((x,y-.7,-.02),(1.3,.5,.03),'rahmend',bev=.1)
    for i in range(7):box((-4+i*8/6,0,.0),(.07,8.4,.18),'chrom' if i%2==0 else 'rahmend',bev=.15)
    for j in range(5):box((0,-4+j*2,.0),(8.4,.09 if j%2 else .2,.14),'rahmend',bev=.15)
def f_putz():
    grund8('putz')
    for i,(x,y) in enumerate([(x,y) for y in(-2,2) for x in(-2,2)]):
        fenster(x,y,1.25,2.0,0,'rahmenw',LI[(i+3)%8],-.03,(1,3));
        for s in(-1,1):
            box((x+s*1.03,y,.03),(.62,2.05,.06),'gruenp',bev=.1);[box((x+s*1.03,y-.9+q*.082,.065),(.52,.05,.02),'gruenp',(.5,0,0),.1) for q in range(23)]
        plate([(-.95,1.05),(.95,1.05),(1.0,1.3),(0,1.5),(-1.0,1.3)],.12,'stein',(x,y,.0),'z',bev=.015);box((x,y-1.1,.08),(1.6,.12,.24),'stein',bev=.2)
        if i%2:[lathe((x-.6+q*.2,y-1.0,.14),(x-.6+q*.2,y-.85,.14),[(0,.05),(1,.08)],'ziegel',10) for q in range(7)];[sph((x-.6+q*.2,y-.8,.16),.09,('pinkp','gruenp','stoffr')[q%3],8) for q in range(7)]
    for y in(-3.9,.1):box((0,y,.04),(8.4,.2,.14),'stein',bev=.2)
def asphalt():
    grund8('asphalt')
    for i in range(7):
        x,y=rng.uniform(-3.5,3.5),rng.uniform(-3.5,3.5);a=rng.uniform(0,6);pts=[]
        for q in range(7):pts.append((x,y,-.048));a+=rng.uniform(-.6,.6);x=max(-3.9,min(3.9,x+.35*math.cos(a)));y=max(-3.9,min(3.9,y+.35*math.sin(a)))
        tube(pts,.012,'teer',6,3)
    P([(-1,-.6),(.9,-.7),(1,.5),(-.8,.6)],.01,'teer',1.6,1.8,-.05,.002)
    lathe((-1.8,-1.6,-.06),(-1.8,-1.6,-.035),[(0,.42),(1,.42)],'stahl',36);[ring((-1.8,-1.6,-.035),(0,0,1),r,.012,'tief',36,6) for r in(.4,.3,.2,.1)];[box((-1.8+.3*math.cos(a),-1.6+.3*math.sin(a),-.03),(.12,.03,.015),'stahl',(0,0,a)) for a in [i*.52 for i in range(12)]]
def gehweg():
    box((0,0,-.1),(4.4,4.4,.05),'moertel',bev=0)
    for i in range(4):
        for j in range(4):o=box((-1.5+i,-1.5+j,rng.uniform(-.004,.004)),(.975,.975,.1),'platte',(rng.uniform(-.004,.004),rng.uniform(-.004,.004),0),.12)
def holz():
    box((0,0,-.1),(4.4,4.4,.05),'tief',bev=0)
    for i in range(20):
        y=0;o=rng.uniform(0,2)
        for j in range(-1,4):box((-1.9+i*.2,-2+o+j*2-.9,0),(.194,1.99,.05),('diele','diele2')[rng.random()<.45],bev=.08)
def fliesen():
    box((0,0,-.1),(4.4,4.4,.05),'moertel',bev=0);[box((-1.75+i*.5,-1.75+j*.5,0),(.485,.485,.05),('fliesw','fliesd')[(i+j)%2],bev=.12) for i in range(8) for j in range(8)]
def innenwand():
    box((0,0,-.1),(4.4,4.4,.1),'tapete',bev=0);box((0,-1.85,0),(4.4,.32,.08),'rahmenw',bev=.2);box((0,-.65,0),(4.4,.09,.09),'diele',bev=.3);[paneel(-1.5+i,-1.2,.86,.85,'diele2',-.04,.03,.05,False) for i in range(4)];box((0,1.88,0),(4.4,.26,.12),'rahmenw',bev=.3)
def dach():
    box((0,0,-.1),(4.4,4.4,.1),'kies',bev=0);[box((x,0,-.04),(.06,4.4,.03),'teer',bev=.2) for x in(-1,1)]
KA=dict(f_ziegel=(8,1536),f_beton=(8,1536),f_glas=(8,1024),f_putz=(8,1536),asphalt=(8,1536),gehweg=(4,1024),holz=(4,1024),fliesen=(4,768),innenwand=(4,1024),dach=(4,512))
def kachel(name):
    from PIL import Image
    gr,res=KA[name];reset();pal();seg('k',(0,0,0));globals()[name]();sc=bpy.context.scene;c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=gr;o=bpy.data.objects.new('c',c);o.location=(0,0,5);sc.collection.objects.link(o);sc.camera=o;sc.render.resolution_x=sc.render.resolution_y=res;sc.cycles.samples=8;sc.cycles.use_denoising=False;sc.cycles.max_bounces=1;sc.world=bpy.data.worlds.new('w')
    for p in ['col','orm','nrm']+(['emi'] if name[:2]=='f_' else []):
        setpass(p);sc.view_settings.view_transform='Standard' if p in('col','emi') else 'Raw';q=os.path.join(TMP,f'{name}_{p}.png');sc.render.filepath=q;bpy.ops.render.render(write_still=True);im=Image.open(q).convert('RGB');im=im.resize((768,768)) if p=='emi' else im;im.save(os.path.join(OUT,f'{name}_{p}.webp'),quality=dict(col=76,orm=62,nrm=70,emi=78)[p],method=6)
    print(name,'fertig')
# ---------- Requisiten ----------
X=[0]
def neu(n):X[0]+=6;seg(n,(X[0],0,0));return X[0]
def strasse():
    x=neu('laterne');lathe((x,0,0),(x,0,5.6),[(0,.2),(.02,.2),(.03,.14),(.12,.13),(.13,.09),(.6,.065),(1,.05)],'rahmend',18);tube([(x,0,5.5),(x,-.1,6.0),(x,-.7,6.3),(x,-1.5,6.32)],.045,'rahmend',10,6);box((x,-1.7,6.3),(.26,.75,.1),'rahmend',bev=.3);box((x,-1.72,6.24),(.2,.62,.03),'neonw',bev=.2);box((x,-.13,.7),(.1,.03,.3),'stahl',bev=.2);[ring((x,0,z),(0,0,1),.1,.015,'rahmend',18,6) for z in(.75,2.4)]
    x=neu('ampel');lathe((x,0,0),(x,0,4.6),[(0,.16),(.02,.16),(.03,.08),(1,.06)],'stahl',16);tube([(x,0,4.4),(x,-.3,4.75),(x,-1.2,4.9),(x,-3.4,4.9)],.05,'stahl',10,5)
    for p,sc in(((x,-3.2,4.55),1),((x,-.16,3.0),.8)):
        box(p,(.34*sc,.26*sc,1.0*sc),'schwarz',bev=.15);
        for i,m in enumerate(('neonr','gelbp','rahmend')):q=V(p)+V((-.17*sc,0,(.31-i*.31)*sc));lathe(q,q+V((-.02,0,0)),[(0,.105*sc),(1,.1*sc)],m,18);tube([q+V((0,-.11*sc,0)),q+V((-.1*sc,-.08*sc,.08*sc)),q+V((-.12*sc,0,.11*sc)),q+V((-.1*sc,.08*sc,.08*sc)),q+V((0,.11*sc,0))],.012,'schwarz',6)
    x=neu('hydrant');lathe((x,0,0),(x,0,.85),[(0,.2),(.05,.2),(.07,.14),(.55,.13),(.57,.17),(.63,.17),(.65,.13),(.8,.12),(.92,.07),(1,.03)],'rot',22);[lathe((x,0,.55),(x+a*.24,b*.24,.55),[(0,.07),(.7,.07),(.72,.09),(1,.09)],'rot',14) for a,b in((1,0),(-1,0),(0,-1))];[bolt((x+.17*math.cos(a),.17*math.sin(a),.055),(0,0,1),.014) for a in [i*1.05 for i in range(6)]]
    x=neu('bank');[box((x,-.2+i*.11,.45),(1.8,.09,.04),'diele',bev=.2) for i in range(5)];[box((x,.3+i*.025,.6+i*.12),(1.8,.035,.1),'diele',(-.2,0,0),.2) for i in range(4)];[tube([(x+s*.75,-.25,0),(x+s*.75,-.22,.42),(x+s*.75,.22,.42),(x+s*.75,.38,1.0)],.028,'rahmend',8) for s in(-1,1)];[tube([(x+s*.75,.25,.0),(x+s*.75,.22,.42)],.028,'rahmend',8) for s in(-1,1)]
    x=neu('muell');lathe((x,0,0),(x,0,.95),[(0,.24),(.03,.27),(.8,.3),(.82,.33),(.88,.33),(.95,.2),(1,.12)],'gruenp',22);[box((x+.29*math.cos(a),.29*math.sin(a),.42),(.02,.05,.68),'rahmend',(0,0,a)) for a in [i*.45 for i in range(14)]]
    x=neu('container');plate([(-.7,.15),(.7,.15),(.8,1.25),(-.75,1.4)],2.1,'gruenp',(x,0,0),'x',bev=.03);[plate([(-.72,.2),(-.64,.2),(-.68,1.3),(-.8,1.3)],.06,'gruenp',(x+q,.0,0),'x',bev=.01) for q in(-.8,-.3,.3,.8)];box((x,.0,1.42),(2.2,1.6,.05),'schwarz',(.09,0,0),.3);[cyl((x+a*.85,b*.5,.08),(x+a*.85+.06,b*.5,.08),.08,'gummi',14) for a in(-1,1) for b in(-1,1)];[sph((x-.6+i*.4,-.95+(i%2)*.1,.2),.24,'gummi',10,(1,.9,.8)) for i in range(4)]
    x=neu('briefkasten');box((x,0,.95),(.5,.4,.75),'gelbp',bev=.12);cyl((x,0,0),(x,0,.6),.05,'stahl');box((x,-.2,1.15),(.36,.03,.05),'schwarz',bev=.2);box((x,-.205,.9),(.28,.012,.2),'rahmenw',bev=.1)
    x=neu('haltestelle');[box((x+a*1.7,b*.55,1.25),(.08,.08,2.5),'rahmend',bev=.2) for a in(-1,1) for b in(0,1)];box((x,.1,2.55),(3.8,1.5,.1),'rahmend',bev=.2);[box((x-.85+i*.85,.56,1.3),(.8,.02,1.9),'glash',bev=.0) for i in range(3)];box((x+1.7,-.0,1.35),(.1,1.0,1.8),'rahmend',bev=.1);box((x+1.64,0,1.35),(.02,.9,1.65),'neonb',bev=0);box((x-.2,.35,.48),(2.4,.35,.05),'diele',bev=.2);[box((x+q,.35,.24),(.05,.3,.46),'rahmend') for q in(-1.2,.8)]
    x=neu('klima');box((x,0,.45),(1.3,1,.85),'rahmenw',bev=.05);lathe((x,0,.88),(x,0,.95),[(0,.4),(1,.38)],'rahmend',26,cap=False);[box((x,0,.93),(.76,.03,.02),'tief',(0,0,a)) for a in(0,.52,1.05,1.57,2.1,2.6)];[box((x,-.51,.15+i*.08),(1.1,.02,.03),'tief',(.4,0,0)) for i in range(8)];rohr([(x+.5,.5,.3),(x+.7,.7,.25),(x+.9,.9,.05)],.04,'kupfer')
    x=neu('wasserturm');[tube([(x+a*1.0,b*1.0,0),(x+a*.85,b*.85,2.6)],.07,'rost',8) for a in(-1,1) for b in(-1,1)];[tube([(x+a*.98,-a*b*.98,.3),(x+b*.88,b*.88*a*0+a*b*.88,2.3)],.03,'rost',6) for a in(-1,1) for b in(-1,1)];lathe((x,0,2.6),(x,0,5.0),[(0,1.25),(1,1.25)],'diele2',28);[ring((x,0,2.8+i*.45),(0,0,1),1.26,.025,'rost',30,6) for i in range(5)];lathe((x,0,5.0),(x,0,5.9),[(0,1.4),(1,.05)],'rost',28)
    x=neu('feuertreppe')
    for z in(0,4):
        box((x,-.65,z),(3.4,1.3,.06),'rahmend',bev=.1);[tube([(x-1.7,-1.3,z+h),(x+1.7,-1.3,z+h)],.02,'rahmend',6) for h in(.5,1.0)];[box((x-1.7+i*.34,-1.3,z+.5),(.03,.03,1.0),'rahmend') for i in range(11)];[tube([(x+s*1.7,0,z+h),(x+s*1.7,-1.3,z+h)],.02,'rahmend',6) for s in(-1,1) for h in(.5,1.0)]
    [box((x-1.2+i*.2,-.9,.3+i*.3),(.22,.6,.03),'rahmend') for i in range(13)];[tube([(x-1.3,-.9+s*.3,.1),(x+1.4,-.9+s*.3,4.1)],.03,'rahmend',6) for s in(-1,1)]
    x=neu('balkon');box((x,-.6,0),(2.2,1.2,.14),'stein',bev=.15);[box((x-1.05+i*.15,-1.15,.55),(.025,.025,.95),'rahmend') for i in range(15)];tube([(x-1.05,0,1.05),(x-1.05,-1.15,1.05),(x+1.05,-1.15,1.05),(x+1.05,0,1.05)],.03,'rahmend',8,1);[box((x+s*1.05,-.6+q*.25,.55),(.025,.025,.95),'rahmend') for s in(-1,1) for q in(-1,0,1,2)];box((x+.6,-1.05,.25),(.7,.2,.2),'ziegel',bev=.2);[sph((x+.35+i*.13,-1.05,.42),.12,('gruenp','pinkp')[i%2],8) for i in range(5)]
    x=neu('zapfsaeule');box((x,0,.95),(.7,.5,1.7),'rot',bev=.08);box((x,-.26,1.35),(.5,.02,.5),'schwarz',bev=.1);box((x,-.275,1.42),(.4,.01,.2),'neong',bev=0);box((x,0,1.95),(.8,.55,.32),'neonw',bev=.12);box((x,0,.06),(1.0,.8,.12),'beton',bev=.2);[tube([(x+s*.36,0,1.5),(x+s*.5,-.1,1.0),(x+s*.48,-.15,.4),(x+s*.4,-.1,.9)],.022,'gummi',8) for s in(-1,1)];[box((x+s*.38,-.1,1.1),(.06,.16,.2),'schwarz') for s in(-1,1)]
    x=neu('sperre');plate([(-.3,0),(.3,0),(.25,.2),(.1,.4),(.08,.9),(-.08,.9),(-.1,.4),(-.25,.2)],2.4,'beton',(x,0,0),'x',bev=.02);[box((x+q,-.12,.7),(.35,.02,.12),'gelbp',(.05,0,0),.1) for q in(-.8,0,.8)]
    x=neu('kegel');lathe((x,0,.03),(x,0,.7),[(0,.16),(.35,.11),(.36,.112),(.6,.075),(1,.025)],'orangep',18);box((x,0,.02),(.42,.42,.04),'orangep',bev=.3);lathe((x,0,.28),(x,0,.42),[(0,.118),(1,.092)],'rahmenw',18,cap=False)
    x=neu('sender');lathe((x,0,0),(x,0,1.0),[(0,1.3),(.1,1.35),(.3,1.2),(.5,.8),(1,.6)],'wand2',8,angle=20);[tube([(x+1.1*math.cos(a),1.1*math.sin(a),.3),(x+.75*math.cos(a),.75*math.sin(a),1.8),(x+.3*math.cos(a),.3*math.sin(a),3.2)],[.13,.1,.06],'stahl',10,5) for a in [i*1.571+.78 for i in range(4)]];lathe((x,0,1.0),(x,0,3.4),[(0,.34),(.2,.3),(.8,.3),(1,.2)],'lampe',26);[ring((x,0,1.3+i*.4),(0,0,1),.42,.06,'kupfer',28,8) for i in range(5)];lathe((x,0,3.3),(x,0,6.5),[(0,.2),(.1,.12),(.9,.05),(1,.02)],'stahl',14);[ring((x,0,4.0+i*.6),(0,0,1),.5-i*.09,.03,'lampe',26,6) for i in range(4)];[tube([(x+1.2*math.cos(a),1.2*math.sin(a),.2),(x+2*math.cos(a),2*math.sin(a),.08),(x+2.6*math.cos(a+.3),2.6*math.sin(a+.3),.02)],.07,'gummi',8) for a in(0,1.6,3.3,4.7)]
    x=neu('brunnen');lathe((x,0,0),(x,0,.6),[(0,2.7),(.1,2.8),(.8,2.7),(1,2.75),(1,2.4),(.5,2.35)],'stein',44,cap=False);cyl((x,0,.02),(x,0,.42),2.4,'glasb',44,.01);lathe((x,0,0),(x,0,2.6),[(0,.7),(.2,.45),(.5,.3),(.6,.35),(.64,1.1),(.68,1.15),(.7,.35),(.9,.2),(.95,.55),(1,.5)],'stein',32)
def innen():
    x=neu('regal');[box((x+s*.98,0,1),(.05,.45,2),'rahmenw',bev=.1) for s in(-1,1)];box((x,.2,1),(1.95,.03,1.95),'rahmenw',bev=.1)
    F=['rot','gelbp','gruenp','blau','orangep','pinkp','tuerkis','lila','weiss']
    for j in range(5):
        z=.12+j*.42;box((x,0,z),(1.95,.44,.035),'rahmenw',bev=.1);box((x,-.225,z),(1.95,.01,.05),'gelbp',bev=0);u=-.92
        while u<.86:
            w=rng.uniform(.08,.16);h=rng.uniform(.16,.32);m=F[rng.randrange(9)];n=rng.randint(1,3);t=rng.random()
            for q in range(n):
                if u>.86:break
                if t<.55:box((x+u+w/2,-.05,z+.02+h/2),(w*.93,.24,h),m,bev=.04,segm=1);box((x+u+w/2,-.172,z+.02+h*.6),(w*.6,.004,h*.3),'weiss',bev=0)
                else:lathe((x+u+w/2,-.08,z+.02),(x+u+w/2,-.08,z+.02+h),[(0,w*.42),(.6,w*.42),(.75,w*.2),(1,w*.18)],m,10)
                u+=w
            u+=.02
    x=neu('kuehl');box((x,.1,1.05),(1.9,.7,2.1),'rahmend',bev=.03);box((x,-.24,1.1),(1.76,.02,1.6),'kalt',bev=0)
    for j in range(5):box((x,-.26,.36+j*.34),(1.76,.05,.02),'chrom');[lathe((x-.8+i*.115,-.275,.37+j*.34),(x-.8+i*.115,-.275,.6+j*.34),[(0,.04),(.6,.04),(.8,.018),(1,.018)],F[(i//3+j*2)%9],8) for i in range(15)]
    box((x,-.26,1.99),(1.86,.03,.18),'neonb',bev=.1);[box((x+q,-.33,1.1),(.035,.03,1.64),'chrom') for q in(-.9,0,.9)]
    x=neu('theke');box((x,0,.52),(2.4,.7,1.0),'diele2',bev=.03);[paneel_(x-.8+i*.8) for i in range(3)];box((x,0,1.04),(2.5,.8,.06),'stein',bev=.3);box((x+.7,.05,1.17),(.36,.32,.2),'schwarz',bev=.15);box((x+.7,-.02,1.38),(.34,.04,.24),'schwarz',(-.25,0,0),.1);box((x+.7,-.045,1.38),(.29,.005,.18),'bild',(-.25,0,0),0);box((x+.2,-.1,1.1),(.12,.18,.05),'schwarz');lathe((x-.8,0,1.07),(x-.8,0,1.32),[(0,.08),(.7,.1),(1,.1)],'glash',14)
    x=neu('tisch');cyl((x,0,.72),(x,0,.76),.45,'diele',28);cyl((x,0,.03),(x,0,.72),.035,'rahmend');cyl((x,0,0),(x,0,.03),.26,'rahmend',22);[lathe((x+a,b,.76),(x+a,b,.86),[(0,.035),(1,.045)],'weiss',12) for a,b in((.15,.1),(-.18,-.05))];lathe((x,0,.76),(x,0,.9),[(0,.03),(.5,.05),(1,.02)],'gruenp',10)
    x=neu('stuhl');box((x,0,.46),(.44,.44,.05),'diele',bev=.3);[tube([(x+a*.19,b*.19,0),(x+a*.18,b*.18,.45)],.018,'rahmend',8) for a in(-1,1) for b in(-1,1)];[tube([(x+a*.19,.2,.45),(x+a*.19,.27,.95)],.018,'rahmend',8) for a in(-1,1)];[box((x,.24+i*.014,.68+i*.13),(.4,.025,.09),'diele',(-.12,0,0),.2) for i in range(3)]
    x=neu('kleider');[tube([(x+s*.8,-.25,.03),(x+s*.8,0,.1),(x+s*.8,0,1.5)],.02,'chrom',8) for s in(-1,1)];cyl((x-.85,0,1.5),(x+.85,0,1.5),.018,'chrom')
    for i in range(13):u=x-.75+i*.125;plate([(-.04,1.44),(.04,1.44),(.22,1.34),(.27,1.0),(.2,.98),(.2,.62),(-.2,.62),(-.2,.98),(-.27,1.0),(-.22,1.34)],.05,('stoffr','stoffb','tapete','lila','gruenp','gummi','orangep')[i*5%7],(u,0,0),'x',(0,0,rng.uniform(-.15,.15)),.015);tube([(u,0,1.43),(u,.02,1.49),(u,0,1.52)],.006,'chrom',6)
    x=neu('waffenwand');box((x,.03,1.4),(2.6,.06,1.8),'diele2',bev=.1);
    for j in range(3):
        z=.85+j*.52
        for s in(0,1):
            u=x-.62+s*1.24;m=['park_','rahmend','stahl'][j]if j else 'rahmend';box((u,-.05,z),(.5,.05,.09),'rahmend',bev=.2);cyl((u-.25,-.05,z+.02),(u-.58,-.05,z+.02),.015,'stahl');plate([(.0,.05),(.0,-.02),(.3,-.09),(.3,.03)],.04,'diele',(u+.22,-.05,z),'y',bev=.01);box((u-.02,-.05,z-.09),(.07,.04,.13),'rahmend',(0,.2,0),.2);box((u+.14,-.05,z-.08),(.05,.04,.11),'rahmend',(0,-.3,0),.2);cyl((u-.12,-.05,z+.08),(u+.1,-.05,z+.08),.022,'schwarz');[box((u+q,-.03,z-.03),(.02,.06,.03),'chrom') for q in(-.2,.2)]
    box((x,-.0,2.36),(2.6,.12,.1),'neonr',bev=.2)
    x=neu('vitrine');box((x,0,.4),(1.8,.6,.8),'rahmend',bev=.05);box((x,0,.83),(1.74,.54,.03),'neonw',bev=0);[box((x+a*.88,b*.28,1.0),(.02,.02,.36),'chrom') for a in(-1,1) for b in(-1,1)];box((x,0,1.19),(1.8,.6,.02),'chrom',bev=.2);[sph((x-.7+i*.2,-.05+(i%2)*.12,.9),.07,'brot',10,(1.2,.8,.7)) for i in range(8)]
    x=neu('automat');box((x,.05,.95),(.75,.7,1.9),('lila'),bev=.06);box((x,-.32,1.35),(.6,.05,.5),'neonb',(-.2,0,0),.05);box((x,-.42,.98),(.68,.35,.08),'schwarz',(.25,0,0),.2);tube([(x-.15,-.45,1.0),(x-.15,-.47,1.12)],.012,'chrom');sph((x-.15,-.47,1.14),.03,'rot',10);[cyl((x+.05+i*.08,-.45,1.0),(x+.05+i*.08,-.455,1.03),.02,('gelbp','rot','gruenp')[i]) for i in range(3)];box((x,-.33,1.78),(.7,.06,.2),'neonr',bev=.1);box((x,-.31,.5),(.3,.02,.35),'schwarz',bev=.1)
    x=neu('sofa');box((x,0,.28),(1.9,.85,.3),'leder',bev=.2);box((x,.34,.62),(1.9,.22,.6),'leder',(-.12,0,0),.35);[box((x+s*.9,0,.45),(.22,.85,.45),'leder',bev=.35) for s in(-1,1)];[box((x+s*.4,-.05,.47),(.78,.7,.16),'leder',bev=.35) for s in(-1,1)]
    x=neu('bett');box((x,0,.3),(1.0,2.0,.3),'diele',bev=.1);box((x,0,.52),(.96,1.94,.2),'weiss',bev=.35);box((x,-.3,.63),(1.0,1.3,.08),'stoffb',bev=.4);box((x,.75,.68),(.7,.4,.14),'weiss',bev=.45);box((x,1.0,.6),(1.05,.06,1.0),'diele',bev=.2)
    x=neu('buecher');box((x,.16,1.1),(2,.04,2.2),'diele2',bev=.1);[box((x+s*.98,0,1.1),(.05,.36,2.2),'diele2',bev=.1) for s in(-1,1)]
    for j in range(6):
        z=.06+j*.37;box((x,0,z),(1.95,.36,.035),'diele2',bev=.1);u=-.92
        while u<.88:w=rng.uniform(.025,.06);h=rng.uniform(.2,.3);box((x+u+w/2,-.02,z+.02+h/2),(w*.94,.22,h),['stoffr','stoffb','gruenp','leder','tapete','gummi','orangep','blau'][rng.randrange(8)],(0,rng.choice([0,0,0,.06]),0),.06,segm=1);u+=w
    x=neu('schreibtisch');box((x,0,.74),(1.5,.75,.05),'diele',bev=.2);[box((x+s*.55,0,.36),(.35,.7,.72),'rahmenw',bev=.05) for s in(-1,1)];box((x,.12,1.08),(.62,.04,.38),'schwarz',bev=.1);box((x,.095,1.08),(.56,.005,.32),'bild',bev=0);box((x,.15,.85),(.06,.05,.2),'schwarz');box((x,-.15,.775),(.42,.15,.02),'schwarz',bev=.2);[box((x+s*.55,-.355,.2+i*.22),(.3,.02,.18),'rahmenw') for s in(-1,1) for i in range(3)]
    x=neu('stuhlk');[box((x-1.8+i*.6,0,.45),(.5,.5,.14),'stoffr',bev=.3) for i in range(7)];[box((x-1.8+i*.6,.24,.8),(.5,.12,.6),'stoffr',(-.15,0,0),.35) for i in range(7)];[box((x-2.1+i*.6,.02,.5),(.06,.45,.3),'gummi',bev=.3) for i in range(8)]
    x=neu('werkbank');box((x,0,.9),(2.2,.75,.08),'diele2',bev=.1);[box((x+a*1.0,b*.3,.43),(.09,.09,.86),'stahl') for a in(-1,1) for b in(-1,1)];box((x,.36,1.5),(2.2,.03,1.0),'blau',bev=.1);[box((x-.9+i*.2,.33,1.5+(i%2)*.2),(.04,.02,.35),('stahl','rot','gelbp')[i%3],(0,.1*(i%3),0),.2) for i in range(10)];box((x+.6,-.05,1.08),(.5,.3,.28),'rot',bev=.1);box((x-.6,-.1,1.0),(.2,.3,.16),'stahl',bev=.2)
    x=neu('hocker');cyl((x,0,.72),(x,0,.8),.2,'stoffr',20);cyl((x,0,.02),(x,0,.72),.03,'chrom');cyl((x,0,0),(x,0,.03),.22,'chrom',20);ring((x,0,.3),(0,0,1),.15,.012,'chrom',20,6)
    x=neu('tuer');box((x,0,1.2),(1.1,.05,2.4),'rahmend',bev=.1);box((x,-.0,1.35),(.86,.056,1.8),'glash',bev=0);[tube([(x+.42,s*.04,.95),(x+.42,s*.09,1.0),(x+.42,s*.09,1.4),(x+.42,s*.04,1.45)],.015,'chrom',8) for s in(-1,1)]
    x=neu('front');[box((x+s*1.97,0,2),(.12,.3,4),'rahmend',bev=.1) for s in(-1,1)];box((x,0,.22),(3.9,.32,.44),'stein',bev=.08);box((x,0,.47),(3.9,.36,.06),'rahmend',bev=.2);box((x,0,3.1),(3.9,.22,.1),'rahmend',bev=.2);box((x,.0,3.55),(3.96,.3,.9),'rahmend',bev=.04);[box((x+q,0,1.8),(.05,.1,2.6),'rahmend') for q in(-.65,.65)]
    x=neu('eingang');[box((x+s*1.97,0,2),(.12,.3,4),'rahmend',bev=.1) for s in(-1,1)];box((x,0,2.62),(3.9,.26,.12),'rahmend',bev=.2);box((x,0,3.4),(3.96,.3,1.2),'rahmend',bev=.04);[box((x+s*1.6,0,1.3),(.62,.18,2.6),'rahmend',bev=.05) for s in(-1,1)];[box((x+s*1.6,-.1,1.3),(.4,.02,2.1),'diele2',bev=.1) for s in(-1,1)];[box((x+s*1.6,.1,1.3),(.4,.02,2.1),'diele2',bev=.1) for s in(-1,1)]
    x=neu('markise');[plate([(0,.0),(1.3,-.42),(1.32,-.68),(1.29,-.68),(1.27,-.45),(0,-.04)],.33,('stoffr','weiss')[i%2],(x-1.83+i*.3333,0,0),'x',bev=.004) for i in range(12)]
def extra():
    # kleine Straßendetails; Vorderseite zeigt nach -Y
    x=neu('roller')
    for y in(-.62,.62):ring((x,y,.24),(1,0,0),.19,.06,'gummi',26,10);cyl((x-.05,y,.24),(x+.05,y,.24),.12,'chrom',18)
    plate([(-.55,.3),(-.1,.22),(.25,.22),(.3,.3),(.28,.36),(-.05,.34),(-.2,.62),(-.75,.72),(-.82,.5)],.3,'tuerkis',(x,0,0),'x',bev=.06,segm=3);plate([(-.78,.72),(-.15,.66),(-.1,.72),(-.2,.8),(-.75,.82)],.26,'leder',(x,0,0),'x',bev=.03,segm=3);plate([(.26,.3),(.34,.3),(.5,.95),(.42,.97)],.36,'tuerkis',(x,0,0),'x',bev=.03,segm=3)
    tube([(x,-.62,.24),(x,-.52,.6),(x,-.42,1.02)],.03,'chrom',10);tube([(x-.32,-.34,1.05),(x-.1,-.42,1.04),(x+.1,-.42,1.04),(x+.32,-.34,1.05)],.02,'chrom',8);[cyl((x+a*.24,-.36,1.05),(x+a*.36,-.33,1.05),.026,'gummi',10) for a in(-1,1)];lathe((x,-.44,.92),(x,-.56,.92),[(0,.05),(.6,.085),(1,.085)],'tuerkis',18);cyl((x,-.55,.92),(x,-.565,.92),.075,'neonw',18);[tube([(x+a*.2,-.36,1.05),(x+a*.27,-.38,1.24)],.008,'chrom',6) for a in(-1,1)];[sph((x+a*.27,-.38,1.27),.055,'schwarz',10,(1,.3,.8)) for a in(-1,1)];box((x,.8,.6),(.14,.04,.06),'neonr',bev=.2);cyl((x+.17,.2,.2),(x+.17,.75,.24),.04,'chrom',12)
    x=neu('fahrrad')
    for y in(-.52,.52):ring((x,y,.34),(1,0,0),.32,.018,'gummi',32,6);ring((x,y,.34),(1,0,0),.3,.01,'chrom',28,5);[tube([(x,y,.34),(x,y+.3*math.cos(a),.34+.3*math.sin(a))],.003,'chrom',4,2) for a in[i*.449 for i in range(14)]];cyl((x-.04,y,.34),(x+.04,y,.34),.02,'chrom')
    [tube(p,.017,'rot',8,2) for p in([(x,.52,.34),(x,.1,.3)],[(x,.52,.34),(x,.18,.78)],[(x,.1,.3),(x,.2,.86)],[(x,.1,.3),(x,-.36,.7)],[(x,.18,.78),(x,-.34,.8)],[(x,-.52,.34),(x,-.33,.92)])];plate([(-.32,.88),(-.05,.87),(-.1,.92),(-.3,.94)],.14,'leder',(x,0,0),'x',bev=.02);tube([(x-.26,-.22,.98),(x-.05,-.36,.97),(x+.05,-.36,.97),(x+.26,-.22,.98)],.013,'chrom',8);cyl((x-.03,.1,.3),(x-.05,.1,.3),.09,'chrom',20);[box((x+a*.1,.1+a*.12,.3+a*.1),(.09,.05,.02),'schwarz') for a in(-1,1)];box((x,-.62,.8),(.32,.26,.2),'stahl',bev=.1);box((x,-.62,.82),(.28,.22,.18),'schwarz',bev=.1)
    x=neu('muellsack')
    for i,(a,b,r) in enumerate(((-.35,0,.33),(.3,.1,.36),(0,-.3,.28),(.02,.05,.3))):z=r*.75+(.42 if i==3 else 0);sph((x+a,b,z),r,'gummi' if i!=2 else 'blau',14,(1,.95,.82));lathe((x+a,b,z+r*.74),(x+a+.03,b,z+r*1.12),[(0,.09),(.35,.03),(1,.1)],'gummi' if i!=2 else 'blau',10)
    box((x+.62,-.32,.16),(.42,.34,.32),'diele',(0,0,.4),.05);box((x-.72,-.25,.02),(.4,.3,.02),'weiss',(0,0,.7),.05)
    x=neu('zeitung')
    for i,m in enumerate(('rot','blau','gelbp')):q=x-.55+i*.55;box((q,0,.75),(.5,.42,.95),m,bev=.08);box((q,-.215,.92),(.38,.015,.42),'glasd',bev=.05);box((q,-.225,.93),(.3,.006,.3),'weiss',bev=0);box((q,-.23,1.0),(.26,.004,.05),'schwarz',bev=0);box((q,-.23,.88),(.24,.004,.14),'stahl',bev=0);tube([(q-.15,-.22,.66),(q-.15,-.27,.64),(q+.15,-.27,.64),(q+.15,-.22,.66)],.012,'chrom',6);[box((q+a*.18,b*.14,.14),(.04,.04,.28),'rahmend') for a in(-1,1) for b in(-1,1)]
    x=neu('telefon');[box((x+a*.44,b*.44,1.15),(.07,.07,2.3),'rot',bev=.2) for a in(-1,1) for b in(-1,1)];box((x,0,2.35),(1.02,1.02,.14),'rot',bev=.15);lathe((x,0,2.42),(x,0,2.56),[(0,.5),(1,.2)],'rot',24);[box((x+a,b,2.2),(.8 if b else .03,.8 if a else .03,.16),'neonw',bev=.05) for a,b in((.47,0),(-.47,0),(0,-.47))];[box((x+a*.46,0,1.15),(.012,.82,1.8),'glash',bev=0) for a in(-1,1)];[box((x+a*.46,0,z),(.03,.84,.035),'rot') for a in(-1,1) for z in(.3,.7,1.1,1.5,1.9)];box((x,.44,1.15),(.84,.04,2.1),'rot',bev=.05);box((x,.36,1.35),(.42,.14,.6),'schwarz',bev=.1);box((x+.06,.28,1.45),(.2,.02,.24),'chrom',bev=.1);tube([(x-.13,.27,1.55),(x-.16,.2,1.45),(x-.13,.27,1.3)],.03,'schwarz',10);box((x,0,.05),(1.0,1.0,.1),'beton',bev=.1);tube([(x-.13,.27,1.3),(x-.18,.2,1.0),(x-.05,.28,1.1)],.008,'chrom',6)
    x=neu('saeule');lathe((x,0,0),(x,0,3.3),[(0,.75),(.04,.75),(.06,.68),(.82,.68),(.84,.78),(.88,.8),(.9,.7),(.97,.35),(1,.06)],'gruenp',36);sph((x,0,3.34),.09,'gelbp',12)
    for i,m in enumerate(('rot','weiss','blau','gelbp','pinkp','tuerkis')):
        for j in(0,1):a=i*1.047+j*.3;z=1.0+j*1.12;c,k=math.cos(a),math.sin(a);mm=('rot','weiss','blau','gelbp','pinkp','tuerkis')[(i+j*2)%6];plate([(-.3,-.48),(.3,-.48),(.3,.48),(-.3,.48)],.02,mm,(x+c*.7,k*.7,z+.05),'x',(0,0,a),.003);box((x+c*.715,k*.715,z+.32),(.012,.42,.1),'schwarz' if mm!='blau' else 'weiss',(0,0,a),0);box((x+c*.715,k*.715,z-.02),(.012,.34,.34),('orangep','lila','gelbp')[(i+j)%3],(0,0,a+.0),.3);box((x+c*.715,k*.715,z-.32),(.012,.46,.05),'schwarz' if mm!='blau' else 'weiss',(0,0,a),0)
    ring((x,0,2.72),(0,0,1),.79,.03,'neonw',36,8)
    x=neu('kuebel');lathe((x,0,0),(x,0,.62),[(0,.36),(.1,.42),(.85,.55),(.88,.6),(1,.6),(1,.5),(.9,.48)],'stein',26,cap=False);cyl((x,0,.5),(x,0,.55),.5,'rinde2',22);[sph((x+.3*math.cos(i*1.3)*(1 if i%3 else .3),.3*math.sin(i*1.3)*(1 if i%3 else .3),.68+(i%3)*.07),.17,'gruenp',9) for i in range(11)];[sph((x+.42*math.cos(i*.7)*(.5+.5*(i%2)),.42*math.sin(i*.7)*(.5+.5*(i%2)),.84+(i%3)*.05),.06,('pinkp','gelbp','weiss','rot')[i%4],8) for i in range(18)]
    x=neu('parkuhr');lathe((x,0,0),(x,0,1.1),[(0,.1),(.03,.1),(.05,.035),(1,.035)],'stahl',14);plate([(-.12,1.08),(.12,1.08),(.16,1.3),(.13,1.48),(0,1.55),(-.13,1.48),(-.16,1.3)],.16,'rahmend',(x,0,0),'y',bev=.02,segm=3);box((x,-.085,1.38),(.18,.01,.12),'neong',bev=.05);box((x,-.085,1.2),(.1,.012,.08),'chrom',bev=.1)
    x=neu('schuessel');cyl((x,0,0),(x,0,1.1),.05,'stahl');box((x,0,.04),(.7,.7,.08),'beton',bev=.1);lathe((x,.02,1.2),(x,-.35,1.45),[(0,.08),(.15,.4),(.45,.66),(1,.85),(.9,.83),(.4,.6),(.1,.35)],'weiss',34,cap=False);tube([(x,-.1,.75),(x,-.7,1.35),(x,-.72,1.68)],.02,'stahl',6,2);cyl((x,-.7,1.66),(x,-.6,1.6),.07,'schwarz',14)
    x=neu('antenne');[tube([(x+.55*math.cos(a),.55*math.sin(a),0),(x+.09*math.cos(a),.09*math.sin(a),7)],.035,'rot',6,2) for a in(0,2.094,4.189)]
    for i in range(12):
        z=.3+i*.55;r=.55-.46*z/7
        for a in(0,2.094,4.189):A=(x+r*math.cos(a),r*math.sin(a),z);r2=.55-.46*(z+.55)/7;tube([A,(x+r2*math.cos(a+2.094),r2*math.sin(a+2.094),z+.55)],.014,'weiss' if i%2 else 'rot',5,1);tube([A,(x+r*math.cos(a+2.094),r*math.sin(a+2.094),z)],.014,'weiss' if i%2 else 'rot',5,1)
    cyl((x,0,7),(x,0,8.6),.03,'stahl');sph((x,0,8.65),.11,'neonr',12);[lathe((x+.16*math.cos(a),.16*math.sin(a),5.2+a*.3),(x+.34*math.cos(a),.34*math.sin(a),5.2+a*.3),[(0,.12),(.3,.28),(1,.3)],'weiss',18) for a in(.5,2.6,4.7)]
    x=neu('imbiss');box((x,0,1.35),(3.6,1.8,1.9),'orangep',bev=.05);box((x,0,.55),(3.62,1.82,.3),'weiss',bev=.05);box((x,-.8,1.6),(2.6,.3,.95),'schwarz',bev=.02);box((x,-.72,1.62),(2.5,.2,.85),'warm',bev=0);[box((x-1+i*.5,-.86,1.4),(.2,.12,.3),('rot','gelbp','weiss','gruenp','rot')[i],bev=.1) for i in range(5)];box((x,-1.05,1.13),(2.7,.42,.06),'chrom',bev=.1);[plate([(0,0),(.95,-.3),(.95,-.42),(0,-.05)],.27,('rot','weiss')[i%2],(x-1.215+i*.27,-.88,2.15),'x',bev=.004) for i in range(10)]
    [ring((x+a*1.05,b*.86,.3),(1,0,0),.22,.08,'gummi',22,8) for a in(-1,1) for b in(-1,1)];box((x,0,2.36),(3.2,1.4,.1),'stahl',bev=.1);tube([(x-.75,0,2.75),(x-.4,-.04,2.62),(x+.4,-.04,2.62),(x+.75,0,2.75)],.2,'brot',14,5);tube([(x-.92,0,2.9),(x-.4,0,2.74),(x+.4,0,2.74),(x+.92,0,2.9)],.13,'rot',12,5);tube([(x-.7+i*.14,(.05 if i%2 else -.05),2.93-.09*math.cos((i-5)*.32)) for i in range(11)],.025,'gelbp',6,2);[box((x+s*1.2,-.0,2.5),(.05,1.2,.25),'neonr',bev=.1) for s in(-1,1)]
    x=neu('stromkasten');box((x,0,.62),(1.1,.42,1.2),'gruend',bev=.05);box((x,0,1.24),(1.18,.5,.06),'gruend',bev=.2);[box((x+s*.27,-.215,.66),(.5,.012,1.02),'gruend',bev=.1) for s in(-1,1)];[box((x+s*.27,-.224,.3+i*.05),(.34,.01,.02),'schwarz') for s in(-1,1) for i in range(4)];plate([(-.1,0),(.1,0),(0,.18)],.01,'gelbp',(x+.27,-.226,.85),'y',bev=.002);box((x-.3,-.226,.85),(.3,.006,.22),'weiss',(0,.1,0),0);box((x-.3,-.23,.87),(.2,.004,.08),'pinkp',(0,.1,0),0);box((x,0,.02),(1.2,.5,.05),'beton')
    x=neu('schild');cyl((x,0,0),(x,0,2.7),.035,'stahl');lathe((x,-.03,2.35),(x,-.055,2.35),[(0,.33),(1,.33)],'weiss',30);lathe((x,-.056,2.35),(x,-.062,2.35),[(0,.32),(1,.32)],'rot',30);box((x,-.066,2.35),(.46,.012,.11),'weiss',bev=.05);box((x,-.045,1.85),(.5,.02,.24),'blau',bev=.1);plate([(-.12,-.02),(.04,-.02),(.04,-.07),(.14,0),(.04,.07),(.04,.02),(-.12,.02)],.006,'weiss',(x,-.06,1.85),'y',bev=.001)
    x=neu('paletten');[(box((x,-.36+b*.18,.03+z*.15),(1.2,.13,.03),'diele'),box((x,-.36+b*.18,.14+z*.15),(1.2,.13,.03),'diele2')) for z in range(4) for b in range(5)];[box((x+a*.52,0,.085+z*.15),(.12,.8,.08),'diele') for z in range(4) for a in(-1,0,1)];box((x-.22,.02,.88),(.6,.6,.52),'diele',(0,0,.1),.03);box((x-.22,.02,.88),(.61,.08,.53),'gelbp',(0,0,.1),.02);box((x+.36,-.05,.78),(.4,.46,.32),'diele',(0,0,-.2),.03)
    x=neu('werbung');[tube([(x+a*2.6,b*.8,0),(x+a*2.6,0,3.0)],.07,'stahl',8,1) for a in(-1,0,1) for b in(-1,1)];box((x,-.1,3.2),(7.2,.3,3.6),'rahmend',bev=.05);box((x,-.27,3.2),(6.9,.04,3.3),'schwarz',bev=0);[box((x+a*2.4,-.95,5.2),(.35,.2,.12),'neonw',bev=.1) for a in(-1,0,1)];[tube([(x+a*2.4,-.2,5.0),(x+a*2.4,-.9,5.25)],.025,'stahl',6,1) for a in(-1,0,1)];box((x,-.6,1.2),(7.2,.7,.06),'stahl',bev=.1);tube([(x-3.6,-.95,1.9),(x+3.6,-.95,1.9)],.02,'stahl',6,1);[tube([(x-3.6+i*.9,-.95,1.2),(x-3.6+i*.9,-.95,1.9)],.02,'stahl',6,1) for i in range(9)]
    x=neu('drohne');sph((x,0,0),.5,'weiss',22,(1,1.5,.45));sph((x,-.45,.06),.3,'glasd',16,(1,1,.6));box((x,.3,.2),(.5,.5,.1),'rot',bev=.2)
    for a in(-1,1):
        for b in(-1,1):q=(x+a*.95,b*.85,.12);tube([(x+a*.3,b*.4,.05),q],.05,'rahmend',8,2);ring(q,(0,0,1),.42,.045,'rahmend',28,8);lathe((q[0],q[1],.06),(q[0],q[1],.2),[(0,.08),(1,.06)],'stahl',12);[box((q[0],q[1],.17),(.74,.05,.012),'schwarz',(0,0,w),.1) for w in(.4,1.97)];ring((q[0],q[1],.05),(0,0,1),.4,.014,'neonb' if a<0 else 'neonr',26,6)
    cyl((x,-.35,-.2),(x,-.42,-.3),.1,'neonw',16);[tube([(x+a*.3,-.4,-.15),(x+a*.38,-.4,-.42),(x+a*.38,.4,-.42),(x+a*.3,.4,-.15)],.022,'rahmend',6,2) for a in(-1,1)]
    x=neu('patronen');box((x,0,.13),(.5,.3,.24),'gruenp',bev=.08);box((x,0,.255),(.52,.32,.03),'gruenp',bev=.2);box((x,-.155,.13),(.3,.01,.1),'gelbp',bev=0);[lathe((x-.18+i*.06,.02+(i%2)*.05,.27),(x-.18+i*.06,.02+(i%2)*.05,.45),[(0,.022),(.55,.022),(.6,.017),(.8,.013),(1,.002)],'kupfer' if i%2 else 'messing',12) for i in range(7)]
def gruen():
    PAL.update({k:dict(sc=1,r=.8,m=0,wear=0,scr=0,dirt=.3,noise=.6,**v) for k,v in dict(blatt1=dict(c=(.07,.17,.03)),blatt2=dict(c=(.11,.23,.04)),blatt3=dict(c=(.17,.26,.05)),rinde=dict(c=(.1,.065,.04)),gras=dict(c=(.09,.19,.04))).items()})
    def laub(x,cl,n,g):
        for t in range(3):
            vs=[];fs=[]
            for i in range(n//3):
                c=V(cl[rng.randrange(len(cl))]);d=V((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1))).normalized()*c[3] if 0 else None
                x0,y0,z0,r=cl[rng.randrange(len(cl))];d=V((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1))).normalized();p=V((x+x0,y0,z0))+d*r*rng.uniform(.65,1.05)
                a=(d+V((rng.uniform(-.7,.7),rng.uniform(-.7,.7),rng.uniform(-.2,.9)))).normalized();u=a.orthogonal().normalized();w=a.cross(u);q=rng.uniform(0,6);u,w=u*math.cos(q)+w*math.sin(q),w*math.cos(q)-u*math.sin(q);h=g*rng.uniform(.7,1.3);k=len(vs);vs+=[p-u*h,p-w*h*.55+a*h*.15,p+u*h,p+w*h*.55+a*h*.15];fs.append((k,k+1,k+2,k+3))
            me=bpy.data.meshes.new('l');me.from_pydata(vs,[],fs);link(me,'blatt%d'%(t+1),smooth=False)
    x=neu('baum');tube([(x,0,0),(x+.05,0,1.2),(x-.05,.05,2.4),(x,.1,3.6)],[.2,.13,.11,.06],'rinde',10,4);cl=[(0,0,4.2,1.25),(.9,.3,3.7,.9),(-.8,.4,3.8,.95),(.1,-.9,3.6,.9),(.2,.9,4.1,.9),(-.2,0,5.1,.85)];[tube([(x,0.05,2.3),(x+a[0]*.5,a[1]*.5,(a[2]+2.4)/2),(x+a[0],a[1],a[2])],[.07,.05,.02],'rinde',7,3) for a in cl];laub(x,cl,1500,.2)
    x=neu('busch');cl=[(-.5,0,.4,.42),(0,.05,.5,.5),(.5,0,.4,.42)];laub(x,cl,600,.12);box((x,0,.12),(1.7,.6,.24),'stein',bev=.1)
    x=neu('gras');laub(x,[(0,0,.0,.12)],3,.01);
    for i in range(70):a,b=rng.uniform(-.8,.8),rng.uniform(-.8,.8);h=rng.uniform(.1,.28);q=rng.uniform(0,3);plate([(-.012,0),(.012,0),(rng.uniform(-.06,.06),h)],.003,'gras',(x+a,b,0),'y',(0,0,q),.0005)
def paneel_(x):box((x,-.355,.5),(.7,.02,.8),'diele',bev=.15)
if __name__=='__main__':
    a=sys.argv[1]
    if a in KA:kachel(a)
    else:
        reset();pal();kitn={'strasse':strasse,'innen':innen,'gruen':gruen,'extra':extra}[a];PAL['park_']=PAL['rahmend'];kitn();join_segs();print('Roh',tris(),{n:len(segs[n]['ob'].data.polygons) for n in order})
        for n in order:
            o=segs[n]['ob'];c=len(o.data.polygons);z=dict(regal=2600,buecher=2600,kleider=2200,baum=4000,busch=1400,gras=900,waffenwand=2400,kuehl=2200,sender=5200,brunnen=2500,roller=2600,fahrrad=2600,imbiss=2600,drohne=2400,saeule=2000,antenne=1500,kuebel=2000,telefon=2000,feuertreppe=1600,balkon=1200,laterne=900,ampel=1300).get(n,1500)
            if c>z:m=o.modifiers.new('d','DECIMATE');m.ratio=z/c;apply(o);o.data.set_sharp_from_angle(angle=math.radians(40))
        print('Fertig',tris())
        if sys.argv[2]=='pre':
            for i,n in enumerate(order):o=segs[n]['ob'];o.location=(-segs[n]['p'].x+(i%9)*3.6,(i//9)*5.5,0)
            preview(f'{TMP}/{a}.png',(14,-24,13),(14,3,1.2),(1800,760),32,10,.7)
        else:bake('st_'+a,1024 if a=='gruen' else 2048,512 if a=='gruen' else 1024);export('st_'+a)
