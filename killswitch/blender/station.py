# Station: kachelbare Wand-, Boden- und Deckenplatten (4x4 m, senkrecht gerendert) und Requisiten
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def pal():
    PAL.clear();b=dict(sc=.55)
    PAL.update({k:{**b,**v} for k,v in dict(wand=dict(c=(.17,.19,.22),r=.5,m=.75,wear=1,dirt=.75,noise=.4),wand2=dict(c=(.1,.115,.135),r=.45,m=.85,wear=1,dirt=.7),tief=dict(c=(.025,.027,.03),r=.6,m=.8,wear=.6,dirt=.6),stahl=dict(c=(.33,.34,.37),r=.32,m=1,wear=.7,dirt=.7),gelb=dict(c=(.55,.3,.02),r=.5,m=.2,wear=1,wc=(.3,.3,.3),dirt=.8),schwarz=dict(c=(.02,.02,.022),r=.6,m=.2,wear=.8,wc=(.2,.2,.2),dirt=.5),rost=dict(c=(.25,.085,.03),r=.7,m=.5,wear=.8,noise=1),kupfer=dict(c=(.42,.16,.07),r=.35,m=1),bolt=dict(c=(.3,.31,.33),r=.35,m=1),gummi=dict(c=(.02,.02,.022),r=.8,m=0,wear=0,scr=0),
     boden=dict(c=(.1,.105,.115),r=.38,m=.85,wear=1,dirt=.8,noise=.4),glow=dict(g=(1,1,1)),rot=dict(c=(.38,.03,.015),r=.45,m=.4,wear=1,dirt=.8),gruen=dict(c=(.07,.12,.055),r=.5,m=.3,wear=1,dirt=.8),holz=dict(c=(.2,.13,.06),r=.7,m=0,wear=.8,wc=(.4,.32,.2),dirt=.7),weiss=dict(c=(.6,.62,.64),r=.4,m=.1,wear=.9,wc=(.3,.32,.34),dirt=.5),bild=dict(g=(.1,.75,1)),lampe=dict(g=(1,.05,.02)),orange=dict(g=(1,.42,.03)),gruenl=dict(g=(.1,1,.3))).items()})
P=lambda pts,w,m,x,y,z,bev=.012:plate(pts,w,m,(x,y,z),'z',bev=bev)
def paneel(x,y,w,h,m='wand',z=.05,c=.12,t=.1,bolts=True,bev=.016):
    a,b=w/2,h/2;P([(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)],t,m,x,y,z,bev)
    if bolts:
        for i in(-1,1):
            for j in(-1,1):bolt((x+i*(a-c*.75),y+j*(b-c*.75),z+t/2),(0,0,1),.022)
def rohr(pts,r,m):tube(pts,r,m,14,8)
def flansch(p,d,r,m='stahl'):p=V(p);d=V(d).normalized();lathe(p-d*.035,p+d*.035,[(0,r*1.25),(.1,r*1.5),(.9,r*1.5),(1,r*1.25)],m,20)
def warn(x,y,w,h,z):
    n=int(w/.12);box((x,y,z),(w,h,.03),'gelb',bev=.2)
    for i in range(n):P([(-.03-.04,-h/2),(.03-.04,-h/2),(.03+.04,h/2),(-.03+.04,h/2)],.012,'schwarz',x-w/2+.09+i*(w-.12)/max(1,n-1),y,z+.014,.002)
def grund(m='tief'):box((0,0,-.1),(4.4,4.4,.1),m,bev=0)
def wand1():
    grund();paneel(-1,.72,1.9,1.9,z=.05);paneel(1,.95,1.9,1.44,z=.05);paneel(1,-.06,1.9,.5,'wand2',.04,.08);paneel(0,-1.35,3.92,1.0,'wand2',.05,.14);box((0,1.86,.06),(4.3,.26,.14),'wand2',bev=.15)
    paneel(-1,.95,1.3,1.0,'wand2',.1,.1,.06);[box((-1,.66+i*.115,.14),(1.05,.05,.05),'tief',(.5,0,0),.2) for i in range(6)]
    box((0,-.55,.02),(4.3,.13,.06),'tief',bev=.2);box((0,-.55,.05),(4.3,.045,.03),'glow',bev=.2);[box((x,-.55,.07),(.12,.17,.08),'stahl',bev=.2) for x in(-1.9,-.95,0,.95,1.9)]
    warn(-1.2,-1.35,.95,.3,.11);paneel(.9,-1.35,1.5,.6,'wand',.11,.08,.05);[bolt((.9+x,-1.35,.135),(0,0,1),.03) for x in(-.55,0,.55)]
    box((1.35,1.1,.12),(.5,.62,.06),'schwarz',bev=.15);[box((1.24,1.3-i*.12,.155),(.16,.04,.02),'glow' if i%2 else 'stahl',bev=.2) for i in range(4)];[lathe((1.47,1.25-i*.17,.14),(1.47,1.25-i*.17,.19),[(0,.045),(.6,.045),(1,.03)],'rot' if i==2 else 'stahl',14) for i in range(3)];paneel(.55,1.12,.75,.75,'wand2',.1,.06,.05)
    rohr([(1.35,.8,.12),(1.35,.5,.13),(1.1,.22,.13),(.4,.2,.13),(-.02,.2,.1)],.03,'gummi');rohr([(1.45,.8,.12),(1.46,.45,.13),(1.2,.1,.13),(.4,.08,.13),(-.02,.08,.1)],.024,'kupfer')
    box((-2,.7,.09),(.14,2.6,.16),'stahl',bev=.2);box((2,.7,.09),(.14,2.6,.16),'stahl',bev=.2);[bolt((s*1.965,y,.17),(0,0,1),.025) for s in(-1,1) for y in(-.4,.2,.8,1.4)]
def wand2():
    grund();paneel(0,-1.5,3.95,.86,'wand2',.05,.1);warn(0,-1.12,3.9,.12,.1);box((0,1.86,.06),(4.3,.26,.14),'wand2',bev=.15);box((0,-.55,.02),(4.3,.13,.06),'tief',bev=.2);box((0,-.55,.05),(4.3,.045,.03),'glow',bev=.2)
    [paneel(x,.62,.5,2.1,'wand',.04,.08,.08) for x in(-1.72,1.72)]
    for i,(x,r,m) in enumerate(((-1.15,.13,'stahl'),(-.8,.09,'rost'),(-.55,.06,'kupfer'),(-.38,.06,'kupfer'))):rohr([(x,-.4,.02+r),(x,.6,.02+r),(x,1.75,.02+r)],r,m);[flansch((x,y,.02+r),(0,1,0),r) for y in(-.2,.5+i*.12,1.4)]
    ring((-1.15,.15,.33),(0,0,1),.17,.022,'rot',26);cyl((-1.15,.15,.1),(-1.15,.15,.34),.03,'stahl');[box((-1.15,.15,.33),(.32,.025,.02),'rot',(0,0,a)) for a in(0,1.05,2.1)]
    # Schaltschrank
    paneel(.62,.62,1.5,2.05,'wand2',.08,.08,.16);box((.3,.98,.17),(.62,.95,.05),'schwarz',bev=.1);[box((.3,1.33-i*.115,.2),(.52,.07,.03),'stahl',bev=.2) for i in range(7)];[box((.12+(i%5)*.07,1.33-(i//5)*.115,.218),(.03,.022,.012),'glow' if (i*7)%3==0 else 'rot',bev=.2) for i in range(35)]
    lathe((1.03,1.2,.16),(1.03,1.2,.22),[(0,.17),(.4,.18),(1,.15)],'stahl',28);lathe((1.03,1.2,.2),(1.03,1.2,.226),[(0,.13),(1,.13)],'weiss',26);box((1.03,1.24,.232),(.014,.12,.01),'rot',(0,0,.6));lathe((1.03,.78,.16),(1.03,.78,.21),[(0,.12),(.4,.13),(1,.1)],'stahl',24);cyl((1.03,.78,.2),(1.03,.78,.215),.09,'weiss',22);box((1.03,.8,.22),(.012,.08,.01),'rot',(0,0,-.7))
    for i in range(6):rohr([(.1+i*.16,.4,.16),(.1+i*.16,.2,.22),(.16+i*.13,-.05,.2),(.2+i*.12,-.42,.06)],.026,('gummi','rot','gummi','kupfer','gummi','gelb')[i])
    paneel(.62,.16,1.3,.12,'stahl',.2,.02,.05,False)
def boden():
    grund()
    for x in(-1,1):
        for y in(-1,1):
            paneel(x,y,1.95,1.95,'boden',.0,.1,.08)
            if x*y>0:
                for i in range(12):
                    for j in range(12):
                        a=(i+j)%2;P([(-.05,0),(0,.012),(.05,0),(0,-.012)],.012,'boden',x-.72+i*.131,y-.72+j*.131,.043,.003);segs[cur[0]]['o'][-1].data.transform(Matrix.Translation((x-.72+i*.131,y-.72+j*.131,0))@Matrix.Rotation(.785 if a else -.785,4,'Z')@Matrix.Translation((-(x-.72+i*.131),-(y-.72+j*.131),0)))
            else:
                box((x,y,.045),(1.45,1.45,.03),'tief',bev=.1);[box((x,y-.66+i*.12,.06),(1.42,.035,.05),'stahl',bev=.15) for i in range(12)];[box((x-.6+i*.4,y,.05),(.03,1.42,.04),'stahl',bev=.15) for i in range(4)]
def decke():
    grund();[box((0,y,.12),(4.3,.24,.26),'wand2',bev=.12) for y in(-1.88,1.88)];[box((x,0,.08),(.2,4,.2),'wand2',bev=.12) for x in(-1.9,1.9)]
    paneel(-.95,.0,1.6,3.3,'wand2',.02,.1,.08);[box((-.95,-1.35+i*.3,.08),(1.2,.09,.05),'tief',(.4,0,0),.2) for i in range(10)];paneel(1.45,.9,.6,1.4,'wand2',.02,.06,.08);paneel(1.45,-.9,.6,1.4,'wand2',.02,.06,.08)
    for x,r,m in((.15,.12,'stahl'),(.45,.08,'rost'),(.66,.05,'kupfer'),(.8,.05,'gummi'),(.92,.035,'rot')):rohr([(x,-2.2,.05+r),(x,0,.05+r),(x,2.2,.05+r)],r,m);[flansch((x,y,.05+r),(0,1,0),r) for y in(-1.2,.7)];[box((x,y,.05+r),(r*2.6,.05,r*2.5),'stahl',bev=.2) for y in(-.4,1.3)]
def kachel(f,name,emi=False,res=1024):
    from PIL import Image
    reset();pal();seg('k',(0,0,0));f();n=0;sc=bpy.context.scene;c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=4;o=bpy.data.objects.new('c',c);o.location=(0,0,5);sc.collection.objects.link(o);sc.camera=o;sc.render.resolution_x=sc.render.resolution_y=res;sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.cycles.pixel_filter_type='GAUSSIAN';sc.cycles.filter_width=1.0;sc.view_settings.view_transform='Standard';w=bpy.data.worlds.new('w');sc.world=w;sc.cycles.max_bounces=1
    for p in ['col','orm','nrm']+(['emi'] if emi else []):
        setpass(p);sc.view_settings.view_transform='Standard' if p in('col','emi') else 'Raw';q=os.path.join(TMP,f'{name}_{p}.png');sc.render.filepath=q;bpy.ops.render.render(write_still=True);im=Image.open(q).convert('RGB');im=im.resize((512,512)) if p=='emi' else im;im.save(os.path.join(OUT,f'{name}_{p}.webp'),quality=dict(col=80,orm=72,nrm=78,emi=80)[p],method=6)
    print(name,'fertig')
def requisiten():
    X=[0]
    def neu(n):X[0]+=6;seg(n,(X[0],0,0));return X[0]
    x=neu('kiste');box((x,0,.5),(.96,.96,.94),'gruen',bev=.05);[box((x+a*.45,b*.45,.5),(.14,.14,1),'stahl',bev=.15) for a in(-1,1) for b in(-1,1)];[box((x,b*.47,z),(.8,.07,.1),'stahl',bev=.2) for b in(-1,1) for z in(.1,.9)];[box((x+a*.47,0,z),(.07,.8,.1),'stahl',bev=.2) for a in(-1,1) for z in(.1,.9)]
    for s in(-1,1):box((x,s*.485,.5),(.5,.02,.34),'schwarz',bev=.2);box((x-.1,s*.497,.55),(.24,.01,.05),'orange',bev=0);tube([(x+s*.5,-.13,.55),(x+s*.56,-.1,.55),(x+s*.56,.1,.55),(x+s*.5,.13,.55)],.016,'schwarz',8);[bolt((x+a*.45,s*.52,z),(0,s,0),.018) for a in(-1,1) for z in(.12,.88)]
    x=neu('fass');lathe((x,0,0),(x,0,1.1),[(0,.33),(.02,.36),(.3,.355),(.32,.385),(.35,.385),(.37,.355),(.63,.355),(.65,.385),(.68,.385),(.7,.355),(.97,.36),(1,.35),(1,.32),(.97,.31)],'rot',32);cyl((x+.15,.1,1.07),(x+.15,.1,1.11),.05,'stahl');lathe((x,0,.44),(x,0,.56),[(0,.358),(.1,.362),(.9,.362),(1,.358)],'gelb',32);[box((x+.363*math.cos(a),.363*math.sin(a),.5),(.012,.06,.11),'schwarz',(0,.0,a)) for a in [i*math.pi/6 for i in range(12)]];ring((x,0,1.0),(0,0,1),.358,.008,'orange',32,6);cyl((x-.12,-.08,1.07),(x-.12,-.08,1.15),.03,'stahl')
    x=neu('server');box((x,0,1.05),(.9,.6,2.1),'schwarz',bev=.05);box((x,-.29,1.05),(.8,.06,1.95),'tief',bev=.1)
    for i in range(12):box((x,-.32,.22+i*.155),(.74,.03,.12),'stahl' if i%4==2 else 'wand2',bev=.15);[box((x-.3+j*.05,-.338,.24+i*.155),(.022,.008,.018),('gruenl','orange','bild')[(i*j+i)%3],bev=0) for j in range(6)];box((x+.18,-.338,.22+i*.155),(.26,.008,.05),'tief',bev=.2)
    [box((x+s*.44,-.3,1.05),(.05,.07,2.05),'stahl',bev=.2) for s in(-1,1)];tube([(x-.2,.1,2.1),(x-.2,.1,2.5),(x-.3,.2,3.0),(x-.3,.25,3.9)],.05,'gummi',10);tube([(x+.2,.1,2.1),(x+.22,.12,2.7),(x+.1,.2,3.2),(x+.1,.25,3.9)],.035,'kupfer',10)
    x=neu('konsole');plate([(.25,0),(.3,.75),(.55,.95),(.5,1.05),(-.2,1.25),(-.3,1.1),(-.3,0)],1.5,'wand2',(x,0,0),bev=.02);[plate([(.24,-.02),(.32,.76),(.58,.95),(.52,1.09),(-.22,1.29),(-.33,1.1),(-.33,-.02)],.07,'stahl',(x+s*.77,0,0),bev=.015) for s in(-1,1)]
    M=lambda u,v,w:(x+u,-.15-v*.96,1.155-v*.27+w)
    for i in range(3):box(M(-.48+i*.48,.18,.02),(.4,.28,.02),'schwarz',(.27,0,0),.2);box(M(-.48+i*.48,.18,.032),(.35,.23,.008),('bild','gruenl','orange')[i],(.27,0,0),0)
    [box(M(-.62+i*.095,.0,.02),(.05,.045,.03),('rot','weiss','gelb','weiss','lampe','weiss','gruenl')[i%7],(.27,0,0),.2) for i in range(14)];box((x,-.29,.4),(1.3,.03,.5),'tief',bev=.1);[box((x,-.31,.22+i*.09),(1.2,.02,.04),'stahl',(.4,0,0),.2) for i in range(5)]
    x=neu('generator');lathe((x,0,.1),(x,0,1.9),[(0,.7),(.03,.78),(.12,.78),(.14,.62),(.3,.6),(.32,.66),(.36,.66),(.38,.6),(.62,.6),(.64,.66),(.68,.66),(.7,.6),(.86,.62),(.88,.78),(.97,.78),(1,.7)],'wand2',40);[lathe((x,0,z),(x,0,z+.3),[(0,.6),(.05,.615),(.95,.615),(1,.6)],'orange',40) for z in(.9,)];[box((x+.67*math.cos(a),.67*math.sin(a),1.0),(.12,.09,1.4),'stahl',(0,0,a),.2) for a in [i*math.pi/4 for i in range(8)]];cyl((x,0,1.85),(x,0,4),.2,'stahl',24);[flansch((x,0,z),(0,0,1),.2) for z in(2.1,2.9,3.7)];[tube([(x+.7*c,.7*s,.4),(x+1.0*c,1.0*s,.2),(x+1.1*c,1.1*s,.0)],.07,'gummi',10) for c,s in((.7,.7),(-.7,.7),(.7,-.7),(-.7,-.7))]
    x=neu('medi');box((x,0,0),(.52,.24,.4),'weiss',bev=.14);box((x,-.125,0),(.26,.012,.08),'lampe',bev=.1);box((x,-.125,0),(.08,.013,.26),'lampe',bev=.1);tube([(x-.12,0,.2),(x-.1,0,.27),(x+.1,0,.27),(x+.12,0,.2)],.02,'schwarz',8);[box((x+s*.2,-.125,.1),(.05,.02,.08),'stahl',bev=.2) for s in(-1,1)];box((x,0,.02),(.53,.25,.02),'schwarz',bev=.2)
    x=neu('muni');box((x,0,0),(.6,.32,.34),'gruen',bev=.06);box((x,0,.15),(.63,.34,.06),'gruen',bev=.2);[cyl((x-.2+i*.08,-.02,.15),(x-.2+i*.08,-.02,.29),.026,'kupfer',12) for i in range(6)];[lathe((x-.2+i*.08,-.02,.29),(x-.2+i*.08,-.02,.36),[(0,.024),(.4,.018),(1,.002)],'stahl',12) for i in range(6)];box((x,-.165,-.02),(.34,.012,.1),'gelb',bev=.1);[box((x+s*.31,0,.02),(.02,.16,.05),'stahl',bev=.2) for s in(-1,1)];[box((x+s*.2,-.17,.12),(.05,.02,.09),'stahl',bev=.2) for s in(-1,1)]
    x=neu('weste');blob([('e',(x,0,.02),(.24,.13,.27)),('c',(x-.15,.0,.2),(x-.17,.02,.32),.06,.05),('c',(x+.15,.0,.2),(x+.17,.02,.32),.06,.05)],[('e',(x,-.02,.36),(.1,.3,.13)),('b',(x,0,-.3),(.8,.5,.12))],'gummi',.009,4,1800);[plate([(s*a,b) for a,b in((.02,.16),(.16,.18),(.2,.06),(.16,-.06),(.02,-.04))],.04,'wand',(x,-.13,.03),'y',(0,0,s*.25),.01) for s in(-1,1)];[box((x,-.14,-.1-i*.055),(.3-i*.02,.05,.045),'wand2',bev=.25) for i in range(3)];box((x,-.165,.09),(.03,.02,.16),'bild',bev=.2)
    x=neu('karte');box((x,0,0),(.34,.02,.22),'schwarz',bev=.3);box((x,-.011,.055),(.3,.006,.05),'glow',bev=0);box((x-.08,-.011,-.03),(.1,.006,.08),'kupfer',bev=0);[box((x+.07,-.011,-.01-i*.025),(.12,.006,.01),'glow',bev=0) for i in range(3)]
    x=neu('torL')
    for s in(-1,1):
        if s>0:x=neu('torR')
        plate([(0,.0),(-s*1.75,.0),(-s*1.75,3.6),(-s*.25,3.6),(0,3.2),(0,2.3),(-s*.25,2.0),(-s*.25,1.4),(0,1.1)][::1],.3,'wand',(x+s*1.75-s*1.75+s*0,0,0),'y',bev=.03);
        for f in(-1,1):
            paneel_=plate([(-s*.45,.3),(-s*1.55,.3),(-s*1.55,1.5),(-s*.6,1.5),(-s*.45,1.3)],.06,'wand2',(x,f*.16,0),'y',bev=.015);plate([(-s*.45,3.3),(-s*1.55,3.3),(-s*1.55,1.75),(-s*.6,1.75),(-s*.45,2.0)],.06,'wand2',(x,f*.16,0),'y',bev=.015);[box((x-s*1.05,f*.2,2.1+i*.16),(.8,.03,.07),'stahl',(f*.4,0,0),.2) for i in range(6)]
            for i in range(7):plate([(0,0),(.1,0),(.2,.2),(.1,.2)],.02,'gelb' if i%2==0 else 'schwarz',(x-s*.55-(.95 if s>0 else 0)+i*.135-(0 if s>0 else 0),f*.2,.65),'y',bev=.003)
            box((x-s*1.65,f*.17,1.8),(.08,.03,2.6),'glow',bev=.2);[bolt((x-s*u,f*.19,v),(0,f,0),.028) for u in(.6,1.45) for v in(.42,1.38,1.87,3.18)]
    x=neu('rahmen');[box((x+s*1.88,0,2),(.26,.7,4),'wand2',bev=.1) for s in(-1,1)];box((x,0,3.82),(3.6,.7,.4),'wand2',bev=.1);[box((x+s*1.74,f*.3,2),(.06,.06,3.4),'gelb',bev=.2) for s in(-1,1) for f in(-1,1)];[box((x,f*.36,3.82),(1.2,.04,.2),'schwarz',bev=.2) for f in(-1,1)];[box((x,f*.385,3.82),(1,.02,.08),'glow',bev=.1) for f in(-1,1)];[box((x+1.88,f*.37,1.4),(.18,.06,.3),'schwarz',bev=.2) for f in(-1,1)];[box((x+1.88,f*.405,1.45),(.12,.01,.1),'glow',bev=0) for f in(-1,1)]
if __name__=='__main__':
    a=sys.argv[1]
    if a in('wand1','wand2','boden','decke'):kachel(globals()[a],a,a[:4]=='wand')
    else:
        reset();pal();requisiten();join_segs();print('Roh',tris());reduce(42000)
        if a=='pre':preview(TMP+'/req.png',(6*6.5,-26,9),(6*6.5,0,1.2),(2000,500),32,12,.6)
        else:bake('requisiten',2048,1024);export('requisiten')
