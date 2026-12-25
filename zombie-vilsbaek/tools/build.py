import bpy,bmesh,math,random,json,os,sys,xml.etree.ElementTree as ET
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));OUT=HERE+'/../assets/';TMP='/tmp/zv/';os.makedirs(TMP,exist_ok=True)
from mathutils import Vector
random.seed(3)
x=ET.parse(HERE+'/map.osm').getroot()
N={n.get('id'):((float(n.get('lon'))-9.4001)*111320*math.cos(math.radians(54.916)),(float(n.get('lat'))-54.916)*111320) for n in x.findall('node')}
W=[({t.get('k'):t.get('v') for t in w.findall('tag')},[N[n.get('ref')] for n in w.findall('nd')]) for w in x.findall('way')]
B=[p[:-1] for t,p in W if 'building' in t]
cen=lambda p:(sum(a for a,b in p)/len(p),sum(b for a,b in p)/len(p))
C=[cen(p) for p in B]
# dichtester Ortsteil
c=max(C,key=lambda a:sum(math.dist(a,b)<70 for b in C))
near=[b for b in C if math.dist(c,b)<70]; c=cen(near)
print(len(B),len(near))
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
obj([(-900,-900,0),(900,-900,0),(900,900,0),(-900,900,0)],[(0,1,2,3)],grass)
roads=[]
for t,p in W:
    if 'highway' in t:
        wd=6 if t['highway'] not in('track','path','service','footway') else 3
        for a,b in zip(p,p[1:]):
            roads.append((a,b,wd));d=Vector(b)-Vector(a)
            if d.length<.1:continue
            n=Vector((-d.y,d.x)).normalized()*wd/2;z=.02+random.random()*.01
            obj([(*(Vector(q)),z) for q in(Vector(a)-n,Vector(b)-n,Vector(b)+n,Vector(a)+n)],[(0,1,2,3)],road if wd==6 else dirt)
            for q in(a,):obj([(q[0]+wd/2*math.cos(i/12*6.283),q[1]+wd/2*math.sin(i/12*6.283),z-.005) for i in range(12)],[tuple(range(12))],road if wd==6 else dirt)
    if t.get('landuse') in('farmland','farmyard'):
        obj([(*q,.005 if t['landuse']=='farmland' else .012) for q in p[:-1]],[tuple(range(len(p)-1))],mat((.22,.15,.04),(.32,.23,.07),.3) if t['landuse']=='farmland' else dirt)
HOUSES=[];TREES=[]
for p in B:
    cx,cy=cen(p)
    if math.dist(c,(cx,cy))>175:continue
    n0=len(S.collection.objects)
    e=max(zip(p,p[1:]+p[:1]),key=lambda s:math.dist(*s));a=math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0])
    u=Vector((math.cos(a),math.sin(a)));v=Vector((-u.y,u.x));O=Vector((cx,cy))
    U=[(Vector(q)-O).dot(u) for q in p];V=[(Vector(q)-O).dot(v) for q in p]
    O+=u*(max(U)+min(U))/2+v*(max(V)+min(V))/2;L=max(U)-min(U);D=max(V)-min(V)
    h=2.8;r=min(D*.42,3.5);wm=random.choice(brick);rm=random.choice(roof)
    P=lambda i,j,z:(*(O+u*i+v*j),z)
    box(*O,h/2,L,D,h,wm,a)
    l,d=L/2+.4,D/2+.45
    obj([P(-l,-d,h),P(l,-d,h),P(l,0,h+r),P(-l,0,h+r),P(-l,d,h),P(l,d,h)],[(0,1,2,3),(3,2,5,4)],rm)
    for s in(-1,1):obj([P(s*L/2,-D/2,h),P(s*L/2,D/2,h),P(s*L/2,0,h+r*.93)],[(0,1,2)],wm)
    k=-L/2
    while k<L/2:   # Dachziegelreihen
        k+=.7
        for s in(-1,1):obj([P(k,s*d,h+.04),P(k+.08,s*d,h+.04),P(k+.08,0,h+r+.04),P(k,0,h+r+.04)],[(0,1,2,3)],rm)
    if L>7:box(*(O+u*L*.25),h+r,.7,.7,1.6,brick[0],a)
    for s in(-1,1):
        n=max(1,int(L/3))
        for i in range(n):
            q=O+u*(-L/2+(i+.5)*L/n)+v*s*(D/2+.02)
            box(*q,1.55,1.15,.06,1.25,white,a);box(*(q+v*s*.04),1.55,.95,.04,1.05,win if random.random()<.25 else dark,a);box(*(q+v*s*.07),1.55,.06,.02,1.05,white,a)
    HOUSES.append((p,[tuple(o.matrix_world@v.co) for o in list(S.collection.objects)[n0:] for v in o.data.vertices]))
def inroad(q,m=3):
    q=Vector(q)
    for a,b,w in roads:
        a,b=Vector(a),Vector(b);d=b-a;t=max(0,min(1,(q-a).dot(d)/max(d.length_squared,1e-6)))
        if (a+d*t-q).length<w/2+m:return True
    return False
def free(q,m):return not inroad(q) and all(math.dist(q,b)>m for b in C)
def ico(x,y,z,r,m,sq=1,sub=2,j=.18):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
    for w in bm.verts:w.co*=1+random.uniform(-j,j);w.co.z*=sq
    me=bpy.data.meshes.new('i');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('i',me);me.materials.append(m);o.location=(x,y,z);S.collection.objects.link(o)
def around(R):return (c[0]+random.uniform(-R,R),c[1]+random.uniform(-R,R))
for _ in range(1100):
    q=around(130)
    if free(q,11):
        if any(math.dist(q,t)<4 for t in TREES):continue
        TREES.append(q);lm=random.choice(leaf);box(*q,1.2,.4,.4,2.4,wood)
        for i in range(7):ico(q[0]+random.uniform(-1.3,1.3),q[1]+random.uniform(-1.3,1.3),3+random.uniform(-.6,1.2),random.uniform(.9,1.6),lm,1,3)
for _ in range(16000):
    q=around(125)
    if free(q,8):ico(*q,.1,random.uniform(.12,.35),leaf[0],.8,1,.5)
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
def light(t,col,e,loc=(0,0,0),rot=(0,0,0)):
    l=bpy.data.lights.new('l',t);l.color=col;l.energy=e;o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=rot;S.collection.objects.link(o);return o
light('SUN',(1,.55,.28),4.5,rot=(math.radians(62),0,math.radians(-65))).data.angle=.03
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.16,.22,.45,1);bg.inputs[1].default_value=.9

EL=math.radians(48);K=math.sin(EL);KZ=math.cos(EL)
PPM=20;WW,WH=220,200;X0,Y1=c[0]-WW/2,c[1]+WH/2
def camera(tg,width):
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=width;cam.clip_end=2000
    co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co
    off=Vector((0,-KZ,K))*400;co.location=Vector(tg)+off;co.rotation_euler=(-off).to_track_quat('-Z','Y').to_euler();return co
S.render.engine='CYCLES';S.cycles.use_denoising=True
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.35
def render(path,w,h,samples,alpha=False):
    S.render.resolution_x,S.render.resolution_y=w,h;S.cycles.samples=samples;S.render.film_transparent=alpha
    S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA' if alpha else 'RGB'
    S.render.filepath=path;bpy.ops.render.render(write_still=True)
# Karte in Kacheln
TW,TH=1100,991;MW=WW*PPM;MH=round(WH*K*PPM)
def mapimg():
    big=Image.new('RGB',(MW,MH))
    for j in range(math.ceil(MH/TH)):
        for i in range(math.ceil(MW/TW)):
            u=i*TW+TW/2;v=j*TH+TH/2
            co=camera((X0+u/PPM,Y1-v/PPM/K,0),TW/PPM)
            render(TMP+'t.png',TW,TH,24);big.paste(Image.open(TMP+'t.png').convert('RGB'),(i*TW,j*TH));bpy.data.objects.remove(co)
            print('KACHEL',i,j,flush=True)
    big.save(OUT+'map.jpg',quality=86)
def hull(pts):
    pts=sorted(set(pts))
    def half(P):
        H=[]
        for p in P:
            while len(H)>1 and (H[-1][0]-H[-2][0])*(p[1]-H[-2][1])-(H[-1][1]-H[-2][1])*(p[0]-H[-2][0])<=0:H.pop()
            H.append(p)
        return H[:-1]
    return half(pts)+half(pts[::-1])
L=lambda x,y:[round(x-X0,2),round(Y1-y,2)]
data={'w':WW,'h':WH,'ppm':PPM,'k':K,
 'houses':[{'p':[L(*q) for q in p],'hull':hull([(round((v[0]-X0)*PPM),round(((Y1-v[1])*K-v[2]*KZ)*PPM)) for v in vs])} for p,vs in HOUSES],
 'trees':[L(*t) for t in TREES],
 'roads':[[L(*a),L(*b),w] for a,b,w in roads if abs(a[0]-c[0])<130 and abs(a[1]-c[1])<120]}
open(OUT+'data.js','w').write('const WORLD='+json.dumps(data,separators=(',',':'))+';')
mapimg()
# Figuren
for o in list(S.collection.objects):
    if o.type=='MESH':bpy.data.objects.remove(o)
SPR=160;SW=4.0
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
