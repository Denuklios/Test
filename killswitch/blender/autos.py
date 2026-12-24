# Fahrzeuge: Front zeigt nach -Y, Boden z=0. Teile: lack (Farbe im Spiel), glas, karosse (gebacken), rad (Ursprung Radmitte), lenkrad
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from mathutils.bvhtree import BVHTree
def pal():
    PAL.clear();b=dict(sc=1.4);PAL.update({k:{**b,**v} for k,v in dict(lack=dict(c=(.8,.8,.8),r=.3,m=0,wear=0,dirt=0,scr=0),glas=dict(c=(.02,.02,.02),r=.05,m=0,wear=0,dirt=0),plastik=dict(c=(.02,.021,.023),r=.6,m=0,wear=.3,wc=(.12,.12,.12),dirt=.5),gummi=dict(c=(.014,.014,.015),r=.85,m=0,wear=.3,wc=(.05,.05,.05),dirt=.8,dc=(.07,.06,.05),scr=0),chrom=dict(c=(.7,.72,.75),r=.12,m=1,wear=.2,dirt=.35),felge=dict(c=(.62,.63,.66),r=.3,m=.55,wear=.4,dirt=.4),stahl=dict(c=(.25,.25,.27),r=.4,m=1,wear=.6),leder=dict(c=(.05,.035,.028),r=.6,m=0,wear=.4,wc=(.15,.11,.08),dirt=.4),weiss=dict(c=(.75,.76,.78),r=.4,m=0,wear=.2,dirt=.5),licht=dict(g=(1,.93,.8)),rueck=dict(g=(1,.02,.01)),blinker=dict(g=(1,.3,.01)),blau=dict(g=(.03,.15,1)),schild=dict(g=(1,.75,.1)),bild=dict(g=(.1,.5,.8)),spiegel=dict(c=(.8,.8,.82),r=.05,m=1,wear=0,dirt=.1,scr=0),rot=dict(c=(.4,.02,.015),r=.35,m=.2),bolt=dict(c=(.3,.3,.32),r=.3,m=1)).items()})
T=dict(
 limo=dict(L=4.6,W=.92,stat=[(-2.3,.60,.80),(-2.16,.70,.88),(-1.4,.84,.92),(-.75,.93,.92),(.3,.95,.93),(1.3,.97,.92),(1.95,.98,.88),(2.2,.95,.84),(2.3,.82,.78)],ax=(-1.42,1.38),r=.335,gh=(-.82,-.12,1.0,1.72),ro=1.43,wb=.80,wt=.60,b=.42),
 sport=dict(L=4.4,W=.97,stat=[(-2.2,.46,.80),(-2.05,.62,.92),(-1.35,.86,.97),(-.6,.88,.94),(.3,.88,.94),(1.2,.92,.98),(1.8,.95,.96),(2.1,.92,.9),(2.2,.78,.84)],ax=(-1.35,1.32),r=.33,gh=(-.72,.05,.7,1.72),ro=1.2,wb=.80,wt=.55,b=.62),
 gelaende=dict(L=4.7,W=.98,stat=[(-2.35,.72,.88),(-2.25,.98,.95),(-1.4,1.08,.98),(-.8,1.12,.98),(.3,1.13,.98),(1.4,1.13,.98),(2.1,1.12,.96),(2.28,1.1,.94),(2.35,.9,.9)],ax=(-1.45,1.42),r=.41,gh=(-.85,-.32,1.95,2.24),ro=1.83,wb=.88,wt=.74,b=.3),
 transporter=dict(L=5.2,W=1.0,stat=[(-2.6,.62,.90),(-2.5,.9,.97),(-2.0,1.12,1.0),(-1.6,1.22,1.0),(-.4,1.25,1.0),(1,1.25,1.0),(2.4,1.25,1.0),(2.55,1.24,.99),(2.6,1.1,.96)],ax=(-1.7,1.6),r=.36,gh=(-1.98,-1.32,2.5,2.57),ro=2.25,wb=.95,wt=.86,b=-.45))
def rad(r):
    w=.115;lathe((-w,0,0),(w,0,0),[(0,r*.66),(.0,r*.9),(.06,r*.97),(.14,r),(.3,r),(.32,r*.975),(.36,r*.975),(.38,r),(.62,r),(.64,r*.975),(.68,r*.975),(.7,r),(.86,r),(.94,r*.97),(1,r*.9),(1,r*.66)],'gummi',40)
    for i in range(36):a=i*math.pi/18;box((w*.72,(r-.004)*math.cos(a),(r-.004)*math.sin(a)),(.05,.012,.012),'gummi',(a,0,.3),0)
    for s in(-1,):
        lathe((-w*1.02,0,0),(w*.8,0,0),[(0,r*.7),(.04,r*.68),(.1,r*.63),(.8,r*.62),(1,r*.6)],'felge',36,cap=False);cyl((.02,0,0),(.05,0,0),r*.5,'stahl',28)
        for i in range(5):
            a=i*2*math.pi/5
            for q in(-.13,.13):b=a+q;c=a+q*2.2;tube([(-w*.75,.045*math.cos(b),.045*math.sin(b)),(-w*.9,r*.35*math.cos(b),r*.35*math.sin(b)),(-w*.86,r*.645*math.cos(c),r*.645*math.sin(c))],[.02,.016,.015],'felge',8,3)
            bolt((-w*.86,.034*math.cos(a+.6),.034*math.sin(a+.6)),(-1,0,0),.007,'chrom')
        lathe((-w*.6,0,0),(-w*1.0,0,0),[(0,.06),(.7,.055),(1,.03)],'felge',20)
def auto(k,extra=''):
    t=T[k];L,W=t['L'],t['W'];seg('lack',(0,0,0))
    # Unterbau aus Querschnitten
    bm=bmesh.new();rs=[];zb=.24 if k!='gelaende' else .36
    for y,z,wf in t['stat']:
        w=W*wf;e=(abs(y)>L/2-.02);zl=zb+(.1 if e else 0);h=[(0,z+.025),(w*.5,z+.018),(w*.84,z-.01),(w*.965,z-.075),(w,z-.2 if z>.7 else z-.12),(w*1.005,(z+zl)/2),(w*.985,zl+.1),(w*.93,zl),(w*.5,zl),(0,zl)];p=h+[(-a,b) for a,b in h[-2:0:-1]];rs.append([bm.verts.new((a,y,b)) for a,b in p])
    for a,b in zip(rs,rs[1:]):
        for i in range(len(a)):j=(i+1)%len(a);bm.faces.new((a[i],a[j],b[j],b[i]))
    bm.faces.new(rs[0]);bm.faces.new(rs[-1][::-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);me=bpy.data.meshes.new('k');bm.to_mesh(me);bm.free();o=link(me,'lack',angle=0);m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=3;apply(o)
    k0=cur[0];cur[0]=None
    for y in t['ax']:
        c=lathe((-2,y,t['r']),(2,y,t['r']),[(0,t['r']+.055),(1,t['r']+.055)],None,40);m=o.modifiers.new('b','BOOLEAN');m.object=c;m.operation='DIFFERENCE';m.solver='EXACT';apply(o);bpy.data.objects.remove(c)
    ya_,yb_,yc_,yd_=t['gh'];y0_,y1_=ya_+.3,yd_-.22;c=box((0,(y0_+y1_)/2,(zb+.07+3)/2),(W*1.62,y1_-y0_,3-zb-.07),None,bev=0);m=o.modifiers.new('b','BOOLEAN');m.object=c;m.operation='DIFFERENCE';m.solver='EXACT';apply(o);bpy.data.objects.remove(c)
    cur[0]=k0;o.data.materials.clear();o.data.materials.append(material('lack'));o.data.shade_smooth();o.data.set_sharp_from_angle(angle=.6)
    bv=BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons])
    def P(s,y,z,d=.0):
        h=bv.ray_cast(V((s*3,y,z)),V((-s,0,0)))[0];return V((h.x+s*d,y,z)) if h else V((s*W,y,z))
    def F(x,z,s=-1,d=0):h=bv.ray_cast(V((x,s*4,z)),V((0,-s,0)))[0];return V((x,h.y+s*d,z)) if h else V((x,s*L/2,z))
    def U(x,y,d=0):h=bv.ray_cast(V((x,y,4)),V((0,0,-1)))[0];return V((x,y,h.z+d)) if h else V((x,y,1))
    ya,yb,yc,yd=t['gh'];ro,wb,wt=t['ro'],t['wb'],t['wt'];belt=lambda y:U(0.5*wb,y).z-.03;g=lambda s:[V((s*wb,ya+.06,U(.6,ya).z-.03)),V((s*wt,yb,ro)),V((s*wt,yc,ro-.01)),V((s*wb*.98,yd-.03,U(.6,yd).z-.03))];A,Bb=g(1),g(-1);yB=t['b'];top=lambda y:V((wt,y,ro));base=lambda y:V((wb+.015,y,belt(y)))
    # Dach und Säulen
    n=10;bm=bmesh.new();gr=[]
    for i in range(n+1):
        y=yb+(yc-yb)*i/n;row=[]
        for j in range(n+1):
            u=j/n*2-1;row.append(bm.verts.new((u*(wt+.03),y+(.05*(1-u*u))*(-1 if i==0 else 1 if i==n else 0),ro+.045*(1-u**4)*(1-((i/n*2-1)**6)*.5))))
        gr.append(row)
    for i in range(n):
        for j in range(n):bm.faces.new((gr[i][j],gr[i][j+1],gr[i+1][j+1],gr[i+1][j]))
    me=bpy.data.meshes.new('d');bm.to_mesh(me);bm.free();d=link(me,'lack',angle=60);m=d.modifiers.new('s','SOLIDIFY');m.thickness=.035;m.offset=-1;apply(d)
    for s,Q in((1,A),(-1,Bb)):
        tube([Q[0],Q[0].lerp(Q[1],.5)+V((s*.02,-.02,.02)),Q[1]],[.036,.032,.03],'lack',10,6);tube([Q[1]+V((s*.01,0,0)),Q[1].lerp(Q[2],.5)+V((s*.025,0,.012)),Q[2]+V((s*.01,0,0))],[.03,.03,.03],'lack',10,6);tube([Q[2],Q[2].lerp(Q[3],.5)+V((s*.02,.02,.02)),Q[3]],[.034,.05,.07],'lack',10,6)
        if k in('limo','gelaende'):p=[V((s*(wb+.0),yB,belt(yB))),V((s*(wt+.01),yB+.04,ro))];tube([p[0],p[0].lerp(p[1],.5)+V((s*.02,0,0)),p[1]],.03,'plastik',8,5)
        if k in('gelaende',):y2=1.25;tube([V((s*wb,y2,belt(y2))),V((s*(wt+wb)/2+s*.02,y2+.02,(ro+belt(y2))/2)),V((s*wt,y2+.04,ro))],.045,'lack',8,5)
        if k=='transporter':plate([(-yB,1.12),(-yB-.06,ro+.01),(-yc,ro+.01),(-yd+.01,1.12)],.03,'lack',(s*(wb+wt)/2,0,0),rot=(0,0,0),bev=.012);ob=segs['lack']['o'][-1]
        if k=='transporter':
            for v in ob.data.vertices:f=(v.co.z-1.12)/(ro-1.12);v.co.x=s*(wb+.035+(wt-wb-.0)*f+.03*math.sin(f*3.1))+(v.co.x-s*(wb+wt)/2)
    seg('glas',(0,0,0));
    def scheibe(q,b):
        bm=bmesh.new();n=6;c=(V(q[0])+V(q[2]))/2;no=(V(q[1])-V(q[0])).cross(V(q[3])-V(q[0])).normalized();vs=[[bm.verts.new(V(q[0]).lerp(V(q[1]),i/n).lerp(V(q[3]).lerp(V(q[2]),i/n),j/n)+no*b*(1-(i/n*2-1)**2)*(1-(j/n*2-1)**2)) for j in range(n+1)] for i in range(n+1)]
        for i in range(n):
            for j in range(n):bm.faces.new((vs[i][j],vs[i+1][j],vs[i+1][j+1],vs[i][j+1]))
        me=bpy.data.meshes.new('g');bm.to_mesh(me);bm.free();link(me,'glas',angle=0)
    scheibe([Bb[0],A[0],A[1],Bb[1]],.05);scheibe([A[3],Bb[3],Bb[2],A[2]],.05)
    ey=yB if k=='transporter' else None
    for s,Q in((1,A),(-1,Bb)):
        q=[Q[0],Q[3],Q[2],Q[1]] if ey is None else [Q[0],V((s*wb,ey,1.1)),V((s*wt,ey,ro)),Q[1]];scheibe(q if s>0 else [q[1],q[0],q[3],q[2]],.02)
    seg('karosse',(0,0,0))
    # Fugen, Griffe, Spiegel, Schweller
    zs=lambda y:P(1,y,.7).z
    dy=[ya+.12,yB,1.12] if k in('limo','gelaende') else [ya+.12,yB+.1 if k=='sport' else -.45]
    for s in(-1,1):
        zt=lambda y:U(.88*W,y).z-.03
        y0=t['ax'][0]+t['r']+.13;kn=lambda y,z:max(y,y0) if z<t['r']+.42 else max(y,y0-(z-t['r']-.42)*1.6)
        for y in dy:tube([P(s,kn(y,z),z,-.001) for z in [zb+.12+i*(zt(y)-zb-.14)/6 for i in range(7)]],.0045,'gummi',6,2)
        for a,b in zip(dy,dy[1:]):
            tube([P(s,max(a,y0)+(b-max(a,y0))*i/8,zb+.12,-.001) for i in range(9)],.0045,'gummi',6,2);p=P(s,b-.16,(zb+zt(b))/2+.2,.012);box(p,(.022,.15,.025),'chrom',bev=.35);box(p-V((s*.008,0,0)),(.012,.11,.05),'plastik',bev=.3)
        for i in range(9):pass
        tube([P(s,t['ax'][0]+t['r']+.08+(t['ax'][1]-t['ax'][0]-2*t['r']-.16)*i/6,zb+.05,.0) for i in range(7)],.035,'plastik',8,2)
        tube([P(s,-L*.36+i*L*.08,zt(-L*.36+i*L*.08)-.13,.001) for i in range(10)],.004,'chrom',6,2)
        for y in t['ax']:
            r=t['r']+.055;tube([V((P(s,y+r*math.cos(a),max(zb+.03,t['r']+r*math.sin(a))).x-s*.012,y+r*math.cos(a),t['r']+r*math.sin(a))) for a in [math.pi*i/14 for i in range(15)]],.017 if k!='gelaende' else .035,'plastik',8,2);lathe((s*(W-.33),y,t['r']),(s*(W-.34),y,t['r']),[(0,t['r']+.05),(1,t['r']+.05)],'plastik',26);lathe((s*(W-.34),y,t['r']),(s*(W-.05),y,t['r']),[(0,t['r']+.05),(1,t['r']+.052)],'plastik',30,cap=False)
        m0=V((s*(wb+.02),ya+.28,belt(ya+.28)+.05));tube([m0,m0+V((s*.1,.0,.03))],.014,'plastik',8);
        q=m0+V((s*.18,.0,.06));blob([('e',q,(.1,.055,.066))],[],'plastik',.008,3,400);box(q+V((0,.05,0)),(.15,.012,.09),'spiegel',bev=.3)
    # Front: Grill, Scheinwerfer, Stoßstange, Kennzeichen
    zf=t['stat'][1][1]-.12;gz=zf-.03
    for i in range(6 if k!='sport' else 4):
        z=gz+.05-i*.032;tube([F(x,z,-1,.004) for x in [(-.32+j*.08) for j in range(9)]],.0085,'chrom' if i==0 else 'plastik',6,2)
    box(F(0,gz,-1,.012),(.12,.02,.07),'chrom',bev=.3)
    for s in(-1,1):
        for i,x in enumerate((.50,.62)):p=F(s*x*W/.92,gz+.01,-1,-.02);lathe(p+V((0,.05,0)),p+V((0,-.03,0)),[(0,.05),(.8,.07),(1,.066)],'chrom',20);sph(p+V((0,-.03,0)),.058,'licht',14,(1,.35,1))
        a=[F(s*x*W/.92,gz+.09,-1,.004) for x in(.4,.5,.6,.7)];tube(a,.012,'licht',6,3);p=F(s*.6*W,zb+.17,-1,.0);cyl(p+V((0,.04,0)),p+V((0,-.012,0)),.042,'licht',16);box(F(s*.74*W,gz+.03,-1,-.004),(.05,.05,.08),'blinker',(0,0,s*.6),.3)
        z=t['stat'][-2][1]-.17;tube([F(s*x*W/.92,z,1,.004) for x in(.42,.52,.62,.72)],[.03,.036,.038,.03],'rueck',8,3);tube([F(s*x*W/.92,z-.07,1,.003) for x in(.5,.6,.7)],.016,'blinker',8,3)
        cyl((s*.5,L/2-.25,zb+.02),(s*.5,L/2+.0,zb+.03),.034,'chrom',16)
    for s,e in((-1,.0),(1,.0)):
        tube([F(x,zb+.1,s,.006) for x in [(-.8+j*.2)*W for j in range(9)]],.05,'plastik',8,3);box(F(0,zb+.24 if s>0 or k=='sport' else zb+.13,s,.055 if s<0 else .012),(.5,.012,.11),'weiss',bev=.2)
        p=F(0,zb+.24 if s>0 or k=='sport' else zb+.13,s,.063 if s<0 else .02);[box(p+V((-.17+i*.055+(.03 if i>2 else 0),0,0)),(.03,.004,.06),'plastik',bev=0) for i in range(7)]
    tube([F(-.55+i*.11,t['stat'][-2][1]-.1,1,.002) for i in range(11)],.007,'chrom',6,2)
    for s in(-1,1):b=V((s*.28,ya+.05,U(.28,ya+.02).z+.015));tube([b,b+V((-s*.26,.16,.09)),b+V((-s*.42,.26,.14))][:3],.007,'plastik',6)
    tube([U(-.62+i*.155,ya-.10,.004) for i in range(9)],.012,'plastik',6,2);
    for s in(-1,1):tube([U(s*(.45+.02*i)*W/.9,ya-.12-i*(ya-.12+L*.43)/6,.001) for i in range(7)],.004,'gummi',6,2)
    if k in('limo','sport'):tube([U(s_*.72*W,yd+.1+(L/2-.12-yd-.1)*f,.001) for s_,f in((-1,0),(-1,.5),(-1,1))],.004,'gummi',6,3);tube([U(.72*W,yd+.1+(L/2-.12-yd-.1)*f,.001) for f in(0,.5,1)],.004,'gummi',6,3)
    if k=='sport':
        for s in(-1,1):box((s*.55,1.98,1.03),(.03,.12,.14),'plastik',bev=.2)
        plate([(-.78,0),(.78,0),(.82,.05),(.7,.2),(-.7,.2),(-.82,.05)],.025,'plastik',(0,1.9,1.12),'z',(.1,0,0),.008);[box((0,.95+i*.1,U(0,.95).z+.12-i*.0),(.0,.0,.0001),'plastik',bev=0) for i in range(0)]
    if k=='gelaende':
        for s in(-1,1):tube([(s*.66,yb+.1,ro+.03),(s*.66,yb+.15,ro+.09),(s*.66,yc-.15,ro+.09),(s*.66,yc-.1,ro+.03)],.018,'chrom',8)
        for y in(0,.7,1.4):cyl((-.66,y,ro+.09),(.66,y,ro+.09),.014,'stahl',8)
        lathe((0,L/2-.02,.98),(0,L/2+.2,.98),[(0,.33),(.2,.36),(.8,.36),(1,.3)],'gummi',30);cyl((0,L/2+.18,.98),(0,L/2+.215,.98),.2,'felge',24)
    if k=='transporter':[tube([P(s,-.3+i*.35,1.0,.004) for i in range(8)],.006,'gummi',6,2) for s in(-1,1)];[box((0,L/2+.012,z),(.012,.01,.9),'gummi',bev=0) for z in(1.6,)];[box((s*.08,L/2+.02,1.15),(.03,.03,.16),'plastik') for s in(-1,1)]
    # Innenraum
    fl=zb+.08;box((0,(yb+yc)/2,fl),(W*1.5,yc-ya-.1,.05),'plastik',bev=.1);yf=yB-.12 if k!='transporter' else -.85;sz=fl+.02+(.1 if k in('gelaende','transporter') else -.2 if k=='sport' else -.06)
    for s in(-1,1):
        for y in ([yf,yf+.95] if k in('limo','gelaende') else [yf]):box((s*.36,y,sz+.16),(.48,.5,.16),'leder',(.08,0,0),.3);box((s*.36,y+.28,sz+.5),(.46,.13,.62),'leder',(-.2,0,0),.35);box((s*.36,y+.38,sz+.9),(.24,.08,.16),'leder',(-.2,0,0),.4)
    dz=U(.3,ya+.1).z;box((0,ya+.3,dz-.07),(W*1.56,.4,.2),'plastik',(-.1,0,0),.3);box((0,ya+.51,dz-.06),(.28,.012,.12),'bild',(-.2,0,0),.1);box((0,yf-.25,sz+.15),(.16,.7,.2),'plastik',bev=.2);cyl((0,yf-.35,sz+.25),(0,yf-.36,sz+.38),.015,'chrom');cyl((.36,ya+.35,dz-.06),(.36,ya+.55,dz-.02),.025,'plastik')
    if 'polizei' in extra:
        box((0,(yb+yc)/2-.2,ro+.07),(1.05,.22,.04),'plastik',bev=.2);[box((s*.33,(yb+yc)/2-.2,ro+.125),(.36,.2,.08),'blau',bev=.25) for s in(-1,1)];box((0,(yb+yc)/2-.2,ro+.12),(.22,.2,.07),'weiss',bev=.2)
        [tube([P(s,-1.0+i*.3,.62,.002) for i in range(7)],.022,'blau' if 0 else 'plastik',6,2) for s in(-1,1)]
    if 'taxi' in extra:box((0,(yb+yc)/2-.2,ro+.12),(.46,.16,.14),'schild',bev=.25);box((0,(yb+yc)/2-.2,ro+.05),(.5,.2,.03),'plastik')
    seg('rad',(4,0,0));o0=len(segs['rad']['o']);rad(t['r'])
    for q in segs['rad']['o']:q.data.transform(Matrix.Translation((4,0,0)))
    seg('lenkrad',(.36,ya+.57,dz-.0));c=V((.36,ya+.57,dz));ring(c,(0,1,.45),.18,.016,'leder',28,8);[tube([c,c+V((.17*math.cos(a),-.07*math.sin(a)*1,.16*math.sin(a)))],.014,'plastik',6) for a in(0,3.14,4.71)];sph(c,.045,'plastik',12,(1,.6,1))
if __name__=='__main__':
    n=sys.argv[1];k={'polizei':'limo','taxi':'limo'}.get(n,n);reset();pal();auto(k,n);join_segs();print('Roh',{q:len(segs[q]['ob'].data.polygons) for q in order});
    z=dict(lack=5200,glas=600,karosse=13000,rad=2400,lenkrad=500)
    for q in order:
        o=segs[q]['ob'];c=len(o.data.polygons)
        if c>z[q]:m=o.modifiers.new('d','DECIMATE');m.ratio=z[q]/c;apply(o);o.data.set_sharp_from_angle(angle=math.radians(42))
    print(n,tris())
    if sys.argv[2]=='pre':
        for x in(-1,1):
            for y in T[k]['ax']:c=segs['rad']['ob'].copy();c.matrix_world=Matrix.Translation((x*(T[k]['W']-.12),y,T[k]['r']))@Matrix.Rotation(0 if x<0 else math.pi,4,'Z')@Matrix.Translation((-4,0,0));bpy.context.scene.collection.objects.link(c)
        segs['rad']['ob'].hide_render=True;g=MATS['glas'].node_tree;i=kit.INFO['glas']['bs'];i.inputs['Alpha'].default_value=.35;preview(f'{TMP}/a_{n}.png',(-3.6,-5.6,2.1),(0,0,.65),(900,520),42,12,.4)
    else:
        bake('auto_'+n,1024,512);export('auto_'+n)
