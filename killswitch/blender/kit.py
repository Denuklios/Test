# Modellier-Baukasten für Blender (bpy): Formen, Materialien, Texturen backen, kompakt exportieren
import bpy,bmesh,math,json,struct,os,sys,random
from mathutils import Vector as V,Matrix,Quaternion,Euler
import numpy as np
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','modelle');TMP=os.environ.get('BLTMP','/tmp')
segs={};order=[];cur=[None];rng=random.Random(3)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);segs.clear();order.clear();MATS.clear();s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.render.threads_mode='FIXED';s.render.threads=int(os.environ.get('THR','4'))
def seg(name,pivot,parent=None):
    if name not in segs:segs[name]=dict(p=V(pivot),parent=parent,o=[]);order.append(name)
    cur[0]=name
MATS={}
def link(me,mat,smooth=True,angle=40):
    o=bpy.data.objects.new('p',me);bpy.context.scene.collection.objects.link(o)
    if mat:me.materials.clear();me.materials.append(material(mat))
    if smooth:me.shade_smooth()
    if smooth and angle:me.set_sharp_from_angle(angle=math.radians(angle))
    if cur[0]:segs[cur[0]]['o'].append(o)
    return o
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));m=o.data;o.modifiers.clear();o.data=me;return o
def frame(a,b):
    a,b=V(a),V(b);return Matrix.Translation(a)@(b-a).to_track_quat('Z','Y').to_matrix().to_4x4()
# Drehkörper entlang a->b, Profil = [(t 0..1 oder absolute Länge, Radius)]
def lathe(a,b,prof,mat,n=16,abs_=False,cap=True,angle=38):
    L=(V(b)-V(a)).length;bm=bmesh.new();rings=[]
    for t,r in prof:
        z=t if abs_ else t*L;rings.append([bm.verts.new((r*math.cos(i*2*math.pi/n),r*math.sin(i*2*math.pi/n),z)) for i in range(n)])
    for p,q in zip(rings,rings[1:]):
        for i in range(n):bm.faces.new((p[i],p[(i+1)%n],q[(i+1)%n],q[i]))
    if cap:bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1])
    bm.transform(frame(a,b));me=bpy.data.meshes.new('l');bm.to_mesh(me);bm.free();return link(me,mat,angle=angle)
def cyl(a,b,r,mat,n=16,bev=.12):
    L=(V(b)-V(a)).length;e=min(r*bev,L*.3);return lathe(a,b,[(0,r-e),(e,r),(L-e,r),(L,r-e)],mat,n,True)
def sph(c,r,mat,n=16,sc=(1,1,1),rot=(0,0,0)):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=max(6,n*2//3),radius=1);bm.transform(Matrix.LocRotScale(V(c),Euler(rot),V(sc)*r));me=bpy.data.meshes.new('s');bm.to_mesh(me);bm.free();return link(me,mat)
def box(c,s,mat,rot=(0,0,0),bev=.15,taper=None,segm=2):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    if taper:
        for v in bm.verts:
            if v.co.z>0:v.co.x*=taper[0];v.co.y*=taper[1]
    bmesh.ops.scale(bm,vec=V(s),verts=bm.verts)
    if bev:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(s)*bev,segments=segm,profile=.6,affect='EDGES')
    bm.transform(Matrix.LocRotScale(V(c),Euler(rot),None));me=bpy.data.meshes.new('b');bm.to_mesh(me);bm.free();return link(me,mat,angle=50)
# Umriss [(u,v)] mit Dicke w; axis: 'x' = Seitenprofil (u=vorn(-Y), v=oben), 'y' = Frontplatte (u=x,v=oben), 'z' = Grundriss
def plate(pts,w,mat,c=(0,0,0),axis='x',rot=(0,0,0),bev=.006,segm=2,bulge=0):
    bm=bmesh.new();vs=[bm.verts.new((p[0],p[1],-w/2)) for p in pts];f=bm.faces.new(vs)
    if f.normal.z>0:bmesh.ops.reverse_faces(bm,faces=[f])
    r=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,vec=(0,0,w),verts=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    if bev:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=segm,profile=.6,affect='EDGES',clamp_overlap=True)
    if axis=='x':B=Matrix(((0,0,1,0),(-1,0,0,0),(0,1,0,0),(0,0,0,1)))
    elif axis=='y':B=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
    else:B=Matrix.Identity(4)
    bm.transform(Matrix.LocRotScale(V(c),Euler(rot),None)@B)
    if B.determinant()<0:bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
    me=bpy.data.meshes.new('pl');bm.to_mesh(me);bm.free();return link(me,mat,angle=45)
# Rohr/Kabel/Rippe durch Punkte, Radius je Punkt
def tube(pts,r,mat,n=8,res=4,flat=1):
    cu=bpy.data.curves.new('t','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=max(1,n//4);cu.resolution_u=res;cu.use_fill_caps=True;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for i,p in enumerate(pts):
        b=sp.bezier_points[i];b.co=V(p);b.radius=r[i] if hasattr(r,'__len__') else r;b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new('t',cu);bpy.context.scene.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o);return link(me,mat,angle=60)
def bolt(c,d,r,mat='bolt'):
    c=V(c);d=V(d).normalized();lathe(c-d*r*.4,c+d*r*.7,[(0,r*1.5),(.25,r*1.5),(.3,r),(.9,r),(1,r*.75)],mat,6,angle=20)
def ring(c,d,R,r,mat,n=24,m=8):
    bm=bmesh.new();vs=[]
    for i in range(n):
        a=i*2*math.pi/n;vs.append([bm.verts.new(((R+r*math.cos(b*2*math.pi/m))*math.cos(a),(R+r*math.cos(b*2*math.pi/m))*math.sin(a),r*math.sin(b*2*math.pi/m))) for b in range(m)])
    for i in range(n):
        for j in range(m):bm.faces.new((vs[i][j],vs[(i+1)%n][j],vs[(i+1)%n][(j+1)%m],vs[i][(j+1)%m]))
    bm.transform(frame(c,V(c)+V(d)));me=bpy.data.meshes.new('r');bm.to_mesh(me);bm.free();return link(me,mat,angle=60)
def piston(a,b,r,m1='steel',m2='dark'):
    a,b=V(a),V(b);m=a.lerp(b,.56);L=(b-a).length;lathe(a,m,[(0,r*.7),(.05,r),(.86,r),(.9,r*1.18),(1,r*1.18)],m2,12);cyl(m,b,r*.55,m1,10);d=(b-a).normalized();sph(a,r*1.05,m2,10);sph(b,r*.95,m2,10)
# Organische Form: Teile verschmelzen (Voxel), glätten, ausschneiden, vereinfachen
def blob(add,cut,mat,vox=.005,smooth=6,faces=2500,cuts_after=True):
    k=cur[0];cur[0]=None
    def prim(l):
        os_=[]
        for p in l:
            if p[0]=='e':os_.append(sph(p[1],1,None,24,p[2],p[3] if len(p)>3 else (0,0,0)))
            elif p[0]=='c':
                a,b=V(p[1]),V(p[2]);L=(b-a).length;ra,rb=p[3],p[4];pr=[(-ra*math.cos(t*math.pi/12),max(1e-4,ra*math.sin(t*math.pi/12))) for t in range(0,7)]+[(L+rb*math.sin(t*math.pi/12),max(1e-4,rb*math.cos(t*math.pi/12))) for t in range(0,7)];os_.append(lathe(a,b,pr,None,20,True))
            elif p[0]=='b':os_.append(box(p[1],p[2],None,p[3] if len(p)>3 else (0,0,0),p[4] if len(p)>4 else .1))
        bm=bmesh.new()
        for o in os_:bm.from_mesh(o.data);bpy.data.objects.remove(o)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);me=bpy.data.meshes.new('m');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(o);return o
    o=prim(add);m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=vox;m=o.modifiers.new('s','SMOOTH');m.iterations=smooth;m.factor=.6;apply(o)
    if cut:
        c=prim(cut);m=c.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=vox;apply(c)
        m=o.modifiers.new('b','BOOLEAN');m.object=c;m.operation='DIFFERENCE';m.solver='EXACT';m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=vox*.8;m=o.modifiers.new('s','SMOOTH');m.iterations=2;m.factor=.5;apply(o);bpy.data.objects.remove(c)
    n=len(o.data.polygons)*2;m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,faces/max(1,n));apply(o);cur[0]=k;o.data.shade_smooth();o.data.materials.clear();o.data.materials.append(material(mat))
    if k:segs[k]['o'].append(o)
    return o
# ---------- Materialien: Grundfarbe, Rauheit, Metall, Leuchten, Abnutzung ----------
PAL={}
def material(name):
    if name in MATS:return MATS[name]
    d=dict(c=(.3,.3,.32),r=.4,m=1,wear=.6,wc=(.62,.64,.68),dirt=.7,dc=(.035,.028,.022),g=None,scr=1,noise=.25,sc=1);d.update(PAL.get(name,{}))
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;N=t.nodes;N.clear();L=t.links
    def nd(ty,**k):
        n=N.new(ty)
        for a,b in k.items():setattr(n,a,b)
        return n
    def math_(op,a,b=None,cl=False):
        n=nd('ShaderNodeMath',operation=op,use_clamp=cl)
        for i,x in enumerate((a,b)):
            if x is None:continue
            if isinstance(x,(int,float)):n.inputs[i].default_value=x
            else:L.new(x,n.inputs[i])
        return n.outputs[0]
    def mix(f,a,b):
        n=nd('ShaderNodeMix',data_type='RGBA');ins=[i for i in n.inputs if i.enabled]
        for i,x in zip(ins,(f,a,b)):
            if isinstance(x,tuple):i.default_value=(*x,1)
            elif isinstance(x,(int,float)):i.default_value=x if i.type=='VALUE' else (x,x,x,1)
            else:L.new(x,i)
        return [o for o in n.outputs if o.enabled][0]
    def noise(scale,det=4,vec=None,rough=.6):
        n=nd('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale*d['sc'];n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rough;L.new(vec or co,n.inputs['Vector']);return n.outputs[0]
    def rampf(x,a,b):
        n=nd('ShaderNodeMapRange');n.inputs[1].default_value=a;n.inputs[2].default_value=b;L.new(x,n.inputs[0]);return n.outputs[0]
    geo=nd('ShaderNodeNewGeometry');co=geo.outputs['Position']
    bv=nd('ShaderNodeBevel',samples=5);bv.inputs[0].default_value=.006/d['sc'];dt=nd('ShaderNodeVectorMath',operation='DOT_PRODUCT');L.new(bv.outputs[0],dt.inputs[0]);L.new(geo.outputs['Normal'],dt.inputs[1])
    edge=math_('MULTIPLY',rampf(dt.outputs['Value'],.995,.9),rampf(noise(38),.38,.62));edge=math_('MULTIPLY',edge,d['wear'],True)
    ao=nd('ShaderNodeAmbientOcclusion',samples=8);ao.inputs['Distance'].default_value=.12/d['sc'];aov=ao.outputs['AO']
    mp=nd('ShaderNodeMapping');mp.inputs['Scale'].default_value=(26,26,2.2);mp.inputs['Rotation'].default_value=(.5,.3,.2);L.new(co,mp.inputs[0]);scr=rampf(noise(9,2,mp.outputs[0],.8),.7,.8)
    blot=rampf(noise(7,6),.42,.66);dirt=math_('MULTIPLY',math_('ADD',math_('MULTIPLY',math_('SUBTRACT',1.0,aov),1.5),math_('MULTIPLY',blot,.35)),d['dirt'],True)
    n1=noise(17,5);base=mix(math_('MULTIPLY',n1,d['noise']*2,True),d['c'],tuple(x*.55 for x in d['c']));base=mix(math_('MULTIPLY',scr,.16*d['scr'],True),base,d['wc']);base=mix(edge,base,d['wc']);base=mix(dirt,base,d['dc']);base=mix(math_('MULTIPLY',math_('SUBTRACT',1.0,aov),.8,True),base,(.004,.004,.005))
    ro=math_('ADD',d['r'],math_('MULTIPLY',math_('SUBTRACT',n1,.5),.35));ro=math_('ADD',ro,math_('MULTIPLY',scr,.12));ro=mix(edge,ro,.24);ro=mix(dirt,ro,.8)
    me=mix(edge,float(d['m']),1.0);me=mix(math_('MULTIPLY',dirt,.8),me,.1)
    cb=nd('ShaderNodeCombineColor');L.new(aov,cb.inputs[0]);L.new(ro,cb.inputs[1]);L.new(me,cb.inputs[2])
    if d['g']:em=nd('ShaderNodeRGB');em.outputs[0].default_value=(*d['g'],1);emo=em.outputs[0];cbase=emo
    else:em=nd('ShaderNodeRGB');em.outputs[0].default_value=(0,0,0,1);emo=em.outputs[0];cbase=base
    bump=nd('ShaderNodeBump');bump.inputs['Strength'].default_value=.35;bump.inputs['Distance'].default_value=.002/d['sc'];h=math_('SUBTRACT',math_('MULTIPLY',noise(60,3),.5),math_('MULTIPLY',scr,.8*d['scr']));L.new(h,bump.inputs['Height']);L.new(bv.outputs[0],bump.inputs['Normal'])
    bs=nd('ShaderNodeBsdfPrincipled');L.new(base,bs.inputs['Base Color']);L.new(ro,bs.inputs['Roughness']);L.new(me,bs.inputs['Metallic']);L.new(bump.outputs[0],bs.inputs['Normal'])
    if d['g']:bs.inputs['Emission Color'].default_value=(*d['g'],1);bs.inputs['Emission Strength'].default_value=6
    nn=nd('ShaderNodeVectorMath',operation='MULTIPLY_ADD');L.new(bump.outputs[0],nn.inputs[0]);nn.inputs[1].default_value=nn.inputs[2].default_value=(.5,.5,.5);out=nd('ShaderNodeOutputMaterial');es=nd('ShaderNodeEmission');L.new(bs.outputs[0],out.inputs[0]);tx=nd('ShaderNodeTexImage')
    m['n']=1;MATS[name]=m;INFO[name]=dict(out=out,es=es,bs=bs,tx=tx,pas=dict(nrm=nn.outputs[0],col=cbase,orm=cb.outputs[0],emi=emo));return m
INFO={}
def setpass(p):
    for n,m in MATS.items():
        i=INFO[n];t=m.node_tree
        if p=='pbr':t.links.new(i['bs'].outputs[0],i['out'].inputs[0])
        else:t.links.new(i['pas'][p],i['es'].inputs[0]);t.links.new(i['es'].outputs[0],i['out'].inputs[0])
def join_segs():
    for n in order:
        s=segs[n];bm=bmesh.new();mats=[]
        for o in s['o']:
            me=o.data
            if not me.materials:continue
            mt=me.materials[0]
            if mt not in mats:mats.append(mt)
            k=len(bm.faces);bm.from_mesh(me);bm.faces.ensure_lookup_table();ix=mats.index(mt)
            for f in bm.faces[k:]:f.material_index=ix
        for o in s['o']:bpy.data.objects.remove(o)
        bmesh.ops.triangulate(bm,faces=bm.faces[:]);me=bpy.data.meshes.new(n);bm.to_mesh(me);bm.free()
        for m in mats:me.materials.append(m)
        o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);s['ob']=o
def reduce(target,lo=None):
    n=tris()
    for k in order:
        o=segs[k]['ob'];c=len(o.data.polygons)
        if n>target and c>120:m=o.modifiers.new('d','DECIMATE');m.ratio=max(.05,target/n);apply(o);o.data.set_sharp_from_angle(angle=math.radians(48))
def tris():return sum(len(segs[n]['ob'].data.polygons) for n in order)
def sel(l):
    bpy.ops.object.select_all(action='DESELECT')
    for o in l:o.select_set(True)
    bpy.context.view_layer.objects.active=l[0]
def bake(name,size=1024,emi=512,spp=6):
    obs=[segs[n]['ob'] for n in order];sel(obs);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.0015,area_weight=.2,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
    # alles in ein Objekt, damit in einem Rutsch gebacken wird
    sc=bpy.context.scene;sc.cycles.samples=spp;sc.render.bake.margin=4;sc.view_settings.view_transform='Standard'
    big=[]
    for o in obs:c=o.copy();c.data=o.data.copy();sc.collection.objects.link(c);big.append(c);o.hide_render=True
    sel(big);bpy.ops.object.join();B=bpy.context.view_layer.objects.active
    os.makedirs(OUT,exist_ok=True)
    for p in ('col','orm','emi','nrm'):
        if p=='emi' and not any(PAL.get(m,{}).get('g') for m in MATS):continue
        z=emi if p=='emi' else size;im=bpy.data.images.new(p,z,z,alpha=False,float_buffer=False);im.colorspace_settings.name='sRGB' if p in('col','emi') else 'Non-Color'
        for n,m in MATS.items():INFO[n]['tx'].image=im;m.node_tree.nodes.active=INFO[n]['tx'];INFO[n]['tx'].select=True
        if p=='nrm':setpass('pbr');sel([B]);bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT')
        else:setpass(p);sel([B]);bpy.ops.object.bake(type='EMIT')
        f=os.path.join(TMP,f'{name}_{p}.png');im.filepath_raw=f;im.file_format='PNG';im.save()
        from PIL import Image;Image.open(f).convert('RGB').save(os.path.join(OUT,f'{name}_{p}.webp'),quality=dict(col=82,orm=74,emi=80,nrm=80)[p],method=6)
    setpass('pbr');bpy.data.objects.remove(B)
    for o in obs:o.hide_render=False
# Eigenes kompaktes Format: Kopf (JSON) + int16-Positionen, int8-Normalen, uint16-UV, uint16/32-Indizes. Achsen: x, z, -y
def export(name):
    head=dict(seg=[]);blob_=b''
    for n in order:
        s=segs[n];me=s['ob'].data;nl=len(me.loops);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)-np.array(s['p'],np.float32);vi=np.empty(nl,np.int32);me.loops.foreach_get('vertex_index',vi);no=np.empty(nl*3,np.float32);me.corner_normals.foreach_get('vector',no);no=no.reshape(-1,3);uv=np.empty(nl*2,np.float32);me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
        P=co[vi];q=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1);P=q(P);no=q(no);mx=float(abs(P).max())+1e-6
        a=np.concatenate([np.round(P/mx*32767),np.round(no*127),np.round(np.clip(uv,0,1)*65535)],1).astype(np.int32);u,inv=np.unique(a,axis=0,return_inverse=True);inv=inv.reshape(-1);k=len(u);par=segs[s['parent']]['p'] if s['parent'] else V((0,0,0));d=s['p']-par
        head['seg'].append(dict(n=n,par=s['parent'],p=[round(d.x,4),round(d.z,4),round(-d.y,4)],s=mx,v=k,i=nl,o=len(blob_)))
        blob_+=u[:,:3].astype(np.int16).tobytes();blob_+=b'\0'*(-len(blob_)%4);blob_+=np.concatenate([u[:,3:6],np.zeros((k,1))],1).astype(np.int8).tobytes();blob_+=u[:,6:].astype(np.uint16).tobytes();blob_+=inv.astype(np.uint16 if k<65536 else np.uint32).tobytes();blob_+=b'\0'*(-len(blob_)%4)
    h=json.dumps(head,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(os.path.join(OUT,name+'.bin'),'wb').write(struct.pack('<I',len(h))+h+blob_);print(name,'Dreiecke',tris(),'KB',(len(h)+len(blob_))//1024)
def preview(f,cam,tgt,res=(700,900),lens=50,spp=24,bg=.05):
    sc=bpy.context.scene;w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;sk=nt.nodes.new('ShaderNodeTexGradient');bgn=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground');bgn.inputs[0].default_value=(.3,.35,.45,1);bgn.inputs[1].default_value=bg
    T=V(tgt)
    for p,e,s,c in (((-2.2,-2.5,3.2),160,1.4,(1,.93,.85)),((2.6,-.6,1.6),130,1,(.55,.75,1)),((.6,2.4,2.6),220,1.2,(.5,.8,1)),((0,-3,.4),25,2,(1,.6,.4))):
        l=bpy.data.lights.new('l','AREA');l.energy=e*(V(cam)-T).length**2/9;l.size=s;l.color=c;o=bpy.data.objects.new('l',l);k=(V(cam)-T).length/3;o.location=T+V(p)*k*.8+V((0,0,-1.2))*k*.8;o.rotation_euler=(T-o.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
    c=bpy.data.cameras.new('c');c.lens=lens;c.clip_start=.01;o=bpy.data.objects.new('c',c);o.location=V(cam);o.rotation_euler=(T-V(cam)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);sc.camera=o
    sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.render.resolution_x,sc.render.resolution_y=res;sc.view_settings.view_transform='AgX';sc.render.filepath=f;bpy.ops.render.render(write_still=True)
