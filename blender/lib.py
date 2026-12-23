import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
random.seed(7)
PI=math.pi
def srgb(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
MATS={}
def mat(name,color,rough=.6,metal=0.,emit=None,es=1.,img=None):
    if name in MATS:return MATS[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*srgb(color),1)
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit:
        b.inputs['Emission Color'].default_value=(*srgb(emit),1);b.inputs['Emission Strength'].default_value=es
    if img is not None:
        t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=img;m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
    MATS[name]=m;return m
def raw(h):
    h=h.lstrip('#');return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def image(name,w,h,fn):
    im=bpy.data.images.new(name,w,h,alpha=False);px=[0.0]*(w*h*4)
    for y in range(h):
        for x in range(w):
            r,g,b=fn(x/w,y/h);i=(y*w+x)*4;px[i]=r;px[i+1]=g;px[i+2]=b;px[i+3]=1
    im.pixels=px;im.pack();return im
def root(name):
    e=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(e);return e
def empty(name,parent,loc=(0,0,0),rot=(0,0,0)):
    e=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(e);e.parent=parent;e.location=loc;e.rotation_euler=rot;return e
# ---------- costruttori bmesh ----------
def B():return bmesh.new()
def xf(bm,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1),verts=None):
    v=verts if verts is not None else bm.verts
    M=Matrix.Translation(Vector(loc))@Euler(rot).to_matrix().to_4x4()@Matrix.Diagonal((*scale,1))
    bmesh.ops.transform(bm,matrix=M,verts=list(v));return bm
def box(w,d,h,loc=(0,0,0),rot=(0,0,0),bm=None):
    bm=bm or B();r=bmesh.ops.create_cube(bm,size=1);xf(bm,loc,rot,(w,d,h),r['verts']);return bm
def cyl(r1,r2,h,seg=24,loc=(0,0,0),rot=(0,0,0),bm=None,cap=True):
    bm=bm or B();r=bmesh.ops.create_cone(bm,cap_ends=cap,cap_tris=False,segments=seg,radius1=r1,radius2=r2,depth=h);xf(bm,loc,rot,(1,1,1),r['verts']);return bm
def sphere(r,loc=(0,0,0),scale=(1,1,1),u=24,v=16,bm=None,rot=(0,0,0)):
    bm=bm or B();o=bmesh.ops.create_uvsphere(bm,u_segments=u,v_segments=v,radius=r);xf(bm,loc,rot,scale,o['verts']);return bm
def torus(R,r,seg=32,rs=12,loc=(0,0,0),rot=(0,0,0),arc=2*PI,bm=None,scale=(1,1,1)):
    bm=bm or B();closed=abs(arc-2*PI)<1e-6;n=seg if closed else seg+1;rings=[]
    for i in range(n):
        a=arc*i/seg;c=Vector((math.cos(a),math.sin(a),0));ring=[]
        for j in range(rs):
            b=2*PI*j/rs;p=c*(R+r*math.cos(b))+Vector((0,0,r*math.sin(b)));ring.append(bm.verts.new(p))
        rings.append(ring)
    for i in range(n if closed else n-1):
        A=rings[i];Bb=rings[(i+1)%n]
        for j in range(rs):bm.faces.new((A[j],Bb[j],Bb[(j+1)%rs],A[(j+1)%rs]))
    if not closed:
        bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1])
    xf(bm,loc,rot,scale,[v for r_ in rings for v in r_]);return bm
def lathe(profile,seg=32,loc=(0,0,0),rot=(0,0,0),bm=None,scale=(1,1,1)):
    """profile: lista (r,z) dal basso in alto"""
    bm=bm or B();rings=[]
    for (r,z) in profile:
        ring=[bm.verts.new((r*math.cos(2*PI*i/seg),r*math.sin(2*PI*i/seg),z)) for i in range(seg)] if r>1e-5 else [bm.verts.new((0,0,z))]
        rings.append(ring)
    for A,Bb in zip(rings,rings[1:]):
        if len(A)==1 and len(Bb)==1:continue
        if len(A)==1:
            for i in range(seg):bm.faces.new((A[0],Bb[i],Bb[(i+1)%seg]))
        elif len(Bb)==1:
            for i in range(seg):bm.faces.new((A[i],Bb[0],A[(i+1)%seg]))
        else:
            for i in range(seg):bm.faces.new((A[i],A[(i+1)%seg],Bb[(i+1)%seg],Bb[i]))
    if len(rings[0])>1:bm.faces.new(rings[0][::-1])
    if len(rings[-1])>1:bm.faces.new(rings[-1])
    xf(bm,loc,rot,scale,[v for r_ in rings for v in r_]);return bm
def prism(pts,depth,loc=(0,0,0),rot=(0,0,0),bm=None):
    """poligono 2D (x,z) estruso lungo y di depth (centrato)"""
    bm=bm or B();f=[bm.verts.new((x,-depth/2,z)) for x,z in pts];b=[bm.verts.new((x,depth/2,z)) for x,z in pts];n=len(pts)
    bm.faces.new(f);bm.faces.new(b[::-1])
    for i in range(n):bm.faces.new((f[i],f[(i+1)%n],b[(i+1)%n],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);xf(bm,loc,rot,(1,1,1),f+b);return bm
def arch_pts(r,h,n=20,w=None):
    w=w if w is not None else r;pts=[(w,0),(w,h)]
    for i in range(1,n):a=PI*i/n;pts.append((math.cos(a)*w,h+math.sin(a)*r))
    pts+=[(-w,h),(-w,0)];return pts
def star_pts(R,r,n=5):
    return [((R if i%2==0 else r)*math.sin(PI*i/n),(R if i%2==0 else r)*math.cos(PI*i/n)) for i in range(2*n)]
def join(*bms):
    out=B()
    for b in bms:
        me=bpy.data.meshes.new('tmp');b.to_mesh(me);out.from_mesh(me);bpy.data.meshes.remove(me);b.free()
    return out
# ---------- oggetti ----------
def bake(o):
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    old=o.data;o.modifiers.clear();o.data=me
    if isinstance(old,bpy.types.Mesh) and old.users==0:bpy.data.meshes.remove(old)
def finish(o,smooth=True,angle=None):
    me=o.data
    if angle is not None:me.shade_smooth();me.set_sharp_from_angle(angle=math.radians(angle))
    elif smooth:me.shade_smooth()
    else:me.shade_flat()
def obj(name,bm,material,parent,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1),bevel=0,bseg=3,sub=0,solid=0,smooth=True,angle=None,mods=None):
    me=bpy.data.meshes.new(name);bm.normal_update();bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.parent=parent
    o.location=loc;o.rotation_euler=rot;o.scale=scale
    if material:me.materials.append(material)
    if solid:m=o.modifiers.new('s','SOLIDIFY');m.thickness=solid;m.offset=0
    if bevel:
        m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=bseg;m.limit_method='ANGLE';m.angle_limit=math.radians(35)
    if mods:mods(o)
    if sub:m=o.modifiers.new('ss','SUBSURF');m.levels=sub;m.render_levels=sub
    bake(o);finish(o,smooth,angle);return o
def tube(name,pts,radius,material,parent,res=6,cyclic=False,smooth=True,taper=None):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=radius;cu.bevel_resolution=3;cu.use_fill_caps=True
    sp=cu.splines.new('POLY' if res==0 else 'BEZIER')
    if res==0:
        sp.points.add(len(pts)-1)
        for p,q in zip(sp.points,pts):p.co=(*q,1)
    else:
        sp.bezier_points.add(len(pts)-1)
        for p,q in zip(sp.bezier_points,pts):p.co=q;p.handle_left_type=p.handle_right_type='AUTO'
        cu.resolution_u=res
    sp.use_cyclic_u=cyclic
    if taper:
        for p,t in zip(sp.bezier_points,taper):p.radius=t
    o=bpy.data.objects.new(name,cu);bpy.context.scene.collection.objects.link(o);o.parent=parent
    if material:cu.materials.append(material)
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    m=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(m);m.parent=parent
    bpy.data.objects.remove(o);finish(m,smooth);return m
def blobby(name,elems,material,parent,res=.018,thresh=.6):
    """elems: (tipo,(x,y,z),raggio,(sx,sy,sz),rot)"""
    mb=bpy.data.metaballs.new(name);mb.resolution=res;mb.render_resolution=res;mb.threshold=thresh
    for e in elems:
        t,co,r=e[0],e[1],e[2];el=mb.elements.new(type=t);el.co=co;el.radius=r
        if len(e)>3 and e[3]:el.size_x,el.size_y,el.size_z=e[3]
        if len(e)>4 and e[4]:el.rotation=Euler(e[4]).to_quaternion()
    o=bpy.data.objects.new(name,mb);bpy.context.scene.collection.objects.link(o)
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    m=bpy.data.objects.new(name+'_m',me);bpy.context.scene.collection.objects.link(m);m.parent=parent
    me.materials.append(material);bpy.data.objects.remove(o);finish(m,True)
    mm=m.modifiers.new('d','DECIMATE');mm.ratio=.5;bake(m);finish(m,True)
    return m
def boolean(o,cutter,op='DIFFERENCE'):
    m=o.modifiers.new('bo','BOOLEAN');m.object=cutter;m.operation=op;m.solver='EXACT';bake(o);finish(o,True)
def _joined(name,objs,parent):
    inv=parent.matrix_world.inverted();bm=B()
    for o in objs:
        me=o.data.copy();M=inv@o.matrix_world;me.transform(M)
        if M.determinant()<0:me.flip_normals()
        bm.from_mesh(me);bpy.data.meshes.remove(me)
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.parent=parent;return o
def fuse(name,objs,parent,base=None,voxel=.006,smooth=8,target=9000,skin=.0025):
    """un'unica superficie liscia (voxel remesh + levigatura) con il materiale base;
    gli altri colori diventano strati sottili aderenti alla superficie, con bordi netti"""
    bpy.context.view_layer.update()
    groups={}
    for o in objs:groups.setdefault(o.data.materials[0].name,[]).append(o)
    if base is None:base=max(groups,key=lambda k:sum(len(o.data.polygons) for o in groups[k]))
    o=_joined(name,objs,parent)
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=voxel;r.adaptivity=0
    sm=o.modifiers.new('s','SMOOTH');sm.factor=.9;sm.iterations=smooth
    bake(o)
    nt=len(o.data.polygons)*2
    if nt>target:d=o.modifiers.new('d','DECIMATE');d.ratio=target/nt;bake(o)
    o.data.materials.clear();o.data.materials.append(bpy.data.materials[base]);o.data.shade_smooth()
    out=[o];inv=parent.matrix_world.inverted()
    def part_sd(x):
        # ogni pezzo viene prima "chiuso" con un remesh, così dentro/fuori è sempre affidabile
        y=_joined('tmp',[x],parent);rm=y.modifiers.new('r','REMESH');rm.mode='VOXEL';rm.voxel_size=.003;bake(y)
        t=B();t.from_mesh(y.data);bpy.data.objects.remove(y)
        tree=BVHTree.FromBMesh(t);t.free()
        def f(p):
            h=tree.find_nearest(p)
            if h[0] is None:return 9
            return h[3]*(1 if (p-h[0]).dot(h[1])>=0 else -1)
        return f
    order=sorted([m for m in groups if m!=base],key=lambda m:sum(x.dimensions.x*x.dimensions.y*x.dimensions.z for x in groups[m]))
    sd={m:[part_sd(x) for x in groups[m]] for m in order}
    sh0=bpy.data.objects.new('sh0',o.data.copy());bpy.context.scene.collection.objects.link(sh0);sh0.parent=parent
    so=sh0.modifiers.new('so','SOLIDIFY');so.thickness=skin;so.offset=1;bake(sh0)
    bm0=B();bm0.from_mesh(sh0.data);bpy.data.objects.remove(sh0)
    raw={m:[min(f(v.co) for f in sd[m])-.004 for v in bm0.verts] for m in order}
    bm0.verts.ensure_lookup_table()
    def smooth_vals(a):
        for _ in range(2):a=[.5*a[v.index]+.5*sum(a[e.other_vert(v).index] for e in v.link_edges)/max(1,len(v.link_edges)) for v in bm0.verts]
        return a
    raw={m:smooth_vals(a) for m,a in raw.items()}
    for k,m in enumerate(order):
        # le zone dei colori più piccoli (guance, occhi...) hanno la precedenza: niente sovrapposizioni
        vals=list(raw[m])
        for m2 in order[:k]:vals=[max(a,-b) for a,b in zip(vals,raw[m2])]
        bm=bm0.copy();bm.verts.ensure_lookup_table()
        val={v:vals[i] for i,v in enumerate(bm.verts)}
        nv=set()
        for e in list(bm.edges):
            a,b=e.verts;da,db=val[a],val[b]
            if (da<0)!=(db<0):
                t=da/(da-db);ne,v=bmesh.utils.edge_split(e,a,t);val[v]=0.;nv.add(v)
        for f in list(bm.faces):
            vs=[v for v in f.verts if v in nv]
            if len(vs)==2:
                try:bmesh.ops.connect_verts(bm,verts=vs)
                except Exception:pass
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if sum(val[v] for v in f.verts)/len(f.verts)>1e-7],context='FACES')
        seen=set()
        for f in list(bm.faces):
            if f in seen or not f.is_valid:continue
            isl=[f];seen.add(f);i=0
            while i<len(isl):
                for e in isl[i].edges:
                    for g in e.link_faces:
                        if g not in seen:seen.add(g);isl.append(g)
                i+=1
            if len(isl)<40:bmesh.ops.delete(bm,geom=isl,context='FACES')
        me=bpy.data.meshes.new(name+'_'+m);bm.to_mesh(me);bm.free()
        if len(me.polygons)==0:bpy.data.meshes.remove(me);continue
        me.materials.append(bpy.data.materials[m]);me.shade_smooth()
        sh=bpy.data.objects.new(name+'_'+m,me);bpy.context.scene.collection.objects.link(sh);sh.parent=parent;out.append(sh)
    bm0.free()
    for x in objs:bpy.data.objects.remove(x)
    return out
