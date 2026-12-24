# Modelliert alle Figuren von Aschenmark in Blender (bpy) und schreibt src/figuren.json
import bpy, bmesh, json, base64, math, random, struct, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
random.seed(7)
def rgb(h): return ((h>>16&255)/255,(h>>8&255)/255,(h&255)/255)
def mul(c,f): return tuple(min(1,x*f) for x in c)

def sphere(bm,p,r,s=(1,1,1),sub=3):
    m=Matrix.Translation(p)@Matrix.Diagonal((r*s[0],r*s[1],r*s[2],1))
    return bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1,matrix=m)['verts']
def cap(a,ra,b,rb,s=(1,1,1)):
    "verjüngte Kapsel = Hülle zweier Kugeln"
    bm=bmesh.new()
    sphere(bm,Vector(a),ra,s); sphere(bm,Vector(b),rb,s)
    r=bmesh.ops.convex_hull(bm,input=bm.verts)
    bmesh.ops.delete(bm,geom=[v for v in r['geom_interior'] if isinstance(v,bmesh.types.BMVert) and v.is_valid],context='VERTS')
    return bm
def ball(p,r,s=(1,1,1)):
    bm=bmesh.new(); sphere(bm,Vector(p),r,s); return bm
def box(p,size,rot=(0,0,0),bevel=.012):
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Diagonal((*size,1)))
    if bevel: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bevel,min(size)*.4),segments=2,affect='EDGES')
    R=Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')
    bmesh.ops.transform(bm,matrix=Matrix.Translation(p)@R,verts=bm.verts); return bm
def ring(p,R,r,sx=1,sz=1,n=40,m=8):
    bm=bmesh.new(); V=[]
    for i in range(n):
        a=i/n*math.tau
        V.append([bm.verts.new(Vector(p)+Vector((math.cos(a)*(R+r*math.cos(b))*sx,r*math.sin(b),math.sin(a)*(R+r*math.cos(b))*sz))) for b in [j/m*math.tau for j in range(m)]])
    for i in range(n):
        for j in range(m): bm.faces.new((V[i][j],V[i][(j+1)%m],V[(i+1)%n][(j+1)%m],V[(i+1)%n][j]))
    return bm

def obj(bm):
    me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); return o
def evaluated(o):
    dg=bpy.context.evaluated_depsgraph_get()
    return bpy.data.meshes.new_from_object(o.evaluated_get(dg))

class Node:
    def __init__(s,pos=(0,0,0)): s.pos=list(pos); s.meshes=[]; s.kids=[]; s.parts={}
    def child(s,pos):
        n=Node(pos); s.kids.append(n); return n
    def soft(s,key,color,*bms,voxel=.02,smooth=4,tris=2500,rough=0,shade=None):
        "Formen verschmelzen (Voxel-Remesh), glätten, reduzieren"
        all_=bmesh.new()
        for b in bms:
            me=bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); all_.from_mesh(me); bpy.data.meshes.remove(me)
        o=obj(all_)
        m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=voxel
        if smooth: m=o.modifiers.new('s','SMOOTH'); m.iterations=smooth; m.factor=.6
        me=evaluated(o); n=sum(len(p.vertices)-2 for p in me.polygons)
        if n>tris:
            o2=bpy.data.objects.new('d',me); bpy.context.scene.collection.objects.link(o2)
            d=o2.modifiers.new('d','DECIMATE'); d.ratio=tris/n; me=evaluated(o2); bpy.data.objects.remove(o2)
        bpy.data.objects.remove(o)
        bm=bmesh.new(); bm.from_mesh(me)
        if rough:
            bm.normal_update()
            for v in bm.verts: v.co+=v.normal*noise.fractal(v.co*7,.7,2,3)*rough
        s.add(bm,color,shade)
    def add(s,bm,color,shade=None,glow=False):
        bmesh.ops.triangulate(bm,faces=bm.faces)
        bm.verts.index_update()
        V=[v.co.copy() for v in bm.verts]; F=[[v.index for v in f.verts] for f in bm.faces]
        C=[rgb(color) if shade is None else shade(v,rgb(color)) for v in V]
        s.meshes.append((V,F,C,glow)); bm.free()
    def hard(s,color,*bms):
        for b in bms: s.add(b,color)
    def glow(s,color,*bms):
        for b in bms: s.add(b,color,glow=True)

# ---------- Ausgabe mit eingebackener Umgebungsverdeckung ----------
def world(n,off,out):
    p=off+Vector(n.pos)
    for V,F,C,g in n.meshes: out.append(([v+p for v in V],F))
    for k in n.kids: world(k,p,out)
DIRS=[]
for i in range(24):
    z=1-(i+.5)/24; r=math.sqrt(1-z*z); a=i*2.39996; DIRS.append(Vector((math.cos(a)*r,math.sin(a)*r,z)))
def pack(n,off,tree):
    p=off+Vector(n.pos); d={'p':n.pos,'k':[pack(k,p,tree) for k in n.kids]}
    for glow in (False,True):
        V=[];F=[];C=[]
        for v,f,c,g in n.meshes:
            if g!=glow: continue
            base=len(V)
            bm=bmesh.new(); vs=[bm.verts.new(x) for x in v]
            for t in f:
                try: bm.faces.new([vs[i] for i in t])
                except ValueError: pass
            bm.normal_update()
            for i,x in enumerate(vs):
                ao=1
                if not glow and x.normal.length>.1:
                    q=x.normal.to_track_quat('Z','Y'); o=x.co+p+x.normal*.006
                    hit=sum(1 for r in DIRS if tree.ray_cast(o,q@r,.22)[0] is not None)
                    ao=1-.62*hit/len(DIRS)
                grain=1+noise.noise((x.co+p)*23)*.09
                V.append(v[i]); C.append([max(0,min(255,int(k*ao*(1 if glow else grain)*255))) for k in c[i]])
            F+=[[base+i for i in t] for t in f]; bm.free()
        if V:
            assert len(V)<65536
            d['g' if glow else 'm']=[base64.b64encode(struct.pack('<%dh'%(len(V)*3),*[int(round(c*4000)) for v in V for c in v])).decode(),
              base64.b64encode(bytes(x for c in C for x in c)).decode(), base64.b64encode(struct.pack('<%dH'%(len(F)*3),*[i for t in F for i in t])).decode()]
    return d
def export(root):
    meshes=[]; world(root,Vector(),meshes)
    V=[];F=[]
    for v,f in meshes:
        b=len(V); V+=v; F+=[[b+i for i in t] for t in f]
    return pack(root,Vector(),BVHTree.FromPolygons(V,F))

# ---------- Mensch ----------
def human(body,skin=0xe8b592,hair=0x5a3418,leg=0x4a3d32,plate=None,robe=False,hood=None,beard=None,hat=None,apron=None,gem=0x3fd0ff,glove=None,helm=None):
    g=Node(); gold=0xd8ac3c; leather=0x5a3a20; boot=0x3a2614; dark=int(''.join('%02x'%int(c*150) for c in rgb(body)),16); steel=plate or dark; glove=glove or skin
    fold=lambda v,c: mul(c,1+.16*math.sin(math.atan2(v.z,v.x)*14+v.y*3)*max(0,min(1,(1.15-v.y)*2)))
    # Rumpf: Brustkorb, Taille, Becken
    g.soft('torso',body,cap((-.17,1.64,0),.2,(.17,1.64,0),.2,(1,1,.82)),cap((0,1.62,0),.27,(0,1.2,0),.21,(1.12,1,.78)),ball((-.12,1.63,.09),.15,(1,.8,.8)),ball((.12,1.63,.09),.15,(1,.8,.8)),
        cap((0,1.2,0),.21,(0,.98,0),.25,(1.12,1,.78)),voxel=.022,tris=3200)
    g.soft('skirt',body,cap((0,1.02,0),.27,(0,.74,0),.31,(1.1,.55,.8)),voxel=.02,tris=1500,shade=fold)
    g.hard(gold,ring((0,.7,0),.315,.02,1.12,.82),ring((0,1.86,.02),.14,.026,1.1,1))
    g.hard(leather,ring((0,1.06,0),.262,.042,1.13,.82))
    g.hard(gold,box((0,1.06,.262),(.14,.12,.04)),box((0,1.06,.288),(.05,.04,.02)))
    g.hard(leather,box((.01,1.47,.246),(.07,.78,.028),(-.06,0,.66)),box((.27,.9,.2),(.17,.2,.1),(0,.35,0),.04))
    g.hard(gold,ball((.29,.93,.262),.025),ball((0,1.66,.262),.05,(1,1.2,.5))); g.glow(gem,ball((0,1.66,.29),.028))
    for i in range(20):
        a=i/20*math.tau; g.hard(gold,ball((math.sin(a)*.34,1.06,math.cos(a)*.248),.017))
    for i in range(6): g.hard(0xc8a870,box((0,1.2+i*.065,.232+i*.004),(.11,.013,.013),(0,0,.45 if i%2 else -.45),0))
    # Hals und Kopf
    face=lambda v,c: (c[0]*.99,c[1]*.96,c[2]*.95) if (abs(abs(v.x)-.14)<.07 and abs(v.y-2.19)<.05 and v.z>.14) else c
    g.soft('head',skin,cap((0,1.82,0),.155,(0,2.08,.02),.125),ball((0,2.27,0),.235,(.93,1.05,.98)),cap((0,2.16,.05),.155,(0,2.11,.11),.075,(1.05,.8,1)),
        ball((-.11,2.2,.125),.075),ball((.11,2.2,.125),.075),cap((0,2.29,.215),.022,(0,2.205,.243),.027),ball((-.022,2.198,.228),.017),ball((.022,2.198,.228),.017),cap((-.1,2.09,.1),.05,(0,2.04,.19),.045),cap((.1,2.09,.1),.05,(0,2.04,.19),.045),
        cap((-.15,2.325,.175),.04,(.15,2.325,.175),.04,(1,.7,.8)),ball((-.235,2.245,-.01),.062,(.45,1.1,.8)),ball((.235,2.245,-.01),.062,(.45,1.1,.8)),voxel=.0115,smooth=3,tris=4200,shade=face)
    for x in (-1,1):
        g.hard(0xf4f0ea,ball((x*.088,2.27,.19),.046,(1.15,.75,.75)))
        g.hard(0x2a6a9a,ball((x*.088,2.27,.222),.024,(1,1,.45))); g.hard(0x08080c,ball((x*.088,2.27,.232),.012,(1,1,.4))); g.hard(0xffffff,ball((x*.08,2.279,.237),.006))
        g.soft('lid',skin,cap((x*.038,2.288,.215),.014,(x*.09,2.305,.228),.015),cap((x*.09,2.305,.228),.015,(x*.142,2.285,.212),.013),voxel=.007,tris=260)
        g.hard(hair,cap((x*.035,2.343,.243),.016,(x*.145,2.355,.205),.009))
    g.hard(0x9a5e52,cap((-.052,2.128,.222),.011,(0,2.133,.238),.017),cap((0,2.133,.238),.017,(.052,2.128,.222),.011))
    g.hard(0xa86c5e,cap((-.038,2.103,.222),.012,(.038,2.103,.222),.012))
    strands=lambda col,pts: g.soft('hair',col,*[cap(a,ra,b,rb) for a,ra,b,rb in pts],voxel=.015,smooth=1,tris=3800,shade=lambda v,c: mul(c,1+.35*noise.noise(Vector((v.x*40,v.y*9,v.z*40)))))
    if beard is not None:
        L=[]
        for i in range(60):
            a=(random.random()-.5)*2.4; y=2.13-random.random()*.07; st=(math.sin(a)*.17,y,math.cos(a)*.17+.04)
            L.append((st,.028,(st[0]*.75,y-.1-.14*math.cos(a)-random.random()*.04,st[2]+.03),.006))
        L+=[((0,2.168,.25),.024,(-.13,2.11,.2),.006),((0,2.168,.25),.024,(.13,2.11,.2),.006)]
        strands(beard,L)
    if hood is not None:
        g.soft('hood',hood,ball((0,2.34,-.075),.29,(1,1,1)),cap((0,2.34,-.1),.24,(0,2.05,-.2),.12),cap((-.24,2.2,.03),.07,(-.14,2.5,.1),.08),cap((.24,2.2,.03),.07,(.14,2.5,.1),.08),cap((-.14,2.5,.1),.08,(.14,2.5,.1),.08),voxel=.018,tris=2200,rough=.006)
        strands(hair,[((x*.16,2.42,.14),.035,(x*(.2+random.random()*.05),2.0-random.random()*.15,.17),.008) for x in (-1,1) for i in range(7)])
    elif helm is not None:
        g.soft('helm',helm,ball((0,2.42,-.025),.272,(1.03,.7,1.06)),cap((0,2.36,-.09),.23,(0,2.16,-.14),.19,(1.05,.8,.75)),voxel=.014,smooth=3,tris=2600)
        g.soft('gorget',helm,cap((0,1.86,.01),.19,(0,1.97,.02),.14,(1.05,1,.95)),voxel=.014,smooth=2,tris=900)
        g.hard(gold,ring((0,1.99,.02),.136,.015,1.05,.95))
        g.hard(gold,ring((0,2.375,-.012),.268,.022,1.03,1.06),cap((0,2.38,.272),.026,(0,2.55,.19),.014),cap((0,2.55,.19),.014,(0,2.61,-.03),.014))
        for x in (-1,1):
            g.hard(helm,cap((x*.245,2.34,.05),.06,(x*.19,2.1,.13),.034,(.45,1,1)))
            for i in range(3): g.hard(gold,ball((x*(.272-i*.008),2.36-i*.085,.09+i*.012),.015))
        g.soft('plume',0xb82a24,*[cap((0,2.6,.08-i*.085),.035,(0,2.72-i*.055,-.06-i*.11),.012,(.8,1,1)) for i in range(5)],cap((0,2.6,.05),.04,(0,2.58,-.2),.035),voxel=.012,smooth=1,tris=1200,rough=.012)
    else:
        L=[]
        for i in range(150):
            a=random.random()*math.tau; h=random.random()**.6
            top=Vector((math.sin(a)*.15*h,2.5-h*h*.06,math.cos(a)*.14*h-.03))
            front=math.cos(a)>.55
            end=Vector((math.sin(a)*(.25+random.random()*.02),2.40 if front else 2.17-random.random()*.08 if math.cos(a)<-.2 else 2.27,math.cos(a)*.245-.035))
            L.append((top,.048,end,.008))
        strands(hair,L)
    if hat is not None:
        g.soft('hat',hat,cap((0,2.46,0),.4,(0,2.47,0),.4,(1,.09,1)),cap((0,2.47,0),.25,(0,2.68,-.02),.2,(1,.8,1)),voxel=.016,tris=1500,rough=.004)
        g.hard(gold,ring((0,2.51,0),.252,.022))
    if apron is not None: g.soft('apron',apron,cap((0,1.32,.215),.13,(0,.72,.27),.2,(1.15,1,.22)),voxel=.014,tris=900,shade=fold); g.hard(leather,ring((0,1.04,0),.268,.022,1.14,.85))
    if robe:
        g.soft('robe',body,cap((0,1.0,0),.27,(0,.16,0),.47,(1.05,.3,.9)),cap((0,.95,0),.27,(0,.25,0),.42,(1.05,1,.85)),voxel=.024,tris=2600,shade=fold)
        g.hard(gold,ring((0,.14,0),.485,.026,1.05,.9),box((0,.62,.385),(.11,.82,.02),(-.19,0,0)))
    # Schultern
    for x in (-1,1):
        for i in range(3):
            g.soft('pauldron',steel,ball((x*(.45+i*.035),1.84-i*.075,0),.19-i*.022,(1.05,.55,1)),voxel=.016,smooth=2,tris=500)
            g.hard(gold,ring((x*(.45+i*.035),1.81-i*.075,0),.17-i*.02,.012,1.05,1,28,6))
        g.hard(gold,cap((x*.47,1.93,0),.028,(x*.53,2.01,0),.004))
    # Arme
    g.arms=[]
    for s in (-1,1):
        a=g.child((s*.51,1.76,0))
        a.soft('up',body,cap((0,0,0),.13,(s*.02,-.38,0),.092),ball((0,-.12,0),.118),voxel=.016,tris=900,shade=fold if robe else None)
        a.soft('fore',skin,cap((s*.02,-.38,0),.09,(0,-.72,.01),.062),ball((s*.015,-.47,0),.09),voxel=.014,tris=600)
        a.soft('bracer',leather,cap((s*.008,-.52,.005),.098,(0,-.69,.01),.078),voxel=.012,tris=600,rough=.004)
        for y,r in ((-.53,.096),(-.61,.09),(-.68,.082)): a.hard(gold if y!=-.61 else boot,ring((s*.006,y,.008),r,.011,1,1,24,6))
        a.soft('elbow',steel,ball((s*.02,-.39,-.04),.085),voxel=.012,tris=300)
        H=[cap((0,-.72,.012),.062,(0,-.82,.022),.068,(1.05,1,.72)),cap((-s*.055,-.76,.04),.03,(-s*.1,-.85,.07),.02)]
        for i in range(4):
            x=(i-1.5)*.033; H+= [cap((x,-.845,.025),.019,(x,-.905,.045),.0175),cap((x,-.905,.045),.0175,(x,-.93,.085),.0145)]
        a.soft('hand',glove,*H,voxel=.0075,smooth=2,tris=1500)
        g.arms.append(a)
    # Beine
    g.legs=[]
    for s in (-1,1):
        l=g.child((s*.19,.94,0))
        l.soft('thigh',leg,cap((0,.02,0),.155,(0,-.42,0),.108),ball((0,-.14,.015),.13),voxel=.018,tris=800,shade=fold)
        l.hard(boot,ring((0,-.15,0),.138,.016,1,1,28,6))
        k=l.child((0,-.42,0))
        k.soft('shin',leg,cap((0,0,0),.11,(0,-.3,0),.078),ball((0,-.11,-.025),.105),voxel=.015,tris=600)
        k.soft('boot',boot,cap((0,-.2,-.005),.124,(0,-.44,0),.105),cap((0,-.45,0),.1,(0,-.47,.17),.082),ball((0,-.47,.03),.11),voxel=.013,tris=1600,rough=.005)
        k.hard(leather,ring((0,-.2,-.004),.128,.024,1,1,28,6),ring((0,-.38,0),.112,.017,1,1,28,6))
        k.hard(0x1c120a,box((0,-.545,.085),(.21,.038,.38),(0,0,0),.018))
        k.hard(gold,box((0,-.38,.122),(.07,.055,.02)))
        k.soft('knee',steel,ball((0,.0,.075),.088,(1,1.15,.7)),voxel=.01,tris=350); k.hard(gold,cap((0,0,.12),.022,(0,0,.17),.003))
        for i in range(4): k.hard(0xc8b080,box((0,-.24-i*.03,.118),(.1,.011,.011),(0,0,.45 if i%2 else -.45),0))
        l.knee=k; g.legs.append(l)
    return g

# ---------- Held (eigener Entwurf, heroische Proportionen) ----------
def held():
    g=Node(); skin=0xdca07a; hair=0x17141c; pants=0x2b3552; sash=0xc8862a; leather=0x4a2c1a; steel=0x8d9bb0; bronze=0xb98a48; boot=0x39404e
    E=lambda x,y,z,r,s=(1,1,1): ball((x,y,z),r,s)
    lines=lambda v,c: mul(c,.8) if v.z>.1 and ((abs(v.x)<.011 and v.y<1.72) or (v.y<1.53 and min(abs(v.y-h) for h in (1.21,1.31,1.41,1.515))<.008 and abs(v.x)<.15)) else c
    T=[cap((0,1.72,-.02),.2,(0,1.25,0),.165,(1.15,1,.72)),cap((0,1.3,0),.17,(0,1.04,0),.2,(1.08,1,.76)),cap((-.24,1.76,-.02),.14,(.24,1.76,-.02),.14,(1,1,.8))]
    for x in (-1,1):
        T+=[E(x*.135,1.655,.085,.135,(1.15,.8,.62)),cap((x*.05,1.93,-.05),.07,(x*.3,1.8,-.04),.075),cap((x*.25,1.66,-.05),.1,(x*.13,1.28,-.02),.06),E(x*.11,1.6,-.1,.12,(1,1.2,.55))]
        for i,y in enumerate((1.465,1.36,1.262)): T.append(E(x*.064,y,.12-i*.003,.058,(1.05,.82,.55)))
        T.append(cap((x*.2,1.4,.02),.055,(x*.11,1.12,.09),.035))
    g.soft('torso',skin,*T,voxel=.0105,smooth=2,tris=7000,shade=lines)
    g.soft('neck',skin,cap((0,1.85,-.02),.125,(0,2.07,.0),.092),cap((-.07,1.86,.06),.03,(-.075,2.06,.03),.028),cap((.07,1.86,.06),.03,(.075,2.06,.03),.028),voxel=.012,tris=900)
    # Kopf
    H=2.21
    g.soft('head',skin,E(0,H+.025,-.01,.172,(.95,1.05,1.02)),cap((0,H-.05,.03),.118,(0,H-.115,.075),.06,(1.05,.9,1)),cap((-.092,H-.085,.05),.042,(0,H-.145,.14),.035),cap((.092,H-.085,.05),.042,(0,H-.145,.14),.035),
        E(-.085,H-.02,.095,.055),E(.085,H-.02,.095,.055),cap((0,H+.045,.16),.015,(0,H-.028,.188),.019),E(-.017,H-.033,.174,.013),E(.017,H-.033,.174,.013),cap((-.11,H+.063,.125),.03,(.11,H+.063,.125),.03,(1,.7,.8)),
        E(-.17,H,-.015,.045,(.45,1.15,.8)),E(.17,H,-.015,.045,(.45,1.15,.8)),voxel=.0085,smooth=2,tris=4200,shade=lambda v,c: mul(c,.72) if v.y<H-.055 and v.z>.02 and abs(v.y-(H-.082))>.02 else c)
    for x in (-1,1):
        g.hard(0xf2eee8,E(x*.062,H+.02,.14,.029,(1.25,.62,.7))); g.hard(0x4a7a48,E(x*.061,H+.02,.159,.014,(1,1,.45))); g.hard(0x07070a,E(x*.061,H+.02,.165,.007,(1,1,.4)))
        g.hard(skin,cap((x*.028,H+.036,.158),.008,(x*.098,H+.042,.152),.007))
        g.hard(hair,cap((x*.022,H+.064,.175),.0115,(x*.075,H+.078,.166),.011),cap((x*.075,H+.078,.166),.011,(x*.118,H+.066,.135),.005))
    g.hard(0x9c5c52,cap((-.037,H-.072,.162),.008,(0,H-.069,.176),.012),cap((0,H-.069,.176),.012,(.037,H-.072,.162),.008),cap((-.026,H-.093,.162),.009,(.026,H-.093,.162),.009))
    L=[]
    for i in range(120):
        x=(random.random()-.5)*2; z=.13-random.random()*.19
        top=(x*.12,H+.19-abs(x)*.05,z); L.append(cap(top,.032,(x*.16+random.random()*.02,H+.14-abs(x)*.09+(.07 if z>.06 else 0),z-.13-random.random()*.06),.006))
    for i in range(70):
        a=math.pi*(.55+random.random()*.9); y=H+.09-random.random()*.05
        L.append(cap((math.sin(a)*.155,y,math.cos(a)*.155),.032,(math.sin(a)*.165,y-.12-random.random()*.09,math.cos(a)*.165-.01),.006))
    g.soft('hair',hair,*L,voxel=.0095,smooth=1,tris=5000,shade=lambda v,c: mul(c,1+.7*max(0,noise.noise(Vector((v.x*55,v.y*14,v.z*14))))))
    g.hard(0xd8d8e4,cap((.06,H+.19,.08),.016,(.03,H+.13,-.14),.004))
    # Gurtzeug, Schärpe, Gürtel
    g.hard(leather,box((-.01,1.55,.215),(.07,.74,.028),(-.1,0,-.62)),box((-.01,1.55,-.19),(.07,.74,.028),(.04,0,.62)))
    g.hard(bronze,ring((.05,1.62,.228),.04,.012,1,1,20,6),E(.05,1.62,.228,.03,(1,1,.5)))
    fold=lambda v,c: mul(c,1+.2*math.sin(math.atan2(v.z,v.x)*17+v.y*9))
    g.soft('sash',sash,cap((0,1.11,0),.215,(0,1.01,0),.232,(1.09,.45,.8)),voxel=.012,tris=1500,shade=fold)
    g.hard(leather,ring((0,1.045,0),.235,.03,1.11,.83)); g.hard(bronze,box((0,1.045,.215),(.17,.12,.04),(0,0,0),.035)); g.glow(0x40e0d0,E(0,1.045,.245,.028,(1,1,.5)))
    for i in range(18):
        a=i/18*math.tau; g.hard(bronze,E(math.sin(a)*.292,1.045,math.cos(a)*.22,.012))
    g.soft('hips',pants,cap((0,1.0,0),.22,(0,.9,0),.2,(1.1,.8,.8)),voxel=.016,tris=1200,shade=fold)
    g.soft('flap',sash,box((.05,.78,.19),(.17,.42,.035),(-.08,0,.05),.012),voxel=.009,smooth=1,tris=700,shade=fold); g.hard(bronze,box((.04,.585,.21),(.175,.03,.03),(-.08,0,.05)))
    # Arme (links bloß mit Binden, rechts gepanzert)
    g.arms=[]
    for s in (-1,1):
        a=g.child((s*.51,1.76,0))
        a.soft('up',skin,E(-s*.04,.0,0,.135,(1.05,1.05,1)),cap((-s*.02,-.04,0),.1,(s*.02,-.36,0),.07),E(s*.005,-.19,.035,.085,(.95,1.45,.95)),E(s*.015,-.17,-.04,.075,(.95,1.5,.9)),voxel=.0095,smooth=2,tris=2200)
        a.soft('fore',skin,E(s*.02,-.38,0,.068),cap((s*.02,-.39,0),.07,(0,-.73,.012),.045),E(s*.03,-.47,.012,.082,(.95,1.35,.95)),voxel=.009,smooth=2,tris=1500)
        a.soft('bracer',boot,cap((s*.012,-.5,.006),.09,(0,-.71,.012),.058),voxel=.008,smooth=1,tris=900)
        for y,r,x in ((-.51,.089,.012),(-.6,.076,.007),(-.705,.06,.0)): a.hard(bronze,ring((s*x,y,.009),r,.009,1,1,28,6))
        a.glow(0x40e0d0,E(s*.09,-.585,.012,.016))
        if s<0:
            for i in range(4): a.hard(0xd8ccb0,ring((s*.012,-.16-i*.055,.0),.098-i*.006,.011,1,1.02,28,6))
        else:
            for i in range(3):
                a.soft('pauldron',steel,E(.01+i*.038,.085-i*.082,0,.18-i*.022,(1.05,.52,1.08)),voxel=.01,smooth=2,tris=800)
                a.hard(bronze,ring((.01+i*.038,.06-i*.082,0),.16-i*.02,.01,1.05,1.08,32,6))
            a.hard(steel,cap((.04,.15,0),.035,(.12,.3,0),.003),cap((-.03,.16,-.08),.028,(-.02,.28,-.14),.003))
        M=[cap((0,-.73,.012),.047,(0,-.82,.02),.056,(1.1,1,.68)),cap((-s*.045,-.765,.035),.024,(-s*.085,-.845,.065),.015)]
        for i in range(4):
            x=(i-1.5)*.028; M+=[cap((x,-.845,.022),.0155,(x,-.9,.04),.014),cap((x,-.9,.04),.014,(x,-.925,.076),.0115)]
        a.soft('hand',skin,*M,voxel=.006,smooth=2,tris=1600)
        a.soft('glove',leather,cap((0,-.725,.012),.051,(0,-.81,.018),.06,(1.12,1,.72)),voxel=.008,smooth=1,tris=600)
        g.arms.append(a)
    # Beine: weite Hose, Knieschutz, hohe Stiefel
    g.legs=[]
    for s in (-1,1):
        l=g.child((s*.17,.94,0))
        l.soft('thigh',pants,cap((0,.0,0),.135,(s*.01,-.2,0),.158),cap((s*.01,-.2,0),.158,(s*.015,-.43,0),.105),voxel=.014,smooth=2,tris=1500,shade=fold)
        k=l.child((s*.015,-.42,0))
        k.soft('top',leather,cap((0,.03,0),.112,(0,-.12,0),.108),voxel=.01,smooth=1,tris=600)
        k.soft('boot',boot,cap((0,-.1,-.008),.095,(0,-.22,-.02),.108),cap((0,-.22,-.02),.108,(0,-.44,0),.072),cap((0,-.45,0),.078,(0,-.475,.18),.058),E(0,-.47,.02,.092),voxel=.01,smooth=2,tris=2200)
        for y,r,z in ((-.11,.108,-.008),(-.31,.096,-.012),(-.41,.084,-.004)): k.hard(steel,ring((0,y,z),r,.011,1,1,28,6))
        k.soft('knee',bronze,cap((0,.03,.105),.06,(0,-.09,.098),.032,(1.15,1,.55)),voxel=.008,smooth=2,tris=500)
        k.hard(0x20242c,box((0,-.54,.085),(.17,.035,.34),(0,0,0),.016))
        l.knee=k; g.legs.append(l)
    return g

# ---------- Skelett ----------
def skeleton():
    g=Node(); b=0xe2dabc; d=0x8a8268; rust=0x76503c
    aged=lambda v,c: mul(c,1+.3*noise.noise(v*11))
    spine=[cap((0,1.0+i*.065,-.06),.05,(0,1.03+i*.065,-.06),.042,(1.2,.8,1)) for i in range(14)]
    ribs=[]
    for i in range(6):
        y=1.76-i*.095; r=.27-abs(i-1.8)*.022
        for s in (-1,1):
            P=[(math.sin(t)*r*s*1.05,y-.07*(t/3),-math.cos(t)*r*.72) for t in [j*.45 for j in range(7)]]
            ribs+=[cap(P[j],.024,P[j+1],.022) for j in range(6)]
    g.soft('cage',b,*spine,*ribs,cap((0,1.72,.2),.035,(0,1.4,.2),.028),cap((-.38,1.8,0),.032,(0,1.78,.17),.03),cap((0,1.78,.17),.03,(.38,1.8,0),.032),voxel=.012,smooth=2,tris=5000,shade=aged)
    g.soft('pelvis',d,cap((-.16,1.02,0),.08,(0,.93,0),.06,(1,1,.6)),cap((.16,1.02,0),.08,(0,.93,0),.06,(1,1,.6)),voxel=.012,tris=600,shade=aged)
    g.soft('skull',b,ball((0,2.22,-.01),.235,(.95,1,1.02)),cap((-.11,2.13,.14),.062,(.11,2.13,.14),.062),cap((-.07,2.05,.15),.05,(.07,2.05,.15),.05),cap((-.14,2.27,.17),.04,(.14,2.27,.17),.04),voxel=.011,smooth=2,tris=2600,rough=.006,shade=lambda v,c: mul(c,.12) if min((v-Vector((x,2.19,.21))).length for x in (-.085,.085))<.07 or (v-Vector((0,2.11,.23))).length<.035 else aged(v,c))
    g.soft('jaw',b,cap((-.14,2.02,.02),.03,(-.08,1.91,.14),.033),cap((-.08,1.91,.14),.033,(.08,1.91,.14),.033),cap((.08,1.91,.14),.033,(.14,2.02,.02),.03),voxel=.01,tris=700,shade=aged)
    for i in range(8):
        x=(i-3.5)*.027; g.hard(0xf0ead0,box((x,2.01,.19-abs(x)*.25),(.02,.045,.02),bevel=.006),box((x,1.95,.175-abs(x)*.25),(.02,.04,.02),bevel=.006))
    for x in (-.085,.085): g.glow(0x58ffb0,ball((x,2.19,.16),.026))
    g.soft('helm',rust,ball((0,2.36,-.03),.25,(1.02,.68,1.04)),voxel=.014,tris=1200,rough=.012,shade=aged); g.hard(d,ring((0,2.33,-.02),.245,.022,1,1.03))
    g.soft('plate',rust,ball((-.43,1.83,0),.19,(1,.65,1)),voxel=.014,tris=700,rough=.014,shade=aged); g.hard(d,cap((-.5,1.9,0),.035,(-.62,2.05,0),.004))
    for i in range(11): g.hard(0x46303c,box(((i-5)*.048,.76-random.random()*.05,.15-abs(i-5)*.012),(.052,.24+random.random()*.18,.014),(.06,0,(random.random()-.5)*.25),0))
    g.hard(0x3a2414,ring((0,.95,0),.19,.03,1,.75))
    g.arms=[];g.legs=[]
    for s in (-1,1):
        a=g.child((s*.42,1.75,0))
        a.soft('arm',b,ball((0,0,0),.07),cap((0,0,0),.04,(0,-.38,0),.032),ball((0,-.39,0),.058),cap((-.022,-.4,0),.022,(-.015,-.74,0),.026),cap((.022,-.4,0),.02,(.03,-.74,0),.02),ball((0,-.77,.01),.045,(1.3,.8,.8)),
          *[cap(((i-1.5)*.03,-.79,.02),.014,((i-1.5)*.042,-.93,.05),.008) for i in range(4)],voxel=.008,smooth=2,tris=2000,shade=aged)
        g.arms.append(a)
        l=g.child((s*.18,.92,0)); l.soft('femur',b,ball((0,0,0),.075),cap((0,0,0),.045,(0,-.43,0),.036),ball((0,-.43,0),.062),voxel=.01,smooth=2,tris=700,shade=aged)
        k=l.child((0,-.43,0)); k.soft('shin',b,cap((0,0,0),.04,(0,-.43,0),.028),cap((.045,-.03,-.02),.018,(.03,-.43,0),.015),ball((0,0,.055),.04),ball((0,-.45,0),.05),
          *[cap((0,-.46,0),.03,((i-1.5)*.05,-.49,.22),.012) for i in range(4)],voxel=.009,smooth=2,tris=1100,shade=aged)
        l.knee=k; g.legs.append(l)
    return g

# ---------- Wolf ----------
def wolf(col=0x6e6a74):
    g=Node(); c=rgb(col)
    def fur(v,_,off=Vector()):
        w=v+off; st=noise.noise(Vector((w.x*38,w.y*38,w.z*9))); belly=max(0,min(1,(1.05-w.y)*2.2)); back=max(0,min(1,(w.y-1.25)*2.5))
        return mul(tuple(c[i]*(1-belly)+min(1,c[i]*1.7)*belly for i in range(3)),(1-back*.4)*(1+st*.45))
    def tufts(n,a,ra,b,rb,L):
        out=[]
        a=Vector(a);b=Vector(b)
        for i in range(n):
            t=random.random(); ang=random.random()*math.tau; r=(ra+(rb-ra)*t)*.92
            p=a.lerp(b,t)+Vector((math.cos(ang)*r,math.sin(ang)*r,0)); d=(p-a.lerp(b,t)).normalized()*.45+Vector((0,-.25,-1))
            out.append(cap(p,.034,p+d.normalized()*L,.004))
        return out
    g.soft('body',col,cap((0,1.08,.28),.47,(0,1.0,-.2),.33,(.9,1,1)),cap((0,1.0,-.2),.33,(0,1.02,-.66),.36,(.95,1,1)),cap((0,1.15,.45),.3,(0,1.5,.92),.22),ball((0,.9,.4),.3,(.8,1,1)),
        *tufts(130,(0,1.1,.4),.47,(0,1.02,-.7),.36,.2),*tufts(60,(0,1.15,.45),.33,(0,1.52,.9),.25,.19),voxel=.022,smooth=1,tris=9000,shade=fur)
    head=lambda v,_: mul(fur(v,None),1.25 if v.y<1.5 and v.z>1.2 else 1)
    g.soft('head',col,ball((0,1.57,.98),.27,(1,.92,1)),cap((0,1.53,1.14),.15,(0,1.48,1.53),.082),cap((-.17,1.53,1.02),.11,(-.04,1.48,1.28),.07),cap((.17,1.53,1.02),.11,(.04,1.48,1.28),.07),cap((-.17,1.67,1.1),.05,(-.05,1.65,1.23),.035),cap((.17,1.67,1.1),.05,(.05,1.65,1.23),.035),
        *[cap((s*.16,1.73,.97),.11,(s*.26,2.04,.9),.008,(1,1,.55)) for s in (-1,1)],*tufts(40,(0,1.55,1.1),.26,(0,1.52,.9),.28,.15),voxel=.013,smooth=2,tris=5000,shade=head)
    g.soft('jaw',0x4a4048,cap((0,1.35,1.15),.11,(0,1.29,1.46),.05,(1,.6,1)),voxel=.012,tris=600)
    g.hard(0x14100e,ball((0,1.5,1.61),.062,(1.15,.85,.9)),ball((-.035,1.49,1.665),.016),ball((.035,1.49,1.665),.016))
    g.hard(0xb04a55,cap((0,1.37,1.25),.045,(0,1.345,1.5),.032,(1.2,.35,1)))
    for s in (-1,1):
        g.hard(0xc88888,cap((s*.172,1.78,1.02),.05,(s*.245,1.97,.945),.004,(1,1,.3)))
        g.hard(0x1a1012,ball((s*.125,1.625,1.205),.048,(1,.75,.7))); g.glow(0xffb000,ball((s*.128,1.625,1.238),.025,(1,.8,.6))); g.hard(0x000000,ball((s*.128,1.625,1.256),.009,(.5,1.5,.5)))
        for i in range(5):
            x=s*(.078-i*.006); z=1.48-i*.065
            g.hard(0xfff6e4,cap((x,1.432,z),.017 if i==0 else .011,(x,1.37 if i==0 else 1.40,z+.008),.002),cap((x*.82,1.335,z-.02),.012,(x*.82,1.385,z-.012),.002))
            g.hard(0xe8e4d8,cap((s*.07,1.49-i*.006,1.45-i*.02),.004,(s*(.25+i*.015),1.45+i*.025,1.34-i*.06),.0015)) if i<4 else None
    t=g
    for i in range(4):
        t=t.child((0,.0 if i else 1.14,-.27 if i else -.92))
        t.soft('tail',col,cap((0,.02,.06),.17-i*.028,(0,-.01,-.25),.15-i*.032),*tufts(35,(0,0,.05),.17-i*.028,(0,0,-.22),.14-i*.03,.19),voxel=.018,smooth=1,tris=1200,shade=lambda v,_,i=i: mul(fur(v,None,Vector((0,1.14,-1.2))),1.5 if i==3 else 1))
    g.legs=[]
    for s,z in ((-1,.45),(1,.45),(1,-.55),(-1,-.55)):
        l=g.child((s*.3,.88,z)); hind=z<0
        l.soft('up',col,cap((0,.06,0),.2 if hind else .17,(0,-.45,-.1 if hind else 0),.085,(.75,1,1.1)),*tufts(14,(0,0,0),.14,(0,-.35,-.05),.09,.12),voxel=.016,smooth=1,tris=1200,shade=lambda v,_,z=z: fur(v,None,Vector((0,.88,z))))
        k=l.child((0,-.45,-.1 if hind else 0))
        k.soft('low',col,cap((0,0,0),.085,(0,-.3,.04 if hind else 0),.058),ball((0,-.34,.07),.1,(1,.65,1.25)),*[ball(((i-1.5)*.05,-.37,.16),.037,(1,.9,1.2)) for i in range(4)],voxel=.01,smooth=1,tris=1400,shade=lambda v,_: mul(c,.62*(1+.4*noise.noise(v*30))))
        for i in range(4): k.hard(0xe8e0d0,cap(((i-1.5)*.05,-.37,.2),.012,((i-1.5)*.055,-.405,.245),.002))
        l.knee=k; g.legs.append(l)
    return g

# ---------- Comic-Wolf ----------
def wolf(col=0x565e70):
    g=Node(); light=0xe8ecf4; dark=0x3c4664
    E=lambda x,y,z,r,s=(1,1,1): ball((x,y,z),r,s)
    belly=lambda v,c: rgb(light) if v.y<.95-max(0,-v.z)*.1 or (v.z>.45 and v.y<1.2) else c
    g.soft('body',col,E(0,1.05,.28,.52),cap((0,1.05,.2),.45,(0,1.0,-.55),.38),*[cap((x*.3,1.2,.55),.14,(x*.6,.98,.45),.02) for x in (-1,1)],voxel=.03,smooth=3,tris=3000,shade=belly)
    face=lambda v,c: rgb(light) if (v.y<1.58 and v.z>1.0) else c
    g.soft('head',col,E(0,1.72,.9,.48,(1.05,.95,.95)),cap((0,1.62,1.15),.23,(0,1.55,1.85),.13),*[cap((x*.3,1.6,.9),.2,(x*.66,1.45,.8),.02) for x in (-1,1)],
        *[cap((x*.25,2.03,.82),.18,(x*.45,2.52,.72),.01,(1,1,.55)) for x in (-1,1)],cap((0,2.1,.92),.1,(0,2.33,1.02),.01),voxel=.022,smooth=2,tris=4000,shade=face)
    g.hard(0x14101c,E(0,1.63,1.98,.11,(1.2,.8,.8)),cap((-.16,1.42,1.5),.026,(0,1.44,1.86),.026),cap((0,1.44,1.86),.026,(.16,1.42,1.5),.026))
    # zotteliges Fell an Nacken, Wangen, Brust und Rücken
    g.hard(0x343a4a,*[cap((x*.2,1.55-i*.07,.55-i*.33),.14-i*.012,(x*.36,1.93-i*.14,.2-i*.36),.004,(1,1,.55)) for i in range(5) for x in (-1,0,1)])
    g.hard(col,*[cap((x*.36,1.62+dy,.85),.12,(x*(.82-abs(dy)),1.5+dy*1.8,.55),.003,(1,.7,.7)) for x in (-1,1) for dy in (-.16,0,.14)])
    g.hard(0xd8dce8,*[cap((x*.17,1.15,.68),.11,(x*.28,.68,.72),.003,(1,1,.5)) for x in (-1,0,1)])
    for x in (-1,1):
        g.hard(0xf0a0b0,cap((x*.27,2.1,.9),.08,(x*.41,2.4,.8),.005,(1,1,.3)))
        g.hard(0xffc020,E(x*.19,1.79,1.33,.085,(1.25,.7,.55))); g.hard(0x100808,E(x*.18,1.79,1.385,.035,(.55,1.3,.5)))
        g.hard(dark,cap((x*.04,1.82,1.42),.06,(x*.36,2.0,1.24),.035))
        g.hard(0xffffff,*[cap((x*(.11-i*.02),1.46,1.55+i*.13),.035-i*.006,(x*(.11-i*.02),1.3+i*.03,1.57+i*.13),.003) for i in range(3)])
    t=g
    for i in range(4):
        t=t.child((0,.02 if i else 1.2,-.3 if i else -.85))
        t.soft('tail',light if i==3 else col,cap((0,0,.05),.17+[0,.08,.07,0][i],(0,.05,-.3),[.25,.26,.17,.01][i]),voxel=.025,tris=600)
    g.legs=[]
    for s,z in ((-1,.45),(1,.45),(1,-.55),(-1,-.55)):
        l=g.child((s*.33,.88,z)); l.soft('up',col,cap((0,.05,0),.22,(0,-.42,0),.14),voxel=.025,tris=600)
        k=l.child((0,-.45,0)); k.soft('low',col,cap((0,.02,0),.14,(0,-.25,.02),.13),voxel=.02,tris=400)
        k.soft('paw',light,E(0,-.33,.08,.19,(1.05,.65,1.25)),*[E((i-1)*.1,-.36,.27,.07) for i in range(3)],voxel=.016,tris=700)
        l.knee=k; g.legs.append(l)
    return g

# ---------- Steingolem ----------
def golem(col=0x7a2a1a,boss=False):
    g=Node(); c=rgb(col); obs=0x16100f; lava=0xff7a10
    def stone(v,_):
        n=noise.noise(v*3.1); crack=abs(noise.noise(v*4.3+Vector((5,1,9))))
        if crack<.035: return (1,.42+random.random()*.2,.02)
        return mul(c,.85+n*.55+noise.noise(v*14)*.3)
    def rocks(node,pts,tris,voxel=.028,rough=.055): node.soft('rock',col,*[ball(p,r,s) for p,r,s in pts],voxel=voxel,smooth=0,tris=tris,rough=rough,shade=stone)
    def chunk(p,r,n=5): return [(p,r,(1,1,1))]+[((p[0]+random.uniform(-r,r)*.8,p[1]+random.uniform(-r,r)*.8,p[2]+random.uniform(-r,r)*.8),r*random.uniform(.35,.6),(1,1,1)) for i in range(n)]
    rocks(g,chunk((0,1.62,0),.47,9)+chunk((-.33,1.78,.14),.29)+chunk((.33,1.78,.14),.29)+chunk((0,1.12,0),.3)+chunk((0,.95,0),.28,3),9000)
    rocks(g,chunk((0,2.3,.06),.25,6)+[((0,2.38,.24),.09,(2,.6,1)),((0,2.14,.2),.12,(1.4,.8,1))],3000,.018,.025)
    g.glow(0xffc040,ball((0,1.6,.47),.13,(1,1.2,.5))); g.hard(obs,ring((0,1.6,.45),.16,.04,1,.6))
    for s in (-1,1):
        g.glow(0xffe000,ball((s*.11,2.32,.31),.045,(1.3,.7,.6)))
        for a,b,r in (((s*.18,2.46,0),(s*.4,2.82,.04),.09),((s*.4,2.82,.04),(s*.42,3.05,.2),.045),((s*.75,2.15,0),(s*.95,2.62,-.1),.11),((s*.55,2.1,-.1),(s*.62,2.45,-.25),.08),((s*.9,2.0,0),(s*1.2,2.3,0),.08)):
            g.hard(obs,cap(a,r,b,.006))
    for i in range(5): g.hard(obs,cap((0,1.95-i*.2,-.42),.1,(0,2.15-i*.2,-.82),.006))
    for i in range(8): g.hard(0xe8d8b0,cap(((i-3.5)*.048,2.2,.31),.02,((i-3.5)*.048,2.14 if i%2 else 2.17,.33),.003))
    if boss:
        g.hard(0xd8a020,ring((0,2.52,.02),.24,.035))
        for i in range(9):
            a=i/9*math.tau; g.hard(0xd8a020,cap((math.cos(a)*.24,2.54,math.sin(a)*.24+.02),.04,(math.cos(a)*.29,2.8 if i%2 else 2.68,math.sin(a)*.29+.02),.004)); g.glow(0xff2000,ball((math.cos(a)*.265,2.54,math.sin(a)*.265+.02),.022))
    g.arms=[];g.legs=[]
    for s in (-1,1):
        a=g.child((s*.85,1.85,0))
        rocks(a,chunk((0,0,0),.3,6)+chunk((0,-.35,0),.2,3)+chunk((0,-.85,0),.3,7)+chunk((0,-1.17,.05),.25,4),4500)
        a.glow(lava,ball((0,-.57,0),.1))
        for i in range(4):
            x=(i-1.5)*.12; a.hard(obs,cap((x,-1.3,.15),.065,(x,-1.5,.24),.008))
        g.arms.append(a)
        l=g.child((s*.33,.95,0)); rocks(l,chunk((0,-.18,0),.22,5),1500)
        k=l.child((0,-.45,0)); k.glow(lava,ball((0,0,0),.09))
        rocks(k,chunk((0,-.22,0),.2,5)+[((0,-.43,.1),.24,(1.15,.55,1.35))],2500)
        for i in range(3): k.hard(obs,cap(((i-1)*.13,-.46,.36),.055,((i-1)*.15,-.53,.5),.006))
        l.knee=k; g.legs.append(l)
    return g

ALL={'held':held,
     'runhild':lambda:human(0x6a3a8a,robe=True,hood=0x4a2260,hair=0xd8d8d8,plate=0x7a4a9a),
     'bosko':lambda:human(0x8a6a2a,apron=0xd8c8a0,hat=0x6a3a1a,beard=0x7a4a20,hair=0x6a3a18),
     'skelett':skeleton,'wolf':wolf,'glut':lambda:golem(0x6a2c20),'boss':lambda:golem(0x3a1e1e,True)}
out={}
ALL={k:ALL[k] for k in ('wolf','glut','boss')}
for name,f in ALL.items():
    random.seed(len(name)*13)
    g=f(); d=export(g)
    def idx(n,root=g,dd=d): return root.kids.index(n)
    d['arms']=[idx(a) for a in getattr(g,'arms',[])]; d['legs']=[idx(l) for l in getattr(g,'legs',[])]
    d['knees']=[l.kids.index(l.knee) for l in getattr(g,'legs',[])]
    out[name]=d; print(name,len(json.dumps(d))//1024,'KB')
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','figuren.json'),'w'),separators=(',',':'))
