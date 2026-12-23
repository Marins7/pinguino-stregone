"""Scultura a superficie unica: ogni personaggio e' UN solo campo di distanza (SDF) con raccordi morbidi,
trasformato in una sola mesh; i colori sono dipinti sui vertici, non sono pezzi appoggiati."""
from lib import *
import numpy as np
from skimage.measure import marching_cubes
A=np.array
def lin(h):
    c=A([int(h[i:i+2],16)/255 for i in (1,3,5)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def step(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ell(p,c,r,R=None):
    q=p-A(c)
    if R is not None:q=q@R
    r=A(r);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-9)
def cone(p,a,b,ra,rb):
    a,b=A(a,float),A(b,float);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);t=t*t*(3-2*t)*.35+t*.65
    return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def path(p,pts,rs,k=.02):
    """tubo lungo una curva morbida, raggio che varia in modo continuo"""
    P=A(pts,float);n=len(P);t=np.linspace(0,n-1,1+6*(n-1));Q=[]
    for u in t:
        i=min(int(u),n-2);f=u-i;p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,n-1)]
        Q.append(.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3))
    rr=np.interp(t,range(n),rs);d=None
    for a,b,ra,rb in zip(Q[:-1],Q[1:],rr[:-1],rr[1:]):
        e=b-a;h=np.clip(((p-a)@e)/(e@e),0,1);x=np.linalg.norm(p-a-h[...,None]*e,axis=-1)-(ra+(rb-ra)*h);d=x if d is None else np.minimum(d,x)
    return d
def rot(rx=0,ry=0,rz=0):return A(Euler((rx,ry,rz)).to_matrix())
def mirror(p):q=p.copy();q[...,0]=np.abs(q[...,0]);return q
def grad(f,p,e=.0015):
    g=np.stack([f(p+A(v)*e)-f(p-A(v)*e) for v in ((1,0,0),(0,1,0),(0,0,1))],-1)
    return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
def cast(f,o,d,far=2.):
    """primo punto della superficie lungo il raggio"""
    o=A(o,float);d=A(d,float);d/=np.linalg.norm(d);t=0.
    for _ in range(300):
        s=float(f((o+d*t)[None])[0]);t+=s*.6
        if abs(s)<2e-5 or t>far:break
    return o+d*t
def mkobj(name,v,faces,m,parent,nrm=None,col=None):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,f)) for f in faces]);me.materials.append(m)
    if col is not None:
        a=me.color_attributes.new('Color','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[col,np.ones(len(col))].astype(np.float32).ravel());me.color_attributes.active_color=a
    me.validate();me.shade_smooth()
    if nrm is not None:me.normals_split_custom_set_from_vertices([tuple(map(float,x)) for x in nrm])
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.parent=parent;return o
def sculpt(name,f,lo,hi,h,target,m,parent,color=None,ao=.55,T=None):
    """f: campo; color(p,n)->rgb lineare; T=(R,t): posa finale"""
    lo,hi=A(lo,float),A(hi,float);ax=[np.arange(lo[i],hi[i]+h,h) for i in range(3)]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1);V=f(G.reshape(-1,3)).reshape(G.shape[:3])
    v,fa,_,_=marching_cubes(V,0,spacing=(h,h,h));v=v+lo
    fa=fa[:,::-1]
    tmp=mkobj('tmp',v,fa,m,None)
    if len(fa)>target:d=tmp.modifiers.new('d','DECIMATE');d.ratio=target/len(fa);d.use_collapse_triangulate=True;bake(tmp)
    me=tmp.data;v=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    fa=A([tuple(q.vertices) for q in me.polygons]);bpy.data.objects.remove(tmp)
    for _ in range(4):v=v-grad(f,v)*np.clip(f(v),-h,h)[:,None]*.8
    if color is not None:
        for it in range(3):
            c=color(v,grad(f,v,.003));bm=B();vs=[bm.verts.new(x) for x in v]
            for t in fa:
                try:bm.faces.new([vs[k] for k in t])
                except ValueError:pass
            bm.verts.index_update();lim=[.008,.0055,.004][it]*min(1,h/.0052)
            E=[e for e in bm.edges if e.calc_length()>lim and np.abs(c[e.verts[0].index]-c[e.verts[1].index]).max()>.13]
            bmesh.ops.subdivide_edges(bm,edges=E,cuts=1);bmesh.ops.triangulate(bm,faces=[q for q in bm.faces if len(q.verts)>3])
            bm.verts.index_update();v=A([tuple(x.co) for x in bm.verts]);fa=A([[x.index for x in q.verts] for q in bm.faces]);bm.free()
            v=v-grad(f,v)*np.clip(f(v),-h,h)[:,None]*.8
    n=grad(f,v,.003)
    # verso delle facce coerente con le normali
    fn=np.cross(v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]])
    if (fn*n[fa[:,0]]).sum()<0:fa=fa[:,::-1]
    c=None
    if color is not None:
        c=color(v,n);occ=0
        for d_,w in ((.02,.5),(.05,.3),(.1,.2)):occ=occ+w*np.clip((d_-f(v+n*d_))/d_,0,1)
        c=c*(1-ao*occ)[:,None]
    if T is not None:v=v@T[0].T+T[1];n=n@T[0].T
    print(name,len(fa));return mkobj(name,v,fa,m,parent,n,c)
def stroke(name,f,pts,r,m,parent,T=None,sink=.35,d=(0,1,0),res=10):
    """linea sottile adagiata sulla superficie (occhi chiusi, sorriso); pts nel piano xz, proiettati lungo d"""
    P=[]
    for i in range(len(pts)-1):
        for k in range(res):
            t=k/res;P.append((pts[i][0]*(1-t)+pts[i+1][0]*t,pts[i][1]*(1-t)+pts[i+1][1]*t))
    P.append(pts[-1]);Q=[]
    for x,z in P:
        s=cast(f,(x-d[0]*.4,-.75 if d[0]==0 else -.4*d[1],z),d);s=s-grad(f,s[None])[0]*r*sink
        if T is not None:s=T[0]@s+T[1]
        Q.append(tuple(s))
    W=Q[::2] if len(Q)%2 else Q[::2]+[Q[-1]]
    return tube(name,W,r,m,parent,res=3,taper=[.35+.65*math.sin(PI*min(1,max(0,(i+.6)/(len(W)+.2)))) for i in range(len(W))])
def arc(cx,cz,w,h,n=9):return [(cx-w+2*w*i/(n-1),cz-h*math.sin(PI*i/(n-1))) for i in range(n)]
def bead(name,f,x,z,r,sc,m,parent,T,sink=.45,u=24,v=16):
    """occhio/naso incassato nella superficie e orientato come lei"""
    s=cast(f,(x,-.75,z),(0,1,0));n=grad(f,s[None],.01)[0];c=s-n*r*sc[1]*sink
    Rm=Vector(n).to_track_quat('-Y','Z').to_matrix();bm=sphere(r,u=u,v=v,scale=sc)
    M=Matrix(T[0].tolist())@Rm;t=T[0]@c+T[1];bm.transform(Matrix.Translation(Vector(t))@M.to_4x4())
    return obj(name,bm,m,parent),c,n,Rm

PAINT=mat('paint','#ffffff',.85);PAINT.node_tree.nodes  # colore dai vertici
EYEB=mat('eyeGloss','#17100d',.12);LINE=mat('softLine','#3a2114',.7);HI=mat('eyeHi','#ffffff',.3,0,'#ffffff',.6)
NOSER=mat('noseRed','#d8262c',.22,0,'#c01018',.35)
def use_vcol(m):
    nt=m.node_tree;b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='Color'
    nt.links.new(a.outputs['Color'],b.inputs['Base Color'])
use_vcol(PAINT)
def mix(c,t,h):return c*(1-t[:,None])+lin(h)*t[:,None]

# ================== RENNA ==================
def deer(name,lying):
    R=root(name)
    # testa in coordinate proprie (centro testa = origine, muso verso -Y)
    def ears(p):
        q=mirror(p);Rm=rot(0,-.12,0)@rot(0,0,.25);c=A((.175,.03,.075))
        e=ell(q,c,(.09,.026,.047),Rm);cup=ell(q,c+A((.004,-.034,0)),(.07,.03,.03),Rm);return smax(e,-cup,.014)
    def antl(p):
        q=mirror(p)
        d=path(q,[(.048,.02,.095),(.075,.03,.17),(.125,.045,.235),(.135,.03,.31)],[.021,.018,.0155,.012],.02)
        d=smin(d,path(q,[(.085,.032,.185),(.075,-.02,.235)],[.0155,.0115],.02),.022)
        return smin(d,path(q,[(.125,.045,.24),(.185,.05,.275)],[.0145,.011],.02),.022)
    def head(p):
        q=mirror(p)
        d=ell(p,(0,0,0),(.128,.122,.118))
        d=smin(d,ell(q,(.05,-.055,-.04),(.07,.07,.06)),.05)      # guance
        d=smin(d,ell(p,(0,-.125,-.04),(.066,.068,.052)),.06)      # muso
        return smin(d,ears(p),.03)
    def headA(p):return smin(head(p),antl(p),.02)
    if lying:HR,HC=rot(.12,0,.32),A((.03,-.235,.205))
    else:HR,HC=rot(.06,0,0),A((0,-.2,.665))
    loc=lambda p:(p-HC)@HR
    def body(p):
        q=mirror(p)
        if lying:
            d=ell(p,(0,.08,.15),(.165,.235,.15));d=smin(d,ell(p,(0,-.07,.15),(.13,.13,.13)),.08)
            d=smin(d,ell(q,(.115,.17,.105),(.085,.125,.105)),.05)
            d=smin(d,path(q,[(.17,.2,.05),(.175,.06,.042),(.165,-.02,.04)],[.045,.04,.037],.03),.04)
            d=smin(d,path(q,[(.095,-.06,.1),(.125,-.2,.05),(.115,-.325,.04)],[.06,.044,.038],.03),.05)
            d=smin(d,ell(p,(0,.325,.18),(.035,.045,.04)),.03)
        else:
            d=ell(p,(0,.05,.375),(.145,.2,.135));d=smin(d,ell(p,(0,-.08,.4),(.122,.12,.13)),.08)
            d=smin(d,cone(p,(0,-.09,.44),(0,-.18,.6),.105,.085),.07)
            d=smin(d,path(q,[(.075,-.09,.33),(.078,-.095,.19),(.08,-.1,.035)],[.064,.044,.046],.03),.045)
            d=smin(d,ell(q,(.08,.15,.345),(.075,.095,.11)),.05)
            d=smin(d,path(q,[(.085,.16,.29),(.084,.185,.18),(.082,.17,.035)],[.066,.044,.046],.03),.045)
            d=smin(d,ell(p,(0,.255,.44),(.034,.045,.05),rot(.5,0,0)),.03)
        return smax(d,-(p[...,2]-.004),.02)
    def full(p):return smin(body(p),headA(loc(p)),.05 if not lying else .045)
    ax=np.linalg.inv(np.eye(3))
    def color(p,n):
        l=loc(p);q=mirror(p);lq=mirror(l);c=np.tile(lin('#b87545'),(len(p),1))
        hd=headA(l);bd=body(p);onhead=step(-.02,.02,bd-hd)
        # dorso piu' scuro, pancia e petto chiari
        zc=.15 if lying else .375
        c=mix(c,step(.02,.13,p[:,2]-zc)*(1-onhead)*.45,'#8f5530')
        belly=step(-.1,-.75,n[:,2])*step(.17,.1,np.abs(p[:,0]))*(1-onhead)*(p[:,2]>(.1 if not lying else 0))*(1 if not lying else 0)
        belly=belly*step(.24,.29,p[:,2]) if not lying else belly
        c=mix(c,belly,'#f3dfc2')
        chest=step(.085,.055,np.sqrt(p[:,0]**2+((p[:,2]-(.42 if not lying else .13))*.62)**2))*step(-.02,-.35,n[:,1])*(1-onhead)*(p[:,1]<-.05)
        c=mix(c,chest,'#f3dfc2')
        # macchioline da cerbiatto
        for (x,y) in [(.055,.0),(.1,.06),(.05,.11),(.105,.15),(.06,.2),(.115,.0)]:
            z=0;dd=np.sqrt((q[:,0]-x)**2+(p[:,1]-y)**2);c=mix(c,step(.018,.011,dd)*step(.15,.45,n[:,2])*(1-onhead)*.85*(p[:,2]>zc),'#f0d6b0')
        # zoccoli
        if lying:hoof=np.maximum(step(-.285,-.3,p[:,1])*step(.11,.09,p[:,2])*step(.05,.07,q[:,0]),step(.015,.0,p[:,1])*step(.145,.155,q[:,0])*step(.1,.08,p[:,2])*step(-.09,-.07,p[:,1]))
        else:hoof=step(.066,.056,p[:,2])
        c=mix(c,hoof*(1-onhead),'#4a3022')
        tail=step(.0,-.012,ell(p,(0,.345,.185) if lying else (0,.275,.44),(.05,.045,.06)));c=mix(c,tail,'#f3dfc2')
        # muso chiaro, contorno occhi, guance rosa
        mz=ell(l,(0,-.155,-.058),(.078,.085,.05));c=mix(c,step(.006,-.006,mz)*onhead,'#f6e6cd')
        for (x,z,r,h,t) in [(.088,-.035,.03,'#f0958a',.55)]:
            dd=np.sqrt((lq[:,0]-x)**2+(l[:,2]-z)**2);c=mix(c,step(r,r*.25,dd)*t*step(.0,-.05,l[:,1])*onhead,h)
        c=mix(c,step(.05,.0,np.abs(l[:,0]))*step(.03,.1,l[:,2])*onhead*.35,'#8f5530')
        # interno orecchie
        Rm=rot(0,-.12,0)@rot(0,0,.25);ein=ell(lq,A((.179,-.004,.075)),(.066,.032,.027),Rm)
        c=mix(c,step(.006,-.004,ein),'#f2b8a6')
        an=step(.004,-.004,antl(l)-head(l));c=mix(c,an,'#dcb988');c=mix(c,an*step(.2,.32,l[:,2])*.6,'#f3e2c4')
        return c
    T=(HR,HC);lo=(-.3,-.46,-.02) if lying else (-.3,-.42,-.02);hi=(.32,.42,.62) if lying else (.3,.36,1.02)
    sculpt(name+'Sculpt',full,lo,hi,.0065,9500,PAINT,R,color)
    fh=lambda p:head(p)
    # naso e occhi incassati nella testa
    _,c,n,_=bead(name+'Nose',fh,0,-.022,.026,(1.1,.8,.85),NOSER,R,T,sink=.35)
    def onb(c,n,off,r):
        w=T[0]@(c+A(off))+T[1];obj(name+'Hi',sphere(r,u=10,v=8),HI,R,loc=tuple(w))
    for s in (-1,1):
        if lying:
            stroke(name+'Lid',fh,arc(s*.062,.008,.021,.013),.0042,LINE,R,T)
        else:
            _,c,n,Rm=bead(name+'Eye',fh,s*.062,.004,.0195,(.95,.6,1.25),EYEB,R,T,sink=.35)
            e=A(Rm)@A((-.006,-.0112,.0115));onb(c,n,e,.0052)
            e=A(Rm)@A((.0055,-.0112,-.0075));onb(c,n,e,.0028)
        stroke(name+'Smile',fh,[(s*.0,-.062),(s*.008,-.07),(s*.02,-.071),(s*.031,-.062)],.0032,LINE,R,T)
    stroke(name+'Phil',fh,[(0,-.046),(0,-.063)],.003,LINE,R,T)
    # sciarpa: segue esattamente il collo (e' il campo del collo "gonfiato"), non un anello
    nk=A((0,-.135,.52)) if not lying else A((.01,-.135,.2));na=A((0,-.35,1.)) if not lying else A((.1,-1.,.45));na=na/np.linalg.norm(na)
    core=(lambda p:cone(p,(0,-.07,.4),(0,-.2,.64),.108,.092)) if not lying else (lambda p:smin(cone(p,(0,.0,.14),HC,.125,.1),body(p)+.0,.03))
    if not lying:
        def scarf(p):
            s=(p-nk)@na;b=smin(core(p),body(p),.03)
            d=smax(np.abs(s)-.03,b-.026-.004*np.cos(s*150),.022);d=smax(d,-(b-.002),.01)
            tail=ell(p,(.06,-.222,.425),(.032,.016,.085),rot(.12,.12,0));kn=ell(p,(.045,-.218,.505),(.032,.026,.03))
            return smin(d,smin(tail,kn,.02),.02)
        def sc(p,n):
            c=np.tile(lin('#c3202e'),(len(p),1));c=mix(c,step(-.2,.6,np.sin(p[:,2]*170))*.18,'#8c1420')
            return mix(c,step(.378,.366,p[:,2]),'#fff3e0')
        sculpt(name+'ScarfSculpt',scarf,(-.2,-.34,.3),(.2,.12,.68),.006,4200,PAINT,R,sc,ao=.4)

# ================== PINGUINO STREGONE (mesh unica: corpo, testa, ali, barba, becco) ==================
def peng_fields():
    def trunk(p):
        d=ell(p,(0,0,.23),(.195,.168,.235));d=smin(d,ell(p,(0,-.006,.45),(.15,.142,.14)),.11);return d
    def wings(p):
        q=mirror(p);z=A((.02,-.085,-.2));z/=np.linalg.norm(z);o=A((1,-.25,0));o=o-z*(o@z);o/=np.linalg.norm(o);y=np.cross(z,o)
        return ell(q,(.178,-.045,.27),(.026,.062,.135),np.stack([o,y,z],1))
    def beard(p):
        # larga sulle guance, piatta e a punta morbida, a ciocche ondulate
        q=p*A((.5,1,1));d=path(q,[(0,-.112,.40),(0,-.142,.345),(0,-.166,.28),(.004,-.172,.215)],[.050,.044,.030,.010])
        w=p[...,0]*(1+1.1*np.clip(.40-p[...,2],0,.2)/.2);g=np.cos(w*105+1.1*np.sin(p[...,2]*38))
        return d+.0042*g*np.clip((.415-p[...,2])*16,0,1)*np.clip((p[...,2]-.2)*18,.25,1)
    def must(p):
        q=mirror(p);return path(q,[(.004,-.156,.415),(.036,-.158,.408),(.07,-.142,.409),(.1,-.112,.43)],[.015,.0185,.0135,.0045])
    def brow(p):
        q=mirror(p);return path(q,[(.032,-.131,.527),(.062,-.122,.538),(.092,-.098,.525)],[.0075,.011,.005],.01)
    def beak(p):return path(p,[(0,-.125,.45),(0,-.165,.447),(0,-.186,.436)],[.03,.019,.007],.02)
    return trunk,wings,beard,must,brow,beak
def penguin(R,T):
    trunk,wings,beard,must,brow,beak=peng_fields()
    base=lambda p:smin(trunk(p),wings(p),.035)
    face=lambda p:trunk(p)
    def full(p):
        d=smin(base(p),beard(p),.03);d=smin(d,must(p),.012);return smin(d,beak(p),.012)
    def color(p,n):
        q=mirror(p);c=np.tile(lin('#1d2336'),(len(p),1))
        # viso a cuore + pancia bianchi, dipinti
        X,Z=q[:,0],p[:,2];h=np.sqrt((X-.052)**2+((Z-.475)*.95)**2)-.068
        h=smin(h,np.sqrt(X**2+((Z-.42)*1.1)**2)-.088,.03);h=smin(h,np.sqrt((X/.135)**2+((Z-.19)/.2)**2)*.135-.135,.05)
        w=step(.004,-.004,h)*(p[:,1]<0)*(wings(p)-trunk(p)>-.004);c=mix(c,w,'#fbfaf8')
        dd=np.sqrt((X-.083)**2+(Z-.447)**2);c=mix(c,step(.026,.006,dd)*(p[:,1]<0)*.75,'#ff9fae')
        b=np.minimum(beard(p),must(p));o=np.minimum(trunk(p),wings(p))
        c=mix(c,step(.003,-.003,b-o),'#ffffff')
        w_=p[:,0]*(1+1.1*np.clip(.40-Z,0,.2)/.2);g=np.cos(w_*105+1.1*np.sin(Z*38));bd=step(.002,-.002,beard(p)-np.minimum(o,must(p)))
        c=mix(c,bd*step(.2,1.,g)*step(.42,.38,Z)*.6,'#a9b1cf')
        rim=np.exp(-((beard(p)-o)/.006)**2)*step(.40,.37,Z)*(beard(p)-o>-.002);c=mix(c,rim*.45*step(.0,-.03,p[:,1]),'#b4bbd4')
        mr=np.exp(-((must(p)-np.minimum(beard(p),o))/.004)**2);c=mix(c,mr*.5*(p[:,1]<-.09),'#a9b1cf')
        k=beak(p);c=mix(c,step(.0025,-.0025,k-np.minimum(o,b)),'#f7a01f');return c
    sculpt('penguinSculpt',full,(-.27,-.26,-.02),(.27,.2,.62),.0055,10000,PAINT,R,color,ao=.45,T=T)
    fc=lambda p:trunk(p)
    for s in (-1,1):
        stroke('pLid',fc,arc(s*.054,.484,.024,.015),.0046,mat_line,R,T,sink=.2)
        for k,(dx,dz) in enumerate([(-.012,-.0125),(.0,-.0152),(.012,-.0125)]):
            x=s*.054+dx;stroke('pLash',fc,[(x,.484+dz),(x+dx*.5,.484+dz-.0095)],.0024,mat_line,R,T,sink=.1,res=4)
    # occhi aperti (nascosti finche' dorme): materiali a parte cosi' il sito li accende
    EO=mat('eyeOpen','#141018',.12);HO=mat('eyeOpenHi','#ffffff',.3,0,'#ffffff',.6)
    for s in (-1,1):
        _,c,n,Rm=bead('pOpen',fc,s*.054,.487,.0195,(.95,.6,1.25),EO,R,T,sink=.3)
        for e,rr in (((-.006,-.0115,.0115),.0054),((.0055,-.0115,-.0075),.0029)):obj('pOpenHi',sphere(rr,u=10,v=8),HO,R,loc=tuple(T[0]@(c+A(Rm)@A(e))+T[1]))
    # sciarpa che segue il corpo no: c'e' la barba. Cappello da mago in un pezzo solo
    HT=rot(-.1,.06,0);HC=A((0,.006,.552))
    loc=lambda p:(p-HC)@HT
    sp=[(0,0,-.02),(0,0,.05),(.005,.0,.12),(.022,-.004,.185),(.06,-.012,.235),(.108,-.022,.252),(.142,-.03,.236)];sr=[.137,.118,.088,.062,.041,.024,.013]
    def cone_(l):return path(l,sp,sr,.03)
    def brim(l):
        r=np.sqrt(l[...,0]**2+l[...,1]**2);a=np.arctan2(l[...,1],l[...,0]);z=l[...,2]-(.012+.010*np.sin(2*a+.6)+.35*np.clip(r-.13,0,1)**1.5*3*.5)
        return smax(r-.222,np.abs(z)-.0075,.012)*.85
    def hat(p):
        l=loc(p);d=smin(cone_(l),brim(l),.022);return smax(d,-(trunk(p)+.012),.006)
    def hc(p,n):
        l=loc(p);r=np.sqrt(l[:,0]**2+l[:,1]**2);c=np.tile(lin('#4a33b4'),(len(p),1));c=mix(c,step(.05,.25,l[:,2])*.5,'#35228c')
        c=mix(c,step(.206,.212,r)*(l[:,2]<.08),'#f3c14b')
        c=mix(c,step(.026,.03,l[:,2])*step(.058,.054,l[:,2])*(r<.15),'#f3c14b');return c
    sculpt('hatSculpt',hat,(-.27,-.27,.5),(.27,.27,.9),.0055,5000,PAINT,R,hc,ao=.35,T=T)
    # stelle e luna ricamate: seguono la curva del cappello
    hf=lambda p:cone_(loc(p))
    def patch(name,poly,cx,cz):
        import mathutils
        bm=B();vs=[bm.verts.new((x,0,z)) for x,z in poly];bm.faces.new(vs);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=2,use_grid_fill=True)
        for v in bm.verts:
            s=cast(hf,(cx+v.co.x,-.6,cz+v.co.z),(0,1,0));g=grad(hf,s[None])[0];w=T[0]@(s+g*.0022)+T[1];v.co=Vector(w)
        bm.normal_update();me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();me.materials.append(STARM);me.shade_smooth()
        o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.parent=R
    def star(r,a=0):return [((r if i%2==0 else r*.45)*math.sin(i*PI/5+a),(r if i%2==0 else r*.45)*math.cos(i*PI/5+a)) for i in range(10)]
    patch('hs1',star(.024,.2),-.05,.655);patch('hs2',star(.015,-.2),.055,.635);patch('hs3',star(.013,.4),-.012,.735)
    moon=[(.024*math.cos(t),.024*math.sin(t)) for t in np.linspace(.9,2*PI-.9,16)]+[(.009+.0185*math.cos(t),.0185*math.sin(t)) for t in np.linspace(2*PI-1.45,1.45,12)]
    patch('hm',moon,.022,.69)
    return full,trunk,wings
mat_line=mat('lidLine','#1a1f30',.7);STARM=mat('starGold','#ffd564',.5,0,'#c98a18',.25)

# ================== SCHIACCIANOCI (mesh unica dipinta; di metallo solo bottoni, fibbia, spalline) ==================
def rcyl(p,c,ra,rb,h,k):
    """tronco di cono verticale con spigoli arrotondati, base in c"""
    q=p-A(c);t=np.clip(q[...,2]/h,0,1);r=np.hypot(q[...,0],q[...,1])-(ra+(rb-ra)*t)
    return smax(r,np.abs(q[...,2]-h/2)-h/2,k)
def nut_sculpt(R):
    GOLD=bpy.data.materials['gold']
    def parts(p):
        q=mirror(p)
        return [
         ('#23407f',rcyl(q,(.045,0,.04),.036,.042,.18,.012)),
         ('#17171f',smin(ell(q,(.047,-.024,.03),(.04,.066,.032)),rcyl(q,(.045,0,.01),.04,.041,.075,.014),.02)),
         ('#c5202f',smin(smin(ell(p,(0,0,.33),(.094,.086,.125)),rcyl(p,(0,0,.205),.091,.085,.12,.02),.05),path(q,[(.09,0,.402),(.147,-.004,.335),(.169,-.02,.262)],[.035,.029,.027]),.012)),
         ('#fdfdfb',ell(q,(.172,-.027,.226),(.027,.029,.03))),
         ('#f3cba6',ell(p,(0,0,.485),(.078,.074,.074))),
         ('#17171f',smin(rcyl(p,(0,.002,.53),.077,.088,.165,.016),ell(p,(0,-.05,.538),(.066,.05,.012)),.012)),
         ('#d8283a',ell(p,(0,-.02,.735),(.021,.021,.05))),
         ('#fbfaf6',smin(path(p*A((.68,1,1)),[(0,-.056,.462),(0,-.072,.434),(0,-.08,.408)],[.032,.026,.011]),path(q,[(.004,-.082,.473),(.03,-.08,.468),(.058,-.062,.482)],[.0125,.0135,.0045]),.006)),
         ('#e88f80',ell(p,(0,-.083,.49),(.0145,.017,.0145)))]
    ks=[0,.008,.008,.006,.01,.006,.008,.008,.006]
    def f(p):
        p=A(p);d=None
        for (c,e),k in zip(parts(p),ks):d=e if d is None else smin(d,e,k)
        return smax(d,-(p[...,2]-.002),.006)
    def color(p,n):
        P=parts(p);D=np.stack([e for _,e in P],1);i=D.argmin(1);C=np.stack([lin(c) for c,_ in P]);w=np.exp(-(D-D.min(1,keepdims=True))/.0011);w/=w.sum(1,keepdims=True);c=w@C
        q=mirror(p);dd=np.hypot(q[:,0]-.047,p[:,2]-.478);c=mix(c,step(.018,.005,dd)*(i==4)*.6*(p[:,1]<0),'#ef8d86')
        g=np.cos(p[:,0]*190)*(i==7)*step(.455,.44,p[:,2]);return mix(c,step(.1,1,-g)*.4,'#b9bccb')
    sculpt('nutSculpt',f,(-.215,-.13,-.01),(.215,.13,.81),.0052,11000,PAINT,R,color,ao=.4)
    hd=lambda p:ell(p,(0,0,.485),(.078,.074,.074))
    for z in (.275,.32,.365):obj('nBtn',sphere(.0105),GOLD,R,loc=tuple(cast(f,(0,-.6,z),(0,1,0))))
    for s in (-1,1):
        s0=cast(hd,(s*.028,-.6,.508),(0,1,0));obj('nEye',sphere(.0095,scale=(1,.6,1.25)),EYEB,R,loc=tuple(s0));obj('nEyeHi',sphere(.0028,u=8,v=6),HI,R,loc=tuple(s0+A((-.003,-.0065,.004))))
        stroke('nBrow',hd,[(s*.016,.524),(s*.028,.529),(s*.04,.524)],.003,LINE,R)
        obj('nEpau',sphere(.036,scale=(1,1,.42)),GOLD,R,loc=(s*.1,0,.417),rot=(0,s*.3,0))
        obj('nCuff',torus(.0285,.0065,24,10),GOLD,R,loc=(s*.1705,-.0215,.25),rot=(.2,-s*.25,0))

# ================== OGGETTI DELLA STORIA ==================
def build_story():
    GOLD=bpy.data.materials['gold'];BRASS=bpy.data.materials['brass'];BELL=bpy.data.materials['bell']
    # --- bacchetta magica (punta verso +Z)
    R=root('wand')
    st=lambda p:path(p,[(0,0,.0),(.004,.002,.06),(-.003,0,.14),(.001,0,.246)],[.0105,.0095,.0075,.005])
    def wf(p):
        a=np.arctan2(p[...,1],p[...,0]);d=st(p)-.0011*np.cos(a-p[...,2]*110)*step(.075,.06,p[...,2])
        d=smin(d,ell(p,(0,0,-.003),(.0135,.0135,.0125)),.005);return smin(d,ell(p,(0,0,.079),(.0128,.0128,.0065)),.004)
    def wc(p,n):
        c=np.tile(lin('#6b3f22'),(len(p),1));c=mix(c,step(.2,.9,np.sin(p[:,2]*240+np.arctan2(p[:,1],p[:,0])))*.35,'#8f5a32')
        g=np.maximum(step(.0125,.0085,np.abs(p[:,2]-.079)),step(.006,.002,p[:,2]));return mix(c,g,'#ffcb52')
    sculpt('wandSculpt',wf,(-.025,-.025,-.025),(.025,.025,.24),.0016,3200,PAINT,R,wc,ao=.3)
    # stella piena e arrotondata
    def starf(p):
        x,z=p[...,0],p[...,2]-.262;r=np.hypot(x,z);a=(np.arctan2(x,z)+PI/5)%(2*PI/5)-PI/5;a=np.abs(a)
        px,pz=r*np.sin(a),r*np.cos(a);nx,nz=math.cos(.32),math.sin(.32);e=(px*nx+(pz-.044)*nz)
        return smax(smax(e,-e-1,.001),np.abs(p[...,1])-.012*np.clip(1-r/.052,.12,1)-.001,.006)
    sculpt('starSculpt',starf,(-.05,-.02,.21),(.05,.02,.315),.0016,2400,mat('wandStar','#ffd45e',.35,0,'#ffb52e',.9),R)
    empty('tip',R,(0,0,.262))
    # --- tazza a forma di omino di pan di zenzero
    R=root('gingerMug')
    cup=lambda p:smax(ell(p,(0,0,.137),(.0585,.0555,.053)),p[...,2]-.171,.006)
    def g0(p):
        q=mirror(p);d=smin(ell(p,(0,0,.066),(.041,.031,.037)),path(q,[(.031,-.002,.0205),(.023,0,.05)],[.0205,.0215]),.012)
        d=smin(d,path(q,[(.03,0,.079),(.055,-.004,.084),(.077,-.008,.097)],[.0175,.016,.0165]),.012);d=smin(d,cup(p),.012)
        return smin(d,path(p,[(0,.045,.158),(0,.077,.152),(0,.084,.13),(0,.072,.112),(0,.044,.108)],[.0085]*5),.006)
    def gm(p):
        d=smax(g0(p),-smax(ell(p,(0,0,.139),(.0515,.0485,.045)),-(p[...,2]-.105),.006),.004);d=smax(d,-rcyl(p,(0,0,.15),.0395,.0385,.05,.004),.003);return smax(d,-(p[...,2]-.001),.004)
    def gc(p,n):
        q=mirror(p);x,y,z=q[:,0],p[:,1],p[:,2];a=np.arctan2(p[:,0],-p[:,1]);r=np.hypot(p[:,0],y)
        c=np.tile(lin('#bd7336'),(len(p),1));c=mix(c,step(.5,1,np.sin(p[:,0]*900)*np.sin(z*830)*np.sin(y*870))*.25,'#8d4f20')
        c=mix(c,step(-.0006,.0006,z-(.160+.0055*np.sin(a*6)))*(r>.036),'#fff8ec')      # glassa sul bordo
        c=mix(c,step(.0095,.002,np.hypot(x-.029,z-.125))*(y<0)*(z>.1)*.75,'#ff8f86');return c
    sculpt('gingerSculpt',gm,(-.1,-.06,-.004),(.1,.1,.182),.0026,9500,PAINT,R,gc,ao=.45)
    hd=lambda p:cup(p);WI=mat('icing','#fff8ec',.6)
    for s in (-1,1):
        s0=cast(hd,(s*.0165,-.2,.139),(0,1,0));obj('gEye',sphere(.0048,scale=(1,.6,1.2)),EYEB,R,loc=tuple(s0));obj('gEyeHi',sphere(.0014,u=8,v=6),HI,R,loc=tuple(s0+A((-.0014,-.0031,.002))))
    pts=[(.0155*math.sin(t),.1285-.0085*math.cos(t)+.0045) for t in np.linspace(-1.15,1.15,9)]
    Q=[tuple(cast(hd,(x,-.2,z),(0,1,0))) for x,z in pts];tube('gSmile',Q,.0015,LINE,R,res=3)
    wav=lambda x0,z0,x1,z1,a,m:[(x0+(x1-x0)*i/8+(-(z1-z0))*a*(1 if i%2 else -1),z0+(z1-z0)*i/8+(x1-x0)*a*(1 if i%2 else -1)) for i in range(9)]
    for s in (-1,1):
        stroke('gIce',g0,wav(s*.060,.0985,s*.067,.0755,.09,1),.0021,WI,R,res=3);stroke('gIce',g0,wav(s*.0135,.024,s*.049,.024,.07,1),.0021,WI,R,res=3)
    for zz,h in ((.081,'gumRed'),(.0655,'gumGreen'),(.050,'gumRed')):
        obj('gBtn',sphere(.0052,scale=(1,.7,1)),mat(h,'#d6283a' if h=='gumRed' else '#2a9259',.25),R,loc=tuple(cast(g0,(0,-.2,zz),(0,1,0))))
    obj('gTea',cyl(.0425,.0425,.002,32,loc=(0,0,.156)),mat('tea','#b5521a',.12),R)
    # --- slitta (davanti = -Y)
    R=root('sleigh')
    top=lambda y:.60+.44*step(.12,.66,y)+.24*step(-.32,-.74,y)
    bot=lambda y:.27+.22*np.clip(np.abs(y+.02)/.8,0,1)**3
    def slab(p,o,fl):
        x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];w=.40+.06*step(.3,1.,z)-.05*step(-.35,-.8,y)
        return smax(smax(x-w+o,np.abs(y-.0)-.74+o,.12),smax((bot(y)+o*fl-z)*.8,(z-top(y)-(0 if o==0 else 9))*.75,.05),.05)
    body=lambda p:smax(slab(p,0,1),-slab(p,.05,1.6),.018)
    def sc(p,n):
        x,y,z=np.abs(p[:,0]),p[:,1],p[:,2];out=slab(p,0,1)>-.02;c=np.tile(lin('#c3172b'),(len(p),1));c=mix(c,step(.55,.3,z)*.4,'#8c0f1f')
        ins=slab(p,.05,1.6)<.012;c=mix(c,1.*ins,'#7a1420')
        e=top(y)-z;c=mix(c,step(.052,.046,e),'#f7c04a')
        return c
    sculpt('sleighSculpt',body,(-.5,-.8,.2),(.5,.8,1.12),.016,9000,PAINT,R,sc,ao=.4)
    for s in (-1,1):
        tube('slRun',[(s*.33,.86,.075),(s*.33,.7,.04),(s*.33,.2,.03),(s*.33,-.45,.03),(s*.33,-.78,.07),(s*.33,-.98,.2),(s*.33,-1.0,.36),(s*.33,-.88,.42),(s*.33,-.81,.34),(s*.33,-.87,.29)],.022,BRASS,R,res=8)
        for y in (.45,-.35):tube('slStrut',[(s*.33,y-.1,.035),(s*.32,y-.04,.16),(s*.29,y,.33)],.016,BRASS,R,res=5);tube('slStrut',[(s*.33,y+.1,.035),(s*.32,y+.04,.16),(s*.29,y,.33)],.016,BRASS,R,res=5)
    # cordoncino e stelle dorate che seguono la fiancata
    for s_ in (-1,1):
        hit=lambda y,z:cast(body,(s_*1.,y,z),(-s_,0,0))
        tube('slTrim',[tuple(hit(y,float(top(np.float64(y)))-.105)) for y in np.linspace(-.6,.6,25)],.0085,GOLD,R,res=2)
        tube('slTrim',[tuple(hit(y,float(bot(np.float64(y)))+.085)) for y in np.linspace(-.55,.55,21)],.0085,GOLD,R,res=2)
        for cy,cz,rr in ((.42,.66,.07),(.12,.47,.05),(-.2,.45,.05),(-.5,.56,.06)):
            bm=B();vs=[bm.verts.new((0,(rr if i%2==0 else rr*.47)*math.sin(i*PI/5),(rr if i%2==0 else rr*.47)*math.cos(i*PI/5))) for i in range(10)];bm.faces.new(vs if s_>0 else vs[::-1]);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=2,use_grid_fill=True)
            for v in bm.verts:w=hit(cy+v.co.y,cz+v.co.z);v.co=Vector(w+grad(body,w[None])[0]*.005)
            obj('slStar',bm,STARM,R)
    # panche imbottite
    def cush(c,r):
        def f(p):
            q=np.abs(p-A(c));e=smax(smax(q[...,0]-r[0],q[...,1]-r[1],.05),q[...,2]-r[2],.05);return e+.006*np.cos((p[...,0]-c[0])*38)*np.cos((p[...,1]-c[1])*38)
        return f
    gr=lambda p,n:np.tile(lin('#1f6b45'),(len(p),1))
    sculpt('cush1',cush((0,.36,.52),(.35,.2,.07)),(-.4,.1,.4),(.4,.62,.64),.016,2200,PAINT,R,gr);bpy.data.objects['cush1'].name='cushSculpt1'
    sculpt('cushSculpt2',cush((0,-.25,.47),(.34,.13,.06)),(-.4,-.45,.36),(.4,-.06,.58),.016,1800,PAINT,R,gr)
    for s in (-1,1):obj('slBell',sphere(.035),BELL,R,loc=(s*.3,-.77,.72))
