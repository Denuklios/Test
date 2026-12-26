import bpy,bmesh,math,random,json,os,sys,xml.etree.ElementTree as ET
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));OUT=HERE+'/../assets/';TMP='/tmp/zv/';os.makedirs(TMP,exist_ok=True)
from mathutils import Vector
random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def mat(col,col2=None,sc=1.0,rough=.9,emit=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree
    b=nt.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough
    b.inputs['Base Color'].default_value=(*col,1)
    if col2:
        tc=nt.nodes.new('ShaderNodeNewGeometry');no=nt.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=sc;no.inputs['Detail'].default_value=8
        r=nt.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.4;e[1].position=.62;e[0].color=(*col,1);e[1].color=(*col2,1)
        nt.links.new(tc.outputs['Position'],no.inputs['Vector']);nt.links.new(no.outputs['Fac'],r.inputs['Fac']);nt.links.new(r.outputs['Color'],b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=emit
    return m
grass=mat((.035,.09,.018),(.11,.17,.035),.12);road=mat((.035,.033,.038),(.075,.065,.06),.8);dirt=mat((.13,.075,.035),(.2,.13,.06),.5)
brick=[mat((.3,.05,.025),(.45,.11,.045),2.5),mat((.55,.42,.24),(.65,.52,.32),2),mat((.6,.57,.5),(.72,.68,.6),2)]
roof=[mat((.05,.02,.018),(.13,.04,.025),1.5),mat((.025,.028,.035),(.06,.065,.075),1.5),mat((.28,.06,.02),(.4,.11,.035),1.5)]
win=mat((1,.55,.15),emit=4);dark=mat((.015,.02,.03),rough=.2);white=mat((.7,.68,.6));wood=mat((.09,.045,.02),(.16,.09,.04),4)
leaf=[mat((.02,.07,.02),(.07,.14,.025),3),mat((.16,.1,.012),(.25,.14,.02),3)]
def obj(vs,fs,m):
    me=bpy.data.meshes.new('o');me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new('o',me);o.data.materials.append(m);S.collection.objects.link(o);return o
def box(x,y,z,sx,sy,sz,m,a=0):
    ca,sa=math.cos(a),math.sin(a)
    vs=[(x+ca*i*sx/2-sa*j*sy/2,y+sa*i*sx/2+ca*j*sy/2,z+k*sz/2) for i in(-1,1) for j in(-1,1) for k in(-1,1)]
    return obj(vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m)
def ico(x,y,z,r,m,sq=1,sub=2,j=.18):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
    for w in bm.verts:w.co*=1+random.uniform(-j,j);w.co.z*=sq
    me=bpy.data.meshes.new('i');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('i',me);me.materials.append(m);o.location=(x,y,z);S.collection.objects.link(o)
def limb(a,b,r,m):
    a,b=Vector(a),Vector(b);d=b-a
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=10,radius1=r,radius2=r*.85,depth=d.length)
    me=bpy.data.meshes.new('l');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('l',me);me.materials.append(m)
    o.location=(a+b)/2;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');S.collection.objects.link(o)
    ico(*a,r,m,1,2,0);ico(*b,r*.85,m,1,2,0)
def person(x,y,a,zombie,shirt,s=1.9,step=.22):
    skin=mat((.19,.34,.12),(.1,.19,.07),9) if zombie else mat((.6,.3,.18));pants=mat((.025,.04,.09))
    sm=mat(shirt,tuple(i*.45 for i in shirt),6)
    f=Vector((math.cos(a),math.sin(a),0));r=Vector((f.y,-f.x,0));o=Vector((x,y,0))
    P=lambda R,F,z:o+(r*R+f*F+Vector((0,0,z)))*s
    lean=.18 if zombie else 0
    for k in(-1,1):
        limb(P(k*.13,0,.85),P(k*.16,k*step,.08),.1*s,pants);ico(*P(k*.16,k*step+.06,.07),.12*s,wood,.7,2,0)
        limb(P(k*.26,lean,1.38),P(k*.3,lean+(.35 if zombie else .05),1.2 if zombie else 1.05),.085*s,sm)
        limb(P(k*.3,lean+(.35 if zombie else .05),1.2 if zombie else 1.05),P(k*.22,lean+(.75 if zombie else .35),1.25 if zombie else 1.0),.065*s,skin)
    limb(P(0,0,.9),P(0,lean,1.4),.23*s,sm)
    h=P(0,lean*1.5,1.75);ico(*h,.23*s,skin,1,3,.03)
    ico(*(h+Vector((0,0,.08*s))-f*.04*s),.22*s,wood if not zombie else dark,.75,2,.2)
    if zombie:
        for k in(-1,1):ico(*(h+(f*.2+r*k*.09+Vector((0,0,.01)))*s),.04*s,mat((1,.8,.05),emit=6),1,2,0)
    else:limb(P(.22,.35,1.0),P(.22,.95,1.05),.05*s,dark)

random.seed(3)
x=ET.parse(HERE+'/map.osm').getroot()
M=50/93.5   # Meter je Pixel der Vorlage
LON=111320*math.cos(math.radians(54.916))
def geo(lon,lat):return (1310+(lon-9.402533)*LON/M, 217-(lat-54.917022)*111320/M)
def B3(q,z=0):return ((q[0]-200)*M,-q[1]*M,z)     # Vorlagenpixel -> Blender
def G(q):return [round((q[0]-200)*M,2),round(q[1]*M,2)]  # -> Spiel
N={n.get('id'):geo(float(n.get('lon')),float(n.get('lat'))) for n in x.findall('node')}
W=[({t.get('k'):t.get('v') for t in w.findall('tag')},[N[n.get('ref')] for n in w.findall('nd')]) for w in x.findall('way')]
INFO=json.load(open(HERE+'/farben.json'))
def flat(pts,m,z):obj([B3(q,z) for q in pts],[tuple(range(len(pts)))[::-1]],m)
def band(pts,wd,m,z):
    for a,b in zip(pts,pts[1:]):
        a3,b3=Vector(B3(a,z)),Vector(B3(b,z));d=b3-a3
        if d.length<.1:continue
        n=Vector((-d.y,d.x,0)).normalized()*wd/2
        dz=Vector((0,0,random.random()*.003))
        obj([a3-n+dz,b3-n+dz,b3+n+dz,a3+n+dz],[(0,1,2,3)],m)
    for q in pts:
        c=Vector(B3(q,z-.004));obj([c+Vector((wd/2*math.cos(i/10*6.283),wd/2*math.sin(i/10*6.283),0)) for i in range(10)],[tuple(range(10))],m)
def tone(a,b,sc):return mat(a,b,sc)
obj([(-900,-1400,-.05),(1700,-1400,-.05),(1700,900,-.05),(-900,900,-.05)],[(0,1,2,3)],tone((.045,.11,.022),(.1,.17,.035),.06))
plough=tone((.22,.14,.07),(.31,.21,.11),.25);crop=tone((.06,.15,.025),(.11,.23,.045),.15);dark=tone((.022,.075,.02),(.05,.12,.03),.12)
gravel=tone((.22,.19,.15),(.34,.29,.22),.5);soil=tone((.24,.13,.05),(.36,.22,.1),.6)
for pts,m in [
 ([(290,0),(610,0),(560,170),(420,140),(380,260),(190,255)],plough),
 ([(1150,0),(1920,0),(1920,180),(1800,190),(1450,330),(1300,270),(1150,280),(1105,170)],crop),
 ([(1230,500),(1500,465),(1920,690),(1920,869),(1575,869),(1565,655),(1360,645)],plough),
 ([(1605,295),(1920,420),(1920,670),(1560,490)],crop),
 ([(955,725),(1125,745),(1210,670),(1260,840),(1450,830),(1580,869),(930,869)],plough),
 ([(330,455),(545,465),(690,520),(665,590),(960,610),(930,869),(200,869),(230,700)],dark),
 ([(0,0),(270,0),(190,255),(0,310)],dark),([(0,330),(250,290),(260,420),(330,480),(200,869),(0,869)],dark)]:
    flat(pts,m,.001+random.random()*.002)
for pts in [[(915,25),(1040,45),(1095,100),(1095,300),(1020,300),(1010,130),(915,125)],[(960,230),(1020,250),(1010,330),(955,335)],
    [(1190,335),(1285,372),(1280,425),(1195,425)],[(1315,425),(1465,392),(1478,450),(1322,478)],[(1110,580),(1180,590),(1170,680),(1115,690)],
    [(1380,680),(1545,690),(1500,755),(1420,740)]]:flat(pts,gravel,.012)
flat([(1184,401),(1266,396),(1270,424),(1188,438)],mat((.045,.045,.048),(.12,.115,.105),2.5),.017)
flat([(472,372),(527,392),(458,522),(418,502)],gravel,.014)
band([(540,478),(575,488),(605,525),(608,590),(585,630),(558,615),(550,570),(548,530),(528,560),(505,592),(465,592),(450,570),(462,552),(500,535),(540,515),(562,492),(540,478)],7,soil,.02)
asphalt=tone((.045,.045,.05),(.085,.08,.078),.8);edge=tone((.2,.18,.14),(.28,.25,.19),1)
ROADS=[];STREETS=[]
for t,p in W:
    if t.get('natural')=='water':flat(p[:-1],mat((.01,.035,.05),rough=.08),.03);band(p,1.4,dark,.04)
    if 'highway' in t:
        wd=6 if t['highway'] not in('track','path','service','footway') else 3.5
        band(p,wd+1.2,edge,.02);band(p,wd,asphalt if wd==6 else gravel,.03+random.random()*.004)
        for a,b in zip(p,p[1:]):ROADS.append([G(a),G(b),wd])
        if t.get('name'):STREETS.append((t['name'],p))
# ---- Haeuser ----
brick=[mat((.3,.05,.025),(.45,.11,.045),2.5),mat((.55,.42,.24),(.65,.52,.32),2),mat((.62,.6,.55),(.74,.7,.62),2)]
win=mat((1,.55,.15),emit=4);glass=mat((.015,.02,.03),rough=.2);white=mat((.7,.68,.6))
HOUSES=[];HOBJ=[]
def rects(U,V,pts):
    def merge(a):
        r=[]
        for v in sorted(a):
            if not r or v-r[-1]>1.6:r.append(v)
            else:r[-1]=(r[-1]+v)/2
        return r
    us,vs=merge(U),merge(V)
    def inside(a,b):
        c=False
        for i in range(len(pts)):
            (x1,y1),(x2,y2)=pts[i],pts[i-1]
            if (y1>b)!=(y2>b) and a<(x2-x1)*(b-y1)/(y2-y1)+x1:c=not c
        return c
    cells={(i,j) for i in range(len(us)-1) for j in range(len(vs)-1) if inside((us[i]+us[i+1])/2,(vs[j]+vs[j+1])/2)}
    left=set(cells);out=[]
    while left and len(out)<5:
        best=None
        for i0 in range(len(us)-1):
            for i1 in range(i0+1,len(us)):
                for j0 in range(len(vs)-1):
                    for j1 in range(j0+1,len(vs)):
                        cc={(i,j) for i in range(i0,i1) for j in range(j0,j1)}
                        if cc<=cells and cc&left:
                            a=(us[i1]-us[i0])*(vs[j1]-vs[j0]);g=sum((us[i+1]-us[i])*(vs[j+1]-vs[j]) for i,j in cc&left)
                            if best is None or (g,a)>best[0]:best=((g,a),cc,(us[i0],us[i1],vs[j0],vs[j1]))
        if not best or best[0][0]<6:break
        left-=best[1];out.append(best[2])
    return out or [(min(U),max(U),min(V),max(V))]
def house(p,col,tank):
    pts=[Vector(B3(q)[:2]) for q in p];n0=len(S.collection.objects);O=sum(pts,Vector((0,0)))/len(pts)
    if tank:
        r=sum((q-O).length for q in pts)/len(pts)
        ring=lambda rr,z:[(O.x+rr*math.cos(i/32*6.283),O.y+rr*math.sin(i/32*6.283),z) for i in range(32)]
        obj(ring(r,0)+ring(r,3.5),[(i,(i+1)%32,(i+1)%32+32,i+32) for i in range(32)],mat((.25,.24,.22),(.33,.31,.28),1))
        obj(ring(r*.93,3.52),[tuple(range(32))],mat((.012,.009,.006),(.03,.022,.012),.6))
    else:
        e=max(zip(pts,pts[1:]+pts[:1]),key=lambda s:(s[1]-s[0]).length);u=(e[1]-e[0]).normalized();v=Vector((-u.y,u.x))
        U=[(q-O).dot(u) for q in pts];V=[(q-O).dot(v) for q in pts]
        area=(max(U)-min(U))*(max(V)-min(V));barn=area>330
        c=[i/255 for i in col];lum=sum(c)/3
        c=[max(0,min(1,(lum+(i-lum)*1.7)))**2.2 for i in c]   # Dachfarbe aus der Vorlage
        rm=mat(tuple(i*.8 for i in c),tuple(min(1,i*1.35+.008) for i in c),1.2)
        rib=mat(tuple(i*.55 for i in c))
        wm=mat((.32,.31,.29),(.42,.4,.37),1) if barn and col[0]<col[2]+20 else random.choice(brick[:1]*3+brick[1:])
        for k,(u0,u1,v0,v1) in enumerate(rects(U,V,list(zip(U,V)))):
            L,D=u1-u0,v1-v0;a=u;b=v
            C=O+u*(u0+u1)/2+v*(v0+v1)/2
            if D>L:L,D=D,L;a,b=v,u
            ang=math.atan2(a.y,a.x);h=(3.6 if barn else 2.8)-k*.04;r=min(D*(.22 if barn else .42),4)
            P=lambda i,j,z:(*(C+a*i+b*j),z)
            box(*C,h/2,L,D,h,wm,ang)
            l,d=L/2+.35,D/2+.4
            obj([P(-l,-d,h),P(l,-d,h),P(l,0,h+r),P(-l,0,h+r),P(-l,d,h),P(l,d,h)],[(0,1,2,3),(3,2,5,4)],rm)
            for e2 in(-1,1):obj([P(e2*L/2,-D/2,h),P(e2*L/2,D/2,h),P(e2*L/2,0,h+r*.93)],[(0,1,2)],wm)
            k2=-L/2
            while k2<L/2:
                k2+=2.2 if barn else .9
                for e2 in(-1,1):obj([P(k2,e2*d,h+.05),P(k2+.1,e2*d,h+.05),P(k2+.1,0,h+r+.05),P(k2,0,h+r+.05)],[(0,1,2,3)],rib)
            box(*C,h+r+.05,L+.8,.35,.15,rib,ang)
            if L>7 and not barn:box(*(C+a*L*.27),h+r,.7,.7,1.5,brick[0],ang)
            for e2 in(-1,1):
                n=max(1,int(L/(6 if barn else 3)))
                for i in range(n):
                    q=C+a*(-L/2+(i+.5)*L/n)+b*e2*(D/2+.03)
                    box(*q,1.55,1.15,.07,1.25,white,ang);box(*(q+b*e2*.05),1.55,.95,.05,1.05,win if random.random()<.2 else glass,ang)
    bpy.context.view_layer.update()
    HOUSES.append((p,[tuple(o.matrix_world@w.co) for o in list(S.collection.objects)[n0:] for w in o.data.vertices]));HOBJ.append(list(S.collection.objects)[n0:])
# ---- Teglgaard: unser Haus und Scheune, nach Foto ----
def frame_of(a,b):
    a,b=Vector(B3(a)[:2]),Vector(B3(b)[:2]);u=(b-a).normalized();return (a+b)/2,u,Vector((-u.y,u.x)),(b-a).length
def done(p,n0):
    bpy.context.view_layer.update()
    HOUSES.append((p,[tuple(o.matrix_world@w.co) for o in list(S.collection.objects)[n0:] for w in o.data.vertices]));HOBJ.append(list(S.collection.objects)[n0:])
def unser_haus(p):
    n0=len(S.collection.objects);C,a,b,L=frame_of((1216.5,412.5),(1259.5,405.5));D=9.0;h=3.3;r=4.4;ang=math.atan2(a.y,a.x)
    wall=mat((.78,.78,.74),(.88,.87,.83),1.5);black=mat((.012,.012,.014));slate=mat((.085,.082,.075),(.17,.16,.14),1.3);line=mat((.05,.048,.045))
    frame=mat((.45,.46,.45));pane=mat((.04,.06,.08),rough=.15);door=mat((.55,.55,.52))
    P=lambda i,j,z:(*(C+a*i+b*j),z)
    box(*C,h/2,L,D,h,wall,ang);box(*C,.22,L+.08,D+.08,.44,black,ang)
    l,d,hip,dd=L/2+.3,D/2+.4,2.4,D*.17;hm=h+r*.68
    for e in(-1,1):
        obj([P(-l,e*d,h),P(l,e*d,h),P(l,e*dd,hm),P(l-hip,0,h+r),P(-l+hip,0,h+r),P(-l,e*dd,hm)],[(0,1,2,3,4,5)],slate)
        obj([P(e*l,-dd,hm),P(e*l,dd,hm),P(e*(l-hip),0,h+r)],[(0,1,2)],slate)
        obj([P(e*L/2,-D/2,h),P(e*L/2,D/2,h),P(e*L/2,dd,hm-.05),P(e*L/2,-dd,hm-.05)],[(0,1,2,3)],wall)
        for i in range(1,7):
            t=i/8;z=h+(hm-h)*t+.05;j=e*(d+(dd-d)*t)
            box(*(C+b*j),z,L+.4,.07,.05,line,ang)
    box(*C,h+r+.06,L-2*hip+.3,.35,.18,line,ang)
    def window(i,j,z,out,hh=1.55,ww=1.0,axis=False):
        q=C+a*i+b*j;rot=ang+(math.pi/2 if axis else 0);o=(a if axis else b)*out
        box(*(q+o*.03),z,ww+.2,.07,hh+.2,frame,rot);box(*(q+o*.07),z,ww,.05,hh,pane,rot)
        box(*(q+o*.1),z,.07,.03,hh,frame,rot);box(*(q+o*.1),z+hh*.2,ww,.03,.07,frame,rot)
    for i in range(10):window(-L/2+1.5+i*1.72,-D/2,1.75,-1)
    for i in range(9):window(-L/2+2+i*2.3,D/2,1.75,1,1.3)
    for j in(-2.3,-.8,.8,2.3):window(-L/2,j,h+1.25,-1,1.2,.65,True)
    # Giebelerker mit Eingang
    x0=L*.34;w=1.9;front=-D/2-.25;top=h+2.3;peak=h+3.6
    box(*(C+a*x0+b*(front+1.3)),top/2,w*2,2.6,top,wall,ang)
    obj([P(x0-w,front,top),P(x0+w,front,top),P(x0,front,peak)],[(0,1,2)],wall)
    for e in(-1,1):obj([P(x0+e*(w+.3),front-.3,top-.15),P(x0,front-.3,peak+.1),P(x0,0,peak+.1),P(x0+e*(w+.3),0,top-.15)],[(0,1,2,3)],slate)
    for i in(-.7,.7):window(x0+i,front,h+1.15,-1,1.3,.75)
    box(*(C+a*x0+b*(front-.04)),1.45,1.3,.08,2.5,door,ang);window(x0,front-.05,2.05,-1,.9,.6)
    done(p,n0)
def scheune(p):
    n0=len(S.collection.objects);C,a,b,L=frame_of((1217,399),(1211,361));D=13.0;h=3.3;e=5.0;r=3.0;ang=math.atan2(a.y,a.x)
    white=mat((.72,.72,.68),(.83,.82,.78),1.5);tin=[mat((.2,.2,.19),(.3,.29,.27),2),mat((.27,.27,.25),(.38,.36,.33),2),mat((.3,.085,.02),(.45,.17,.04),2.5)]
    roof=mat((.09,.092,.09),(.17,.17,.165),1);rib=mat((.05,.05,.05));brown=mat((.13,.04,.02),(.2,.065,.03),3)
    P=lambda i,j,z:(*(C+a*i+b*j),z)
    box(*C,h/2,L,D,h,white,ang);box(*C,(h+e)/2,L-.1,D-.1,e-h,tin[0],ang)
    l,d=L/2+.3,D/2+.45
    obj([P(-l,-d,e),P(l,-d,e),P(l,0,e+r),P(-l,0,e+r),P(-l,d,e),P(l,d,e)],[(0,1,2,3),(3,2,5,4)],roof)
    k=-L/2
    while k<L/2:
        k+=1.4
        for s2 in(-1,1):obj([P(k,s2*d,e+.05),P(k+.12,s2*d,e+.05),P(k+.12,0,e+r+.05),P(k,0,e+r+.05)],[(0,1,2,3)],rib)
    for end in(-1,1):
        n=22;wd=D/n
        for i in range(n):
            j0=-D/2+i*wd;j1=j0+wd*.92;x=end*(L/2+.03)
            top=lambda j:e+r*(1-abs(j)/(D/2))
            obj([P(x,j0,h),P(x,j1,h),P(x,j1,top(j1)),P(x,j0,top(j0))],[(0,1,2,3)],tin[2] if 9<=i<=17 and i%5!=4 else tin[i%2])
    # braunes Tor zur Strasse (Suedgiebel = -a)
    box(*(C-a*(L/2+.08)+b*2.2),1.35,.12,5.2,2.7,brown,ang)
    for i in range(6):box(*(C-a*(L/2+.16)+b*2.2),.3+i*.45,.03,5.2,.05,rib,ang)
    done(p,n0)
for t,p in W:
    if 'building' in t:
        p=p[:-1];i=INFO.get(G(p[0]).__repr__(),[90,80,75])
        tank=len(p)>10 and abs(p[0][0]-1000)<60 and p[0][1]<90
        cx=sum(q[0] for q in p)/len(p);cy=sum(q[1] for q in p)/len(p)
        if math.dist((cx,cy),(1238,409))<8:unser_haus(p)
        elif math.dist((cx,cy),(1214,380))<8:scheune(p)
        else:house(p,i,tank)

# ---- Baeume ----
def pip(q,p):
    c=False
    for i in range(len(p)):
        (x1,y1),(x2,y2)=p[i],p[i-1]
        if (y1>q[1])!=(y2>q[1]) and q[0]<(x2-x1)*(q[1]-y1)/(y2-y1)+x1:c=not c
    return c
def segd(q,a,b):
    q,a,b=Vector(q),Vector(a),Vector(b);d=b-a;t=max(0,min(1,(q-a).dot(d)/max(d.length_squared,1e-6)));return (a+d*t-q).length
TREES=[]
def okay(q,m):
    g=G(q)
    return all(segd(g,a,b)>w/2+m for a,b,w in ROADS) and all(not pip(q,p) and min(segd(q,p[i],p[i-1]) for i in range(len(p)))*M>m for p,_ in HOUSES)
clumps=[]
for m in [mat((.012,.05,.015),(.04,.1,.025),2),mat((.025,.075,.015),(.08,.14,.03),2),mat((.05,.07,.012),(.13,.13,.025),2)]:
    for _ in range(3):
        bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)
        for w in bm.verts:w.co*=1+random.uniform(-.2,.2)
        me=bpy.data.meshes.new('k');bm.to_mesh(me);bm.free();me.materials.append(m);clumps.append(me)
def tree(q,big=1.0):
    X,Y,_=B3(q);TREES.append(G(q))
    box(X,Y,1,.45,.45,2,wood)
    kind=random.randrange(3)*3
    for i in range(6):
        o=bpy.data.objects.new('b',clumps[kind+random.randrange(3)]);S.collection.objects.link(o)
        o.location=(X+random.uniform(-1.6,1.6)*big,Y+random.uniform(-1.6,1.6)*big,3+random.uniform(-.6,1.4)*big)
        o.scale=(random.uniform(1,1.7)*big,)*3;o.rotation_euler=(random.random(),random.random(),random.random()*6)
def wood_area(p,sp=4.6):
    xs=[a for a,b in p];ys=[b for a,b in p];st=sp/M;y=min(ys)
    while y<max(ys):
        xx=min(xs)
        while xx<max(xs):
            q=(xx+random.uniform(-st,st)*.3,y+random.uniform(-st,st)*.3)
            if pip(q,p) and okay(q,1.8):tree(q)
            xx+=st
        y+=st
def row(pts,sp,big):
    for a,b in zip(pts,pts[1:]):
        n=max(1,int(math.dist(a,b)*M/sp))
        for i in range(n):
            q=(a[0]+(b[0]-a[0])*i/n+random.uniform(-4,4),a[1]+(b[1]-a[1])*i/n+random.uniform(-4,4))
            if okay(q,1.5):tree(q,big*random.uniform(.8,1.15))
for p in [[(300,360),(420,310),(432,345),(395,425),(340,455),(292,425)],[(422,168),(522,188),(540,232),(505,292),(440,298),(385,282),(402,215)],
  [(875,168),(990,175),(975,218),(878,212)],[(648,448),(748,440),(745,505),(660,500)],[(790,430),(848,440),(842,522),(792,515)],
  [(1090,500),(1158,498),(1150,548),(1095,545)],[(955,585),(1062,578),(1068,645),(958,652)],[(1008,355),(1062,348),(1072,388),(1012,392)],
  [(1120,378),(1168,385),(1170,436),(1128,436)],[(1385,748),(1428,748),(1428,792),(1385,792)],[(1465,740),(1562,762),(1555,792),(1462,775)],
  [(1545,318),(1582,318),(1578,352),(1545,352)],[(255,270),(285,265),(290,340),(262,345)]]:wood_area(p)
tree((1283,408),2.3)
for q in((1188,397),(1188,406),(1189,415)):
    box(*B3(q,.65)[:2],.65,1.1,1.2,1.3,mat((.008,.008,.01),rough=.5))
for i in range(14):
    q=(1195+i*8,455-i*1.7);box(*B3(q,.6)[:2],.6,.18,.18,1.2,wood)
row([(645,0),(610,70),(575,140)],4.5,1.1);row([(620,178),(720,185),(820,175),(900,185)],4.5,1.1)
row([(1130,62),(1098,170),(1148,290)],4,.8);row([(1030,335),(1150,300),(1300,288),(1485,262)],4,1);row([(1500,0),(1492,270)],5,.6)
row([(1560,492),(1720,590),(1920,680)],4.5,1);row([(1350,645),(1565,655)],5,.6);row([(340,480),(285,690),(230,869)],6,.55)
row([(668,590),(560,780),(470,869)],6,.55);row([(772,610),(700,869)],7,.5);row([(225,120),(200,160)],4,.8)
def light(t,col,e,loc=(0,0,0),rot=(0,0,0)):
    l=bpy.data.lights.new('l',t);l.color=col;l.energy=e;o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=rot;S.collection.objects.link(o);return o
light('SUN',(1,.55,.28),4.5,rot=(math.radians(62),0,math.radians(-65))).data.angle=.03
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.16,.22,.45,1);bg.inputs[1].default_value=.9

def hull(pts):
    pts=sorted(set(pts))
    def half(P):
        H=[]
        for p in P:
            while len(H)>1 and (H[-1][0]-H[-2][0])*(p[1]-H[-2][1])-(H[-1][1]-H[-2][1])*(p[0]-H[-2][0])<=0:H.pop()
            H.append(p)
        return H[:-1]
    return half(pts)+half(pts[::-1])

# ---- Details: Gras, Blumen, Ackerreihen, Autos, Laternen, Heuballen ----
random.seed(11)
def inst(me,x,y,z,sc,rz=None):
    o=bpy.data.objects.new('d',me);S.collection.objects.link(o);o.location=(x,y,z);o.scale=(sc,sc,sc);o.rotation_euler.z=random.random()*6.28 if rz is None else rz
def tuft(col):
    vs=[];fs=[]
    for i in range(7):
        a=random.random()*6.28;d=random.random()*.25;x,y=d*math.cos(a),d*math.sin(a);n=len(vs)
        vs+=[(x-.04,y,0),(x+.04,y,0),(x+random.uniform(-.18,.18),y+random.uniform(-.18,.18),random.uniform(.25,.5))];fs.append((n,n+1,n+2))
    me=bpy.data.meshes.new('t');me.from_pydata(vs,[],fs);me.materials.append(col);return me
tufts=[tuft(mat(c)) for c in [(.05,.14,.02),(.11,.2,.04),(.17,.2,.05),(.03,.09,.015)]]
flowers=[tuft(mat(c)) for c in [(.8,.75,.6),(.8,.55,.03),(.45,.04,.03)]]
def hard(g):
    q=(g[0]/M+200,g[1]/M)
    return any(pip(q,p) for p,_ in HOUSES) or any(segd(g,a,b)<w/2+1 for a,b,w in ROADS)
FIELDS=[[(290,0),(610,0),(560,170),(420,140),(380,260),(190,255)],[(1150,0),(1920,0),(1920,180),(1800,190),(1450,330),(1300,270),(1150,280),(1105,170)],
 [(1230,500),(1500,465),(1920,690),(1920,869),(1575,869),(1565,655),(1360,645)],[(955,725),(1125,745),(1210,670),(1260,840),(1450,830),(1580,869),(930,869)],[(1605,295),(1920,420),(1920,670),(1560,490)]]
YARD=[[(915,25),(1095,100),(1095,300),(1020,300),(915,125)],[(1184,330),(1290,372),(1272,440),(1184,440)],[(1315,425),(1478,392),(1478,478),(1322,478)]]
for _ in range(26000):
    q=(random.uniform(200,1660),random.uniform(0,869));g=G(q)
    if hard(g) or any(pip(q,p) for p in FIELDS+YARD):continue
    X,Y,_=B3(q);inst(random.choice(tufts),X,Y,0,random.uniform(.7,1.5))
    if random.random()<.05:
        for i in range(5):inst(random.choice(flowers),X+random.uniform(-1,1),Y+random.uniform(-1,1),.05,.6)
for k,p in enumerate(FIELDS):
    xs=[a for a,b in p];ys=[b for a,b in p];y=min(ys)
    young=mat((.16,.26,.04)) if k in(1,4) else mat((.24,.17,.06));me=[tuft(young),tuft(young)]
    while y<max(ys):
        xx=min(xs)
        while xx<max(xs):
            q=(xx,y+(xx-min(xs))*.12)
            if 195<q[0]<1665 and 0<q[1]<870 and pip(q,p) and not hard(G(q)):
                X,Y,_=B3(q);inst(random.choice(me),X,Y,0,.8 if k in(1,4) else .55)
            xx+=2.2
        y+=7
def car(q,col,ang):
    X,Y,_=B3(q);p=mat(col,rough=.25);u=Vector((math.cos(ang),math.sin(ang)));n=Vector((-u.y,u.x));c=Vector((X,Y))
    box(X,Y,.75,4.3,1.9,.7,p,ang);box(*(c-u*.3),1.35,2.3,1.75,.6,mat((.02,.03,.045),rough=.1),ang);box(*(c-u*.3),1.68,1.9,1.7,.1,p,ang)
    for i in(-1.4,1.4):
        for j in(-.95,.95):box(*(c+u*i+n*j),.35,.75,.3,.7,mat((.008,.008,.008)),ang)
    for j in(-.6,.6):box(*(c+u*2.16+n*j),.8,.06,.35,.2,mat((1,.9,.6),emit=3),ang)
for q,col,a in [((1300,455),(.3,.02,.02),.25),((1440,440),(.6,.6,.62),1.7),((1225,385),(.02,.06,.25),.15),((1040,285),(.03,.15,.05),1.55),((905,425),(.6,.6,.62),0),((1130,610),(.02,.02,.025),1.5),((1400,715),(.3,.02,.02),-.7)]:
    car(q,col,a)
lamp=mat((1,.62,.25),emit=14);pole=mat((.03,.035,.04))
for k,(a,b,w) in enumerate([x for x in ROADS if x[2]==6]):
    a,b=Vector(a),Vector(b)
    if k%3 or (b-a).length<4:continue
    d=(b-a).normalized();g=a+Vector((-d.y,d.x))*(w/2+1);q=(g.x/M+200,g.y/M)
    if not(230<q[0]<1640 and 20<q[1]<850) or hard(g):continue
    X,Y,_=B3(q);box(X,Y,2.4,.18,.18,4.8,pole);box(X,Y,4.9,.55,.55,.3,lamp)
    l=bpy.data.lights.new('s','POINT');l.color=(1,.6,.25);l.energy=260;o=bpy.data.objects.new('s',l);o.location=(X,Y,4.5);S.collection.objects.link(o)
    TREES.append(G(q)) if False else None
bale=mat((.45,.3,.05),(.62,.45,.1),4)
for _ in range(26):
    p=FIELDS[random.choice((0,2,3))];q=(random.uniform(min(a for a,b in p),max(a for a,b in p)),random.uniform(min(b for a,b in p),max(b for a,b in p)))
    if 210<q[0]<1640 and 10<q[1]<860 and pip(q,p):
        X,Y,_=B3(q);ico(X,Y,.8,1,bale,.8,2,.04)

EL=math.radians(58);K=math.sin(EL);KZ=math.cos(EL)
PPM=16;WW,WH=round(1460*M),round(869*M)
def camera(tg,width):
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=width;cam.clip_end=4000
    co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co
    off=Vector((0,-KZ,K))*600;co.location=Vector(tg)+off;co.rotation_euler=(-off).to_track_quat('-Z','Y').to_euler();return co
S.render.engine='CYCLES';S.cycles.use_denoising=True
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.45
def render(path,w,h,samples,alpha=False):
    S.render.resolution_x,S.render.resolution_y=w,h;S.cycles.samples=samples;S.render.film_transparent=alpha
    S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA' if alpha else 'RGB'
    S.render.filepath=path;bpy.ops.render.render(write_still=True,scene=S.name)
MW=WW*PPM;MH=round(WH*K*PPM);TW,TH=math.ceil(MW/10),math.ceil(MH/5)
L=lambda q:G(q)
names=[('Unser Haus',(1240,404)),('Vilsbæk-Huset',(875,395)),('Landtek Syd',(990,300)),('Bushaltestelle',(1163,540))]
for n,p in STREETS:
    ins=[q for q in p if 230<q[0]<1640 and 20<q[1]<850]
    if len(ins)>1:
        i=len(ins)//2;a,b=ins[i-1],ins[i]
        if all(m[0]!=n or math.dist(m[1],a)>300 for m in names):names.append((n,((a[0]+b[0])/2,(a[1]+b[1])/2)))
data={'w':WW,'h':WH,'ppm':PPM,'k':K,'start':G((1228,432)),
 'houses':[{'p':[L(q) for q in p],'hull':hull([(round(v[0]*PPM),round((-v[1]*K-v[2]*KZ)*PPM)) for v in vs])} for p,vs in HOUSES],
 'trees':TREES,'roads':ROADS,'labels':[[n,G(q),n in('Unser Haus','Vilsbæk-Huset','Landtek Syd','Bushaltestelle')] for n,q in names]}
open(OUT+'data.js','w').write('const WORLD='+json.dumps(data,separators=(',',':'),ensure_ascii=False)+';')
print('HAEUSER',len(HOUSES),'BAEUME',len(TREES),flush=True)
if '--haus' in sys.argv:
    q=B3((1225,400));camera((q[0],q[1],2),48);render(TMP+'haus.png',1200,800,32);sys.exit()
if '--innen' in sys.argv:
    random.seed(21)
    floor=mat((.22,.11,.04),(.32,.17,.07),3);carpet=[mat((.3,.03,.02)),mat((.03,.08,.2)),mat((.05,.15,.07))];plaster=mat((.62,.55,.42),(.74,.68,.55),2);brickr=mat((.3,.06,.03),(.44,.12,.05),3)
    soot=mat((.012,.01,.009),(.07,.05,.035),1.5);rubble=[mat((.2,.19,.17),(.35,.33,.3),3),brickr,mat((.05,.045,.045))];bedm=mat((.7,.7,.72));fire=mat((1,.3,.02),emit=7)
    def poly(pts,m,z):obj([(x,y,z) for x,y in pts],[tuple(range(len(pts)))[::-1]],m)
    atlas=Image.new('RGB',(4096,12000));ax=ay=rowh=0;info=[]
    def put(im):
        global ax,ay,rowh
        if ax+im.width>4096:ax=0;ay+=rowh+2;rowh=0
        atlas.paste(im,(ax,ay));pos=[ax,ay];ax+=im.width+2;rowh=max(rowh,im.height);return pos
    bpy.context.view_layer.update()
    ALL=[(o,o.matrix_world@(sum((Vector(c) for c in o.bound_box),Vector())/8),max(o.dimensions)) for o in S.collection.objects if o.type in('MESH','LIGHT')]
    BASE=S
    for o in list(BASE.collection.objects):BASE.collection.objects.unlink(o)
    for n,((p,vs),objs) in enumerate(zip(HOUSES,HOBJ)):
        mid=sum((Vector(B3(q)) for q in p),Vector())/len(p)
        S=bpy.data.scenes.new('h');S.world=BASE.world
        S.render.engine='CYCLES';S.cycles.use_denoising=True
        S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.45
        for o,c,sz in ALL:
            if sz>400 or o.type=='LIGHT' and o.data.type=='SUN' or (c-mid).xy.length<28+sz/2:S.collection.objects.link(o)
        pts=[Vector(B3(q)[:2]) for q in p];us=[v[0]*PPM for v in vs];ws=[(-v[1]*K-v[2]*KZ)*PPM for v in vs]
        x0,y0=int(min(us))-4,int(min(ws))-4;w,h=int(max(us))+4-x0,int(max(ws))+4-y0
        area=abs(sum(a.x*b.y-b.x*a.y for a,b in zip(pts,pts[1:]+pts[:1])))/2
        if area<22 or (p[0][1]<90 and len(p)>10):info.append(None);continue
        edges=[(a,b) for a,b in zip(pts,pts[1:]+pts[:1])]
        def roaddist(e):
            m=(e[0]+e[1])/2;g=(m.x+200*M,-m.y);return min(segd(g,a,b) for a,b,_ in ROADS)
        long=[e for e in edges if (e[1]-e[0]).length>2.8] or edges
        de=min(long,key=roaddist);door=(de[0]+de[1])/2
        O=sum(pts,Vector((0,0)))/len(pts)
        e=max(edges,key=lambda s:(s[1]-s[0]).length);u=(e[1]-e[0]).normalized();ang=math.atan2(u.y,u.x)
        def inside(q):return pip((q.x,q.y),[(a.x,a.y) for a in pts]) and min(segd((q.x,q.y),a,b) for a,b in edges)>1.0
        def spots(k):
            out=[]
            for _ in range(600):
                q=Vector((random.uniform(min(a.x for a in pts),max(a.x for a in pts)),random.uniform(min(a.y for a in pts),max(a.y for a in pts))))
                if inside(q) and (q-door).length>2.5 and all((q-o).length>2.4 for o in out):
                    out.append(q)
                    if len(out)==k:break
            return out
        for o in objs:o.hide_render=True
        res=[]
        for ruin in(False,True):
            n0=set(S.collection.objects)
            poly([(a.x,a.y) for a in pts],soot if ruin else floor,.06)
            for a,b in edges:
                d=b-a;L=d.length
                if L<.2:continue
                t=d/L;an=math.atan2(t.y,t.x);steps=max(1,int(L/.6));sl=L/steps
                for i in range(steps):
                    c=a+t*(i+.5)*sl
                    if (c-door).length<1.1:continue
                    hh=random.choice([.2,.4,.6,1.1,2.0]) if ruin else 1.3
                    box(c.x,c.y,hh/2,sl+.02,.4,hh,soot if ruin and random.random()<.35 else brickr,an)
                    if not ruin:box(c.x,c.y,hh+.04,sl+.02,.42,.08,plaster,an)
            F=spots(max(2,int(area/14)))
            for i,q in enumerate(F):
                c=Vector((q.x,q.y));v=Vector((-u.y,u.x))
                if ruin:
                    for _ in range(14):
                        z=c+Vector((random.uniform(-1.6,1.6),random.uniform(-1.6,1.6)))
                        if pip((z.x,z.y),[(a.x,a.y) for a in pts]):box(z.x,z.y,random.uniform(.1,.5),random.uniform(.2,1),random.uniform(.2,.6),random.uniform(.2,.5),random.choice(rubble),random.random()*6)
                    box(c.x,c.y,.6,2.8,.22,.2,soot,random.random()*6)
                    if i%3==0:
                        for _ in range(5):ico(c.x+random.uniform(-.5,.5),c.y+random.uniform(-.5,.5),.5,.2,fire,1.8,1,.4)
                    continue
                kind=(i+n)%4
                if kind==0:  # Bett
                    box(*c,.35,2.0,1.3,.4,wood,ang);box(*c,.62,1.9,1.2,.18,bedm,ang);box(*(c-u*.7),.78,.45,.9,.15,carpet[n%3],ang)
                elif kind==1:  # Tisch mit Stuehlen auf Teppich
                    box(*c,.09,2.4,2.0,.04,carpet[(n+i)%3],ang);box(*c,.8,1.3,.9,.1,wood,ang)
                    for j in(-1,1):box(*(c+v*.75*j),.5,.5,.45,.12,wood,ang);box(*(c+v*.97*j),.8,.5,.1,.6,wood,ang)
                elif kind==2:  # Sofa
                    m=carpet[(n+1)%3];box(*c,.35,2.0,.85,.45,m,ang);box(*(c+v*.35),.7,2.0,.25,.55,m,ang)
                    for j in(-1,1):box(*(c+u*.95*j),.6,.22,.85,.4,m,ang)
                else:  # Schrank und Kueche
                    box(*c,.55,1.8,.6,1.0,bedm,ang);box(*c,1.08,1.85,.65,.07,wood,ang);box(*(c-u*.4),1.13,.5,.45,.04,mat((.01,.01,.01)),ang)
            new=[o for o in S.collection.objects if o not in n0]
            co=camera(((x0+w/2)/PPM,-(y0+h/2)/PPM/K,0),max(w,h)/PPM)
            cache=TMP+f'h_{n}_{int(ruin)}.png'
            if not os.path.exists(cache):render(cache+'.teil.png',w,h,16);os.replace(cache+'.teil.png',cache)
            res.append(put(Image.open(cache).convert('RGB')));bpy.data.objects.remove(co)
            for o in new:bpy.data.objects.remove(o)
        g=(door.x+200*M,-door.y)
        info.append({'r':[x0,y0,w,h],'i':res[0],'u':res[1],'d':[round(g[0],2),round(g[1],2)]})
        bpy.data.scenes.remove(S);S=BASE
        print('HAUS',n,flush=True)
    atlas.crop((0,0,4096,ay+rowh)).save(OUT+'innen.jpg',quality=84)
    open(OUT+'innen.js','w').write('const INNEN='+json.dumps(info,separators=(',',':'))+';');sys.exit()
if '--extra' in sys.argv:
    from mathutils import Quaternion
    bpy.data.batch_remove([o for o in S.collection.objects if o.type=='MESH' or (o.type=='LIGHT' and o.data.type!='SUN')])
    ground=obj([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat((.1,.1,.1)));ground.is_shadow_catcher=True
    def snap(fn,size):
        before=set(S.collection.objects);fn();new=[o for o in S.collection.objects if o not in before]
        render(TMP+'x.png',size,size,24,True);im=Image.open(TMP+'x.png').copy()
        for o in new:bpy.data.objects.remove(o)
        return im
    black=mat((.01,.01,.012),rough=.5);steel=mat((.12,.13,.15),rough=.35);woodg=mat((.22,.08,.02),(.34,.13,.04),6);red=mat((.5,.03,.02),rough=.3);olive=mat((.08,.11,.03));chrome=mat((.5,.52,.55),rough=.25)
    def bike(a,rider):
        f=Vector((math.cos(a),math.sin(a),0));r=Vector((f.y,-f.x,0));P=lambda F,z,R=0:tuple(f*F+r*R+Vector((0,0,z)))
        for c in(-.85,.85):
            pts=[P(c+.5*math.cos(i/14*6.283),.5+.5*math.sin(i/14*6.283)) for i in range(15)]
            for p,q in zip(pts,pts[1:]):limb(p,q,.075,black)
            for i in range(0,14,2):limb(P(c,.5),pts[i],.015,chrome)
        for p,q in [((-.85,.5),(-.1,.45)),((-.1,.45),(-.35,1.15)),((-.85,.5),(-.35,1.15)),((-.35,1.15),(.55,1.15)),((-.1,.45),(.55,1.15)),((.55,1.25),(.85,.5))]:
            limb(P(*p),P(*q),.065,red)
        limb(P(.55,1.15),P(.5,1.4),.05,chrome);limb(P(.5,1.4,-.35),P(.5,1.4,.35),.045,black);limb(P(-.5,1.25),P(-.25,1.25),.09,black)
        if rider:
            n=set(S.collection.objects);person(0,0,a,False,(.6,.05,.02),1.25,.22)
            for o in [o for o in S.collection.objects if o not in n]:o.location=o.location+f*-.25+Vector((0,0,.45))
    camera((0,0,.8),4.0)
    for name,rider in(('rad',False),('radfahrer',True)):
        sheet=Image.new('RGBA',(1600,200))
        for d in range(8):
            random.seed(7);sheet.paste(snap(lambda:bike(-d*math.pi/4,rider),200),(d*200,0))
        sheet.save(OUT+name+'.png',optimize=True)
    # Waffen, liegend
    def B(x,y,l,w,m,z=.25,h=.22):box(x,y,z,l,w,h,m)
    def pistole():B(.1,.15,1.1,.28,steel);B(-.3,-.2,.3,.6,black)
    def mp():B(0,.1,1.4,.35,black);B(.9,.15,.5,.14,steel);B(.1,-.35,.25,.7,steel);B(-.5,-.2,.28,.5,black);B(-.9,.15,.5,.14,black)
    def schrot():B(.35,.2,1.7,.14,steel);B(.35,.02,1.7,.14,steel);B(.55,-.02,.6,.26,woodg);B(-.55,.08,.5,.34,black);B(-1.1,-.02,.8,.4,woodg)
    def sturm():B(0,.1,1.3,.36,olive);B(1.05,.15,.9,.12,black);B(.2,-.35,.3,.65,black);B(-.45,-.2,.25,.45,black);B(-1.0,.05,.75,.32,olive);B(.1,.38,.7,.1,black)
    def jagd():B(.55,.12,2.0,.12,steel);B(-.1,.02,1.2,.26,woodg);B(-1.0,-.08,.8,.4,woodg);B(0,.36,.9,.2,black)
    def granat():limb((-.1,.1,.35),(1.1,.1,.35),.27,black);B(-.35,.05,.7,.5,olive);B(-1.0,-.05,.7,.3,olive);limb((-.2,-.1,.25),(-.2,-.55,.25),.3,steel)
    camera((0,0,.2),3.3)
    sheet=Image.new('RGBA',(768,128))
    for i,fn in enumerate((pistole,mp,schrot,sturm,jagd,granat)):sheet.paste(snap(fn,128),(i*128,0))
    sheet.save(OUT+'waffen.png',optimize=True);sys.exit()
if '--titel' in sys.argv:
    random.seed(5)
    def at(px,py):return B3((px,py))[:2]
    hero=at(1222,431);
    person(*hero,math.radians(195),False,(.55,.03,.02),1.15,.22);
    for k,(px,py) in enumerate([(1196,430),(1190,441),(1182,427),(1174,437),(1168,430),(1201,444),(1160,442)]):
        q=at(px,py);person(*q,math.atan2(hero[1]-q[1],hero[0]-q[0])+random.uniform(-.2,.2),True,[(.08,.16,.35),(.35,.28,.12),(.22,.05,.28)][k%3],1.15,.22)
    cam=bpy.data.cameras.new('t');cam.lens=32;cam.clip_end=4000;co=bpy.data.objects.new('t',cam);S.collection.objects.link(co);S.camera=co
    pos=Vector((*at(1262,437),4.2));tg=Vector((*at(1200,414),3.0));co.location=pos;co.rotation_euler=(tg-pos).to_track_quat('-Z','Y').to_euler()
    l=bpy.data.lights.new('m','AREA');l.color=(.5,.65,1);l.energy=900;l.size=4;o=bpy.data.objects.new('m',l);o.location=(*at(1225,445),7);S.collection.objects.link(o)
    bg.inputs[0].default_value=(.2,.14,.3,1)
    render(TMP+'titel.png',1600,900,64);Image.open(TMP+'titel.png').convert('RGB').save(OUT+'titel.jpg',quality=86);sys.exit()
S.render.use_persistent_data=True
if '--figuren' not in sys.argv:
  big=Image.new('RGB',(MW,MH))
  for j in range(5):
      for i in range(10):
          co=camera(((i*TW+TW/2)/PPM,-(j*TH+TH/2)/PPM/K,0),TW/PPM) if TW>=TH else camera(((i*TW+TW/2)/PPM,-(j*TH+TH/2)/PPM/K,0),TH/PPM)
          render(TMP+'t.png',TW,TH,20);big.paste(Image.open(TMP+'t.png').convert('RGB'),(i*TW,j*TH));bpy.data.objects.remove(co);print('KACHEL',i,j,flush=True)
  big.save(OUT+'map.jpg',quality=82)
  big.resize((MW//16,MH//16),Image.LANCZOS).save(OUT+'mini.jpg',quality=88)
# Figuren
bpy.data.batch_remove([o for o in S.collection.objects if o.type=='MESH' or (o.type=='LIGHT' and o.data.type!='SUN')])
SPR=200;SW=4.0
def figure(a,zombie,shirt,phase):
    before=set(S.collection.objects);legs=[0,.22,0,-.22][phase]
    person(0,0,a,zombie,shirt,1.4,legs)
    return [o for o in S.collection.objects if o not in before]
kinds=[('held',False,(.6,.05,.02)),('z1',True,(.08,.16,.35)),('z2',True,(.35,.28,.12)),('z3',True,(.22,.05,.28))]
camera((0,0,1.2*1),SW)
# Fussboden faengt nur den Schatten
ground=obj([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],grass);ground.is_shadow_catcher=True
for name,z,col in kinds:
    sheet=Image.new('RGBA',(SPR*5,SPR*8))
    for d in range(8):
        a=-d*math.pi/4
        for f in range(5):
            random.seed(7)
            objs=figure(a,z,col,f%4)
            if f==4:   # liegend
                for o in objs:
                    p=o.location.copy();o.location=(p.x*.3+math.cos(a)*(p.z-1),p.y*.3+math.sin(a)*(p.z-1),.25)
                    if o.rotation_mode=='QUATERNION':
                        from mathutils import Quaternion
                        o.rotation_quaternion=Quaternion((-math.sin(a),math.cos(a),0),math.pi/2)@o.rotation_quaternion
            render(TMP+'f.png',SPR,SPR,16,True);sheet.paste(Image.open(TMP+'f.png'),(f*SPR,d*SPR))
            for o in objs:bpy.data.objects.remove(o)
    sheet.save(OUT+name+'.png',optimize=True);print('FIGUR',name,flush=True)
