import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from lib import *
bpy.ops.wm.read_factory_settings(use_empty=True)
OUT=sys.argv[-1]

# ---------- materiali ----------
BLACK=mat('pengBlack','#1b2230',.45);WHITE=mat('white','#f7f8fb',.55);ORANGE=mat('beak','#f49a1c',.45)
PINK=mat('cheek','#ff9fb0',.7);HAT=mat('hat','#3b2a8f',.6);HATB=mat('hatBand','#6a4fe0',.5);GOLD=mat('gold','#f2c14e',.3,1.)
GREEN=mat('scarf','#1f7a4d',.8);RED=mat('red','#c8202f',.75);WOOD=mat('wood','#8a5a32',.55);WOODD=mat('woodDark','#5e3a1d',.6)
WOODL=mat('woodLight','#b07a48',.55);CREAM=mat('cream','#f4ede3',.8);SHEET=mat('sheet','#fbfaf6',.9)
STONE=[mat('stone%d'%i,c,.9) for i,c in enumerate(['#8d929e','#a0a5b0','#7b808c','#979ca8'])];MORTAR=mat('mortar','#5d616c',1)
SOOT=mat('soot','#1a120c',1);BARK=mat('bark','#5a3418',.9);LOGEND=mat('logEnd','#d8b07a',.8)
FUR=mat('fur','#a06a3a',.8);FURL=mat('furLight','#efdcc0',.85);FURD=mat('furDark','#4a2e18',.7);NOSE=mat('nose','#ff2a2a',.3,0,'#ff1a1a',2.)
EYE=mat('eye','#121212',.2);HOOF=mat('hoof','#2b2018',.6);BELL=mat('bell','#ffcf3a',.25,1.)
TREEG=mat('treeGreen','#1f7a4a',.8);TREEG2=mat('treeGreen2','#2a9259',.8);SNOW=mat('snow','#f6f9ff',.85)
SOFA=mat('sofa','#b3202c',.85);SOFAD=mat('sofaDark','#8e1822',.85)
IRON=mat('iron','#2b2b33',.45,.8);GLASSW=mat('lampGlass','#ffd98a',.3,0,'#ffc66a',3.);BRASS=mat('brass','#d9a640',.3,1.)
ICE=mat('ice','#e6f0fb',.35);ICEJ=mat('iceJoint','#a9bdd8',.9);ICICLE=mat('icicle','#dff3ff',.1)
CLOTH=mat('cloth','#b3202c',.9);LACE=mat('lace','#fff8ee',.9);MUG=mat('mug','#f4ede3',.35);COCOA=mat('cocoa','#5a3018',.4)
PAPER=mat('paper','#d62839',.55);RIBBON=mat('ribbon','#ffc94a',.35,.3)
BLUE=mat('blue','#1d3b8a',.5);SKIN=mat('skin','#f3cfae',.6);NUTBLK=mat('nutBlack','#16161d',.35)
LEAF=mat('leaf','#2e8b57',.6);BERRY=mat('berry','#d62839',.3);ROCK=mat('rock','#6d82ad',.95)
BASKET=mat('basket','#b0804c',.9);PURPLE=mat('rugPurple','#5b3fd0',.95)

# coperta rossa con stelle (texture)
def bl_tex(u,v):
    import math
    r,g,b=raw('#c8202f')
    for (cx,cy,R) in [(.15,.25,.06),(.45,.65,.05),(.75,.3,.07),(.3,.85,.04),(.85,.8,.05),(.6,.08,.04)]:
        dx,dy=u-cx,v-cy;d=math.hypot(dx,dy);a=math.atan2(dy,dx);k=R*(.55+.45*math.cos(5*a))
        if d<k:return raw('#fff2d0')
    if (u*8)%1<.04 or (v*8)%1<.04:return raw('#b01b28')
    return (r,g,b)
BLANKET=mat('blanket','#ffffff',.95,img=image('blanketTex',96,96,bl_tex))
def plank_tex(u,v):
    import math
    k=(u*5)%1;base=raw('#7a4a26');g=.85+.15*math.sin(v*40+u*13)+.08*math.sin(v*97)
    if k<.04 or k>.96:return raw('#3e220e')
    return tuple(c*g for c in base)
DOORW=mat('doorWood','#ffffff',.7,img=image('doorTex',64,128,plank_tex))

def penguin_head(P,F=None):
    F=F if F is not None else []
    """testa del pinguino stregone che dorme; faccia verso -Y, alto +Z"""
    F.append(obj('pHead',sphere(.15,u=32,v=20,scale=(1,.95,1)),BLACK,P))
    F.append(obj('pFace',sphere(.13,loc=(0,-.075,-.02),scale=(.9,.6,.85),u=32,v=20),WHITE,P))
    # becco morbido
    F.append(obj('pBeak',cyl(.04,.006,.1,16,loc=(0,-.165,-.03),rot=(PI/2,0,0)),ORANGE,P,sub=1))
    for s in (-1,1):
        tube('pEye%d'%s,[(s*.075,-.152,.006),(s*.05,-.162,.02),(s*.025,-.155,.006)],.0065,BLACK,P,res=8)
        F.append(obj('pCheek%d'%s,sphere(.025,loc=(s*.075,-.135,-.04),scale=(1,.4,.7)),PINK,P))
    # barba bianca da stregone
    F.append(obj('pBeard',sphere(.055,loc=(0,-.12,-.1),scale=(1,.55,1.2),u=20,v=14),WHITE,P,sub=1))
    # cappello da mago piegato con stelle
    H=empty('pHat',P,(0,.04,.12),(.15,.3,0))
    hb=lathe([(0.15,0),(.145,.03),(.11,.1),(.075,.2),(.04,.3),(.015,.38),(0,.4)],32)
    def bend(o):
        m=o.modifiers.new('bd','SIMPLE_DEFORM');m.deform_method='BEND';m.angle=math.radians(-70);m.deform_axis='Y';m.origin=None
    obj('pHatCone',hb,HAT,H,mods=bend,sub=1)
    obj('pHatBrim',torus(.145,.018,40,10,scale=(1,1,.7)),HATB,H,sub=1)
    for i,(a,z) in enumerate([(-1.6,.07),(-2.4,.11),(-.8,.12),(-1.9,.16)]):
        r=.135-z*.26;st=prism(star_pts(.028,.012),.008);obj('pHatStar%d'%i,st,GOLD,H,loc=(math.cos(a)*r,math.sin(a)*r,z),rot=(PI/2-.3,0,a+PI/2),bevel=.002,bseg=1)
    # sciarpa
    obj('pScarf',torus(.12,.035,32,12,loc=(0,.0,-.13),scale=(1,1,.8)),GREEN,P,sub=1)
    obj('pScarfTail',box(.06,.02,.16,loc=(.08,-.1,-.2),rot=(0,.3,.2)),GREEN,P,bevel=.008)

# ================== LETTO ==================
def build_bed():
    R=root('bedset');L,Wd=1.3,.72
    # rete e cornice
    obj('bedRail',box(L,Wd,.14,loc=(0,0,.22)),WOOD,R,bevel=.02)
    for x in (-L/2+.04,L/2-.04):
        for y in (-Wd/2+.04,Wd/2-.04):obj('bedLeg',lathe([(.035,0),(.03,.06),(.04,.1),(.035,.16)],16,loc=(x,y,0)),WOODD,R)
    # testiera ad arco con pannelli
    hp=prism(arch_pts(Wd/2*0.98,.42,24,Wd/2),.07);obj('bedHead',hp,WOOD,R,loc=(-L/2,0,.1),rot=(0,0,PI/2),bevel=.015)
    obj('bedHeadPanel',prism(arch_pts(Wd/2*.7,.32,24,Wd/2*.72),.02),WOODL,R,loc=(-L/2+.04,0,.2),rot=(0,0,PI/2),bevel=.006)
    fp=prism(arch_pts(Wd/2*.5,.2,20,Wd/2),.06);obj('bedFoot',fp,WOOD,R,loc=(L/2,0,.1),rot=(0,0,PI/2),bevel=.015)
    for x,h in ((-L/2,.92),(L/2,.62)):
        for y in (-Wd/2,Wd/2):
            obj('bedPost',lathe([(.035,0),(.035,h-.05),(.045,h-.04),(.03,h-.02)],16,loc=(x,y,0)),WOODD,R)
            obj('bedKnob',sphere(.04),GOLD,R,loc=(x,y,h+.01))
    # materasso, lenzuolo e cuscino
    obj('bedMattress',box(L-.1,Wd-.06,.14,loc=(0,0,.36)),SHEET,R,bevel=.04,bseg=4)
    obj('bedPillow',box(.3,.5,.12,loc=(-L/2+.24,0,.47)),SHEET,R,bevel=.05,bseg=3,sub=2)
    # il pinguino è un corpo unico sdraiato sotto la coperta: testa sul cuscino, pancia in su
    HC=Vector((-.4,-.02,.66))
    def top(x,y):  # altezza del corpo sotto la coperta
        q=1-((x+.02)/.36)**2-(y/.22)**2
        return .53+.15*math.sqrt(q) if q>0 else 0
    def smax(a,b,k=35):return math.log(math.exp(k*a)+math.exp(k*b))/k
    pb=blobby('pBody',[('ELLIPSOID',(-.02,0,.53),.3,(1.15,.72,.5)),('BALL',(-.27,0,.6),.17),('BALL',(-.33,0,.63),.13)],BLACK,R)
    pc=blobby('pChest',[('ELLIPSOID',(-.25,0,.665),.13,(1,.95,.5))],WHITE,R)
    # coperta: telo morbido che segue la forma del pinguino (e dei piedi)
    bm=B();nx,ny=40,26;x0,x1=-L/2+.4,L/2-.02;W2=Wd/2+.06;V=[]
    for i in range(nx+1):
        row=[]
        for j in range(ny+1):
            x=x0+(x1-x0)*i/nx;y=-W2+2*W2*j/ny;base=.455
            ay=abs(y)
            if ay>Wd/2-.04:base=.455-(ay-(Wd/2-.04))*2.6
            feet=sum(.07*math.exp(-((x-.36)/.05)**2-((y-s_*.07)/.045)**2) for s_ in (-1,1))
            z=smax(base,top(x,y)+.03)+feet+.006*math.sin(x*30+y*9)
            row.append(bm.verts.new((x,y,max(.2,z))))
        V.append(row)
    for i in range(nx):
        for j in range(ny):bm.faces.new((V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]))
    uv=bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops:l[uv].uv=((l.vert.co.x-x0)/(x1-x0)*1.5,(l.vert.co.y+W2)/(2*W2))
    o=obj('blanket',bm,BLANKET,R,solid=.025,sub=1)
    # risvolto della coperta (bordo bianco rimboccato)
    fz=top(x0,0)+.05
    obj('bedFold',cyl(.035,.035,Wd+.08,24,loc=(x0,0,0),rot=(PI/2,0,0)),SHEET,R,sub=1,mods=None) if False else None
    bf=B();pts=[]
    for j in range(31):
        y=-(Wd/2-.03)+2*(Wd/2-.03)*j/30;base=.47
        pts.append((x0+.01,y,max(.25,smax(base,top(x0,y)+.04))))
    obj('bedFold',cyl(.032,.032,Wd-.02,24,loc=(x0+.01,0,.49),rot=(PI/2,0,0)),SHEET,R,bevel=.025,bseg=4)
    # testa (stessa testa di prima, girata con la faccia in su e verso chi guarda)
    f=Vector((.1,-.94,.34)).normalized();up=Vector((-.4,.25,1));up=(up-f*up.dot(f)).normalized()
    Y=-f;Z=up;X=Y.cross(Z)
    M=Matrix((X,Y,Z)).transposed()
    P=empty('penguin',R,tuple(HC),tuple(M.to_euler()))
    F=[];penguin_head(P,F)
    # alette appoggiate sopra la coperta
    for s_ in (-1,1):
        x,y=x0+.06,s_*.15;z=smax(.455,top(x,y)+.03)+.03
        F.append(obj('pWing%d'%s_,sphere(.07,scale=(1.3,.55,.3),u=24,v=14),BLACK,R,loc=(x,y,z),rot=(0,-.3,-s_*.25),sub=1))
    fuse('penguinF',F+[pb,pc],R,base='pengBlack',voxel=.004,smooth=3,target=12000)
    # comodino con lampada
    N=empty('nightstand',R,(-L/2-.3,0,0))
    obj('nsBody',box(.32,.32,.42,loc=(0,0,.21)),WOOD,N,bevel=.02)
    obj('nsDrawer',box(.26,.02,.12,loc=(0,-.165,.28)),WOODL,N,bevel=.006)
    obj('nsKnob',sphere(.018),GOLD,N,loc=(0,-.18,.28))
    obj('lampBase',lathe([(.06,0),(.06,.01),(.02,.03),(.015,.14),(.02,.15)],24,loc=(0,0,.42)),BRASS,N)
    obj('lampShade',lathe([(.1,0),(.06,.1)],32,loc=(0,0,.54)),mat('shade','#ffe2a8',.7,0,'#ffcf7a',1.5),N,solid=.004)
    # tappetino
    obj('bedRug',box(.95,.45,.012,loc=(.05,-.6,.006)),PURPLE,R,bevel=.005)
    # zeta: punto da cui partono
    empty('zz',R,(-L/2+.3,-.1,.85))
build_bed()

# ================== CAMINO ==================
def build_fire():
    R=root('fireplace');W,H,D=1.0,1.05,.38;ow,oh=.56,.5
    obj('fpBody',box(W-.04,D-.04,H,loc=(0,.02,H/2)),MORTAR,R)
    obj('fpInner',box(ow+.02,.3,oh+.02,loc=(0,-.05,.06+oh/2)),SOOT,R)
    # pietre
    rows=7;y=-D/2
    for r in range(rows):
        z0=.02+r*H/rows;h=H/rows-.012;x=-W/2+(.0 if r%2 else .08)
        while x<W/2-.02:
            w=min(.12+random.random()*.12,W/2-x)
            cx=x+w/2;zc=z0+h/2
            if not(abs(cx)<ow/2+.03 and zc<.06+oh+.02 and zc>.0):
                obj('stone',box(w-.012,.08,h,loc=(cx,y+.02+random.random()*.01,zc)),random.choice(STONE),R,bevel=.018,bseg=2)
            x+=w
    # architrave dell'apertura
    obj('fpArch',prism(arch_pts(ow/2+.06,.0,16,ow/2+.06)[1:-1][::-1]+[(-ow/2,.0)]+arch_pts(ow/2,0,16)[1:-1]+[(ow/2+.06,0)],.1),STONE[1],R,loc=(0,y,.06+oh-.02),bevel=.01) if False else None
    obj('fpLintel',box(ow+.16,.1,.09,loc=(0,y,.06+oh+.045)),STONE[2],R,bevel=.02)
    obj('fpHearth',box(W+.12,.3,.06,loc=(0,y-.08,.03)),STONE[1],R,bevel=.015)
    # mensola
    obj('fpMantel',box(W+.16,.24,.06,loc=(0,y-.02,H+.03)),WOODD,R,bevel=.015)
    obj('fpMantel2',box(W+.06,.18,.05,loc=(0,y,H-.02)),WOOD,R,bevel=.01)
    # canna fumaria (esce dalla cupola)
    for k in range(6):
        z=H+.08+k*.24;w=.56-k*.02
        obj('chim',box(w,.32,.23,loc=(0,.05,z+.115)),STONE[k%4],R,bevel=.02,bseg=2)
    obj('chimTop',box(.62,.38,.06,loc=(0,.05,H+.08+6*.24+.03)),STONE[2],R,bevel=.015)
    # legna e brace
    for a,yy in ((.35,-.02),(-.35,0),(0,.04)):
        obj('fLog',cyl(.045,.045,.4,14,loc=(0,yy-.02,.1+(.05 if a==0 else 0)),rot=(0,PI/2,a)),BARK,R,bevel=.01,bseg=2)
    obj('embers',sphere(.14,loc=(0,-.02,.07),scale=(1.4,.8,.25)),mat('ember','#ff6a1a',.6,0,'#ff5a10',3.),R)
    # alare
    for x in (-.18,.18):tube('grate',[(x,-.12,.06),(x,-.12,.14),(x,-.08,.16)],.008,IRON,R,res=4)
    # calze appese
    for i,(x,c) in enumerate([(-.32,RED),(0,GREEN),(.32,RED)]):
        sock=[(-.05,.0),(.05,.0),(.05,-.2),(.11,-.24),(.11,-.3),(-.02,-.3),(-.05,-.26)]
        obj('sock%d'%i,prism(sock,.045),c,R,loc=(x,y-.1,H-.04),bevel=.015,bseg=2,sub=1)
        obj('cuff%d'%i,box(.13,.06,.06,loc=(x,y-.1,H-.03)),WHITE,R,bevel=.02,sub=1)
        tube('hook',[(x,y-.08,H+.01),(x,y-.12,H+.0),(x,y-.12,H-.03)],.005,GOLD,R,res=4)
    # fiamme (animate dal sito)
    for i,(x,h) in enumerate([(-.09,.26),(.08,.22),(0,.34),(.0,.17)]):
        f=lathe([(0,0),(.06,.04),(.055,.1),(.035,.18),(.012,.26),(0,.3)],20,scale=(1,1,h/.3))
        cl=['#ff7a1f','#ff9a2f','#ffc23a','#fff0a0'][i]
        obj('flame%d'%i,f,mat('flame%d'%i,cl,1,0,cl,4.),R,loc=(x,-.06,.1))
build_fire()

# ================== RENNE ==================
def chain(a,b,r0,r1,n=7):
    a=Vector(a);b=Vector(b);return [('BALL',tuple(a+(b-a)*k/(n-1)),r0+(r1-r0)*k/(n-1)) for k in range(n)]
def deer(name,lying):
    R=root(name);by=.27 if lying else .5
    FURT=mat('antler','#c9a06a',.7);INEAR=mat('earPink','#e8a89a',.8)
    body=[('ELLIPSOID',(0,0,by),.26,(.85,1.3,.85)),('BALL',(0,-.2,by+.03),.2),('BALL',(0,.22,by+.02),.19)]
    body+=chain((0,-.24,by+.12),(0,-.31,by+.3),.14,.12,6)
    body+=[('BALL',(0,-.35,by+.42),.18)]
    legs=[]
    if lying:
        for s_ in (-1,1):
            legs+=chain((s_*.12,-.17,by-.08),(s_*.11,-.36,.06),.09,.06,8)
            legs+=[('BALL',(s_*.15,.16,by-.08),.17)]+chain((s_*.16,.12,.07),(s_*.14,-.06,.06),.07,.055,7)
    else:
        for s_ in (-1,1):
            legs+=chain((s_*.12,-.2,by-.12),(s_*.115,-.2,.07),.085,.056,10)
            legs+=[('BALL',(s_*.12,.22,by-.06),.15)]+chain((s_*.12,.23,by-.14),(s_*.115,.23,.07),.085,.056,10)
    FF=[blobby(name+'Body',body+legs,FUR,R)]
    FF.append(blobby(name+'Belly',[('ELLIPSOID',(0,-.05,by-.11),.2,(.7,1.2,.55)),('ELLIPSOID',(0,-.27,by+.12),.12,(.8,.6,1.2))],FURL,R))
    FF.append(blobby(name+'Muzzle',[('ELLIPSOID',(0,-.49,by+.37),.12,(.9,1.1,.75))],FURL,R))
    obj(name+'Nose',sphere(.048),NOSE,R,loc=(0,-.585,by+.4))
    obj(name+'NoseHi',sphere(.012),WHITE,R,loc=(-.015,-.62,by+.42))
    for s in (-1,1):
        FF.append(obj(name+'EyeW',sphere(.045,scale=(1,.7,1.15)),WHITE,R,loc=(s*.07,-.455,by+.475)))
        obj(name+'Eye',sphere(.028),EYE,R,loc=(s*.068,-.485,by+.475))
        obj(name+'EyeHi',sphere(.009),WHITE,R,loc=(s*.06,-.508,by+.49))
        FF.append(obj(name+'Brow',sphere(.03,scale=(1.2,.3,.25)),FURD,R,loc=(s*.07,-.46,by+.535),rot=(0,s*.2,0)))
        E=empty('ear',R,(s*.14,-.32,by+.52),(0,s*1.0,s*-.2))
        FF.append(obj(name+'Ear',sphere(.07,scale=(.5,.3,1),u=20,v=12),FUR,E,sub=1))
        FF.append(obj(name+'EarIn',sphere(.05,scale=(.35,.12,.75),u=16,v=10),INEAR,E,loc=(0,-.016,0)))
        # corna morbide e curve, color nocciola
        b0=Vector((s*.06,-.3,by+.56))
        main=[b0,b0+Vector((s*.05,.0,.1)),b0+Vector((s*.11,.04,.18)),b0+Vector((s*.13,.1,.24))]
        FF.append(tube(name+'Ant',[tuple(p) for p in main],.02,FURT,R,res=8,taper=[1,.9,.75,.5]))
        p1=main[1];FF.append(tube(name+'AntB',[tuple(p1),tuple(p1+Vector((s*-.01,-.04,.06))),tuple(p1+Vector((s*-.0,-.06,.11)))],.015,FURT,R,res=6,taper=[1,.8,.5]))
        p2=main[2];FF.append(tube(name+'AntC',[tuple(p2),tuple(p2+Vector((s*.05,-.02,.04))),tuple(p2+Vector((s*.08,-.02,.08)))],.013,FURT,R,res=6,taper=[1,.8,.5]))
    FF.append(obj(name+'Tail',sphere(.055,scale=(.9,.7,1)),FURL,R,loc=(0,.39,by+.12),sub=1))
    obj(name+'Collar',torus(.118,.024,36,10,loc=(0,-.275,by+.2),rot=(.33,0,0)),RED,R,sub=1)
    obj(name+'Bell',lathe([(0,0),(.035,.005),(.03,.03),(.015,.05),(0,.055)],16),BELL,R,loc=(0,-.39,by+.1),sub=1)
    if not lying:
        for s_ in (-1,1):
            for y0 in (-.2,.23):FF.append(obj(name+'Hoof',cyl(.062,.056,.07,20,loc=(s_*.115,y0,.035)),HOOF,R,bevel=.015))
    else:
        for s_ in (-1,1):
            FF.append(obj(name+'HoofF',cyl(.06,.055,.07,20,loc=(s_*.11,-.42,.055),rot=(PI/2,0,0)),HOOF,R,bevel=.015))
            FF.append(obj(name+'HoofH',cyl(.055,.05,.06,20,loc=(s_*.14,-.1,.055),rot=(PI/2,0,0)),HOOF,R,bevel=.015))
    fuse(name+'F',FF,R,base=FUR.name,voxel=.006,smooth=6,target=14000)
deer('deerStand',False);deer('deerLie',True)

# ================== ALBERI ==================
def tree(name,deco):
    R=root(name)
    obj(name+'Trunk',cyl(.08,.1,.4,16,loc=(0,0,.2)),BARK,R,bevel=.01)
    tiers=[(.0+.25,.95,.7),(.62,.78,.62),(.98,.6,.55),(1.32,.42,.48),(1.62,.26,.42)]
    for i,(z,r,h) in enumerate(tiers):
        seg=40;bm=B();top=bm.verts.new((0,0,z+h));ring=[]
        for k in range(seg):
            a=2*PI*k/seg;rr=r*(1+.1*math.cos(a*9+i));dz=-.05*abs(math.sin(a*9/2+i))
            ring.append(bm.verts.new((rr*math.cos(a),rr*math.sin(a),z+dz)))
        mid=[bm.verts.new((r*.55*math.cos(2*PI*k/seg),r*.55*math.sin(2*PI*k/seg),z+h*.45)) for k in range(seg)]
        for k in range(seg):
            bm.faces.new((ring[k],ring[(k+1)%seg],mid[(k+1)%seg],mid[k]));bm.faces.new((mid[k],mid[(k+1)%seg],top))
        inner=[bm.verts.new((r*.3*math.cos(2*PI*k/seg),r*.3*math.sin(2*PI*k/seg),z+.05)) for k in range(seg)]
        for k in range(seg):bm.faces.new((ring[(k+1)%seg],ring[k],inner[k],inner[(k+1)%seg]))
        obj(name+'Tier%d'%i,bm,TREEG if i%2==0 else TREEG2,R,sub=1)
        if not deco:
            sb=B();top2=sb.verts.new((0,0,z+h+.02));r2=[]
            for k in range(seg):
                a=2*PI*k/seg;rr=r*.62*(1+.08*math.cos(a*7+i));r2.append(sb.verts.new((rr*math.cos(a),rr*math.sin(a),z+h*.42-.04*abs(math.sin(a*5)))))
            for k in range(seg):sb.faces.new((r2[k],r2[(k+1)%seg],top2))
            obj(name+'Snow%d'%i,sb,SNOW,R,solid=.03,sub=1)
    if deco:
        st=prism(star_pts(.14,.06),.05);obj(name+'Star',st,mat('starGold','#ffd84a',.3,.6,'#ffcc33',2.5),R,loc=(0,0,2.12),bevel=.012,bseg=2)
        C=['#e8434f','#3fa9f5','#ffd84a','#9b5de5','#f4f4f4']
        for i in range(30):
            t=random.random();z=.32+t*1.45;rr=(.95-(z-.25)*.48)*.92;a=i*2.39996
            for (zz,r0,hh) in tiers:pass
            m=mat('orn%d'%(i%5),C[i%5],.15,.6)
            obj(name+'Orn',sphere(.05,u=12,v=8),m,R,loc=(rr*math.cos(a),rr*math.sin(a),z))
            obj(name+'OrnCap',cyl(.015,.015,.02,8),GOLD,R,loc=(rr*math.cos(a),rr*math.sin(a),z+.055))
        env=lambda z:.95-(z-.25)*.5
        pts=[(math.cos(t*PI*7)*(env(.35+t*1.5)*.88+.04),math.sin(t*PI*7)*(env(.35+t*1.5)*.88+.04),.35+t*1.5) for t in [k/60 for k in range(61)]]
        tube(name+'Garland',pts,.014,GOLD,R,res=4)
        for i in range(40):
            t=i/40;z=.35+t*1.5;rr=env(z)*.9+.03;a=t*PI*5+1
            empty('glowpt',R,(rr*1.02*math.cos(a),rr*1.02*math.sin(a),z))
            obj('light%d'%i,sphere(.026,u=8,v=6,scale=(1,1,1.3)),mat('bulb%d'%(i%4),['#ff4d5e','#4ac8ff','#ffd84a','#5fe08a'][i%4],.2,0,['#ff4d5e','#4ac8ff','#ffd84a','#5fe08a'][i%4],3.),R,loc=(rr*math.cos(a),rr*math.sin(a),z))
tree('xtree',True);tree('pine',False)

# ================== DIVANO ==================
def build_sofa():
    R=root('sofa');W,D=1.15,.6
    obj('sfBase',box(W,D,.22,loc=(0,0,.2)),SOFAD,R,bevel=.04,bseg=4)
    for s in (-1,1):
        obj('sfSeat',box(W/2-.1,D-.16,.13,loc=(s*(W/4-.04),-.06,.37)),SOFA,R,bevel=.05,bseg=4,sub=1)
        obj('sfBack',box(W/2-.1,.16,.36,loc=(s*(W/4-.04),D/2-.12,.55)),SOFA,R,bevel=.06,bseg=4,sub=1)
        obj('sfArm',box(.16,D,.3,loc=(s*(W/2-.04),0,.36)),SOFAD,R,bevel=.06,bseg=4,sub=1)
        obj('sfArmRoll',cyl(.1,.1,D,24,loc=(s*(W/2-.04),0,.5),rot=(PI/2,0,0)),SOFAD,R,bevel=.03)
        for y in (-D/2+.06,D/2-.06):obj('sfLeg',lathe([(.03,0),(.022,.05),(.035,.09)],14,loc=(s*(W/2-.08),y,0)),WOODD,R)
    obj('sfBackBase',box(W-.1,.12,.42,loc=(0,D/2-.05,.48)),SOFAD,R,bevel=.04,bseg=3)
    obj('sfPillow1',box(.26,.1,.24,loc=(-.3,.1,.56),rot=(-.25,0,.2)),GREEN,R,bevel=.06,sub=2)
    obj('sfPillow2',box(.24,.1,.22,loc=(.32,.1,.55),rot=(-.25,0,-.15)),CREAM,R,bevel=.06,sub=2)
build_sofa()

# ================== TAVOLO, SFERA, TAZZE, PACCHI ==================
def build_table():
    R=root('table');TY=.45
    obj('tbTop',cyl(.45,.45,.05,64,loc=(0,0,TY-.025)),WOOD,R,bevel=.015)
    obj('tbPed',lathe([(.09,.03),(.06,.08),(.045,.15),(.06,.24),(.045,.33),(.07,TY-.06),(.1,TY-.05)],32),WOOD,R)
    for k in range(3):
        a=2*PI*k/3;obj('tbFoot',box(.32,.07,.06,loc=(math.cos(a)*.15,math.sin(a)*.15,.04),rot=(0,0,a)),WOOD,R,bevel=.025,bseg=3,sub=1)
    # tovaglia che scende morbida
    bm=B();rings=[];N=72
    for j,(rr,z) in enumerate([(0,TY+.003),(.25,TY+.003),(.44,TY+.003),(.47,TY-.02),(.48,TY-.1)]):
        ring=[]
        for k in range(N):
            a=2*PI*k/N;w=(.02*math.sin(a*12) if j==4 else 0)
            ring.append(bm.verts.new(((rr+w)*math.cos(a),(rr+w)*math.sin(a),z+(.02*math.cos(a*12) if j==4 else 0))))
        rings.append(ring)
    for A,Bb in zip(rings,rings[1:]):
        for k in range(N):bm.faces.new((A[k],A[(k+1)%N],Bb[(k+1)%N],Bb[k]))
    obj('tbCloth',bm,CLOTH,R,solid=.006,sub=1)
    obj('tbLace',torus(.48,.008,72,6,loc=(0,0,TY-.1)),LACE,R)
    root('ballset')
    BS=bpy.data.objects['ballset']
    obj('ballBase',lathe([(.09,0),(.095,.012),(.07,.03),(.05,.05),(.065,.07),(.06,.08)],32),GOLD,BS,sub=1)
    for k in range(4):
        a=2*PI*k/4;tube('claw',[(math.cos(a)*.08,math.sin(a)*.08,.03),(math.cos(a)*.1,math.sin(a)*.1,.08),(math.cos(a)*.07,math.sin(a)*.07,.13)],.009,GOLD,BS,res=6)
    obj('ball',sphere(.11,u=40,v=28),mat('crystal','#9b74ff',.05,0,'#5a2fe0',1.),BS,loc=(0,0,.19))
    M=root('mug')
    obj('mugBody',lathe([(0,0),(.04,0),(.045,.01),(.048,.1),(.044,.1),(.041,.012),(0,.012)],32),MUG,M,sub=1)
    obj('mugHandle',torus(.03,.009,20,8,loc=(.05,0,.055),rot=(PI/2,0,0),arc=PI*1.1),MUG,M,sub=1)
    obj('mugCocoa',cyl(.042,.042,.005,32,loc=(0,0,.09)),COCOA,M)
    for i in range(3):obj('marsh',box(.018,.018,.018,loc=(random.uniform(-.02,.02),random.uniform(-.02,.02),.095),rot=(0,0,i)),WHITE,M,bevel=.004)
    G=root('gift')
    obj('giftBox',box(1,1,.82,loc=(0,0,.41)),PAPER,G,bevel=.03,bseg=3)
    obj('giftLid',box(1.06,1.06,.16,loc=(0,0,.82)),PAPER,G,bevel=.03,bseg=3)
    obj('giftRib1',box(1.08,.16,.92,loc=(0,0,.46)),RIBBON,G,bevel=.01)
    obj('giftRib2',box(.16,1.08,.92,loc=(0,0,.46)),RIBBON,G,bevel=.01)
    for s in (-1,1):obj('giftBow',torus(.2,.06,24,10,loc=(s*.2,0,1.0),rot=(PI/2,s*.5,0),scale=(1,.7,1)),RIBBON,G,sub=1)
    obj('giftKnot',sphere(.09),RIBBON,G,loc=(0,0,.98))
build_table()

# ================== SCHIACCIANOCI ==================
def build_nut():
    R=root('nutcracker');N=[]
    for s in (-1,1):
        N.append(obj('nLeg',lathe([(0,0),(.04,0),(.04,.18),(0,.18)],16,loc=(s*.05,0,.04)),BLUE,R))
        N.append(obj('nBoot',box(.08,.12,.06,loc=(s*.05,-.015,.03)),NUTBLK,R,bevel=.02,bseg=3))
    N.append(obj('nBody',lathe([(0,.2),(.08,.2),(.1,.24),(.1,.38),(.085,.42),(0,.42)],24),RED,R,sub=1))
    obj('nBelt',cyl(.103,.103,.035,24,loc=(0,0,.235)),NUTBLK,R,bevel=.005)
    obj('nBuckle',box(.04,.01,.03,loc=(0,-.104,.235)),GOLD,R,bevel=.004)
    for z in (.29,.33,.37):obj('nBtn',sphere(.012),GOLD,R,loc=(0,-.1,z))
    for s in (-1,1):
        N.append(obj('nArm',lathe([(0,0),(.032,0),(.03,.16),(0,.16)],14,loc=(s*.12,0,.24),rot=(0,s*.12,0)),RED,R,sub=1))
        obj('nCuff',torus(.03,.01,16,8,loc=(s*.13,0,.25)),GOLD,R)
        N.append(obj('nHand',sphere(.03),WHITE,R,loc=(s*.135,0,.22)))
        N.append(obj('nEpau',sphere(.04,scale=(1,1,.5)),GOLD,R,loc=(s*.1,0,.41)))
    N.append(obj('nHead',sphere(.075,u=28,v=18),SKIN,R,loc=(0,0,.49)))
    N.append(obj('nMoust',sphere(.04,scale=(1.6,.6,.5)),WHITE,R,loc=(0,-.065,.47),sub=1))
    N.append(obj('nBeard',sphere(.05,scale=(1.2,.6,1)),WHITE,R,loc=(0,-.04,.43),sub=1))
    for s in (-1,1):obj('nEye',sphere(.01),NUTBLK,R,loc=(s*.027,-.07,.505))
    N.append(obj('nNose',sphere(.016),mat('nNose','#e89a8a',.5),R,loc=(0,-.077,.49)))
    N.append(obj('nHat',lathe([(0,0),(.08,0),(.085,.16),(.0,.17)],28,loc=(0,0,.53)),NUTBLK,R,bevel=.006))
    obj('nHatBand',torus(.081,.01,28,8,loc=(0,0,.545)),GOLD,R)
    N.append(obj('nPlume',sphere(.03,scale=(.7,.7,1.4)),RED,R,loc=(0,0,.72),sub=1))
    obj('nBadge',sphere(.022,scale=(1,.5,1)),GOLD,R,loc=(0,-.08,.6))
    fuse('nutF',N,R,base='red',voxel=.004,smooth=4,target=12000)
build_nut()

# ================== LAMPIONE E LANTERNA ==================
def lantern_head(R,z,sc=1.):
    H=empty('lh',R,(0,0,z));H.scale=(sc,sc,sc)
    obj('lhBase',box(.2,.2,.03,loc=(0,0,0)),IRON,H,bevel=.008)
    obj('lhGlass',box(.15,.15,.22,loc=(0,0,.125)),GLASSW,H)
    for x in (-.085,.085):
        for y in (-.085,.085):obj('lhPost',box(.02,.02,.24,loc=(x,y,.125)),IRON,H,bevel=.004)
    obj('lhRoof',cyl(.17,.03,.09,4,loc=(0,0,.28),rot=(0,0,PI/4)),IRON,H,bevel=.006)
    obj('lhTop',sphere(.025),IRON,H,loc=(0,0,.34))
    obj('lhSnow',cyl(.15,.04,.05,4,loc=(0,0,.3),rot=(0,0,PI/4)),SNOW,H,sub=1)
    empty('glow',H,(0,0,.12))
def build_lamp():
    R=root('lamppost')
    obj('lpPost',lathe([(.09,0),(.08,.06),(.05,.1),(.04,.2),(.032,1.3),(.045,1.35),(.06,1.4)],20),IRON,R,sub=1)
    tube('lpScroll',[(0,0,1.1),(.06,0,1.15),(.08,0,1.25),(.05,0,1.3)],.01,IRON,R,res=6)
    lantern_head(R,1.4)
    obj('lpSnowBase',sphere(.16,scale=(1,1,.25)),SNOW,R,sub=1)
    L=root('lantern');lantern_head(L,0,.75);tube('lnRing',[(0,-.02,.27),(0,0,.31),(0,.02,.27)],.008,IRON,L,res=6)
build_lamp()

# ================== CESTO ==================
def build_basket():
    R=root('basket')
    obj('bkBody',lathe([(.15,0),(.2,.05),(.21,.2),(.19,.21),(.14,.012)],32),BASKET,R,solid=.01,sub=1)
    for z in (.06,.12,.18):obj('bkWeave',torus(.205,.01,32,6,loc=(0,0,z)),mat('basketD','#8a5d33',.9),R)
    for i in range(6):
        a=i*1.1;obj('bkLog',cyl(.04,.04,.36,12,loc=(math.cos(a)*.07,math.sin(a)*.05,.2+(i%2)*.06),rot=(PI/2-.15,0,a)),BARK,R,bevel=.008)
build_basket()

# ================== PORTA E TUNNEL ==================
TI,TH,TO,TL=.5,.8,.72,1.0
def build_door():
    R=root('door')   # cardine nell'origine, la porta si estende lungo +x, faccia esterna verso -Y
    W=2*TI-.04;shape=[(x+W/2,z) for x,z in arch_pts(W/2,TH,28)]
    planks=B()
    for k in range(5):
        x0=k*W/5;box(W/5-.008,.06,TH+TI+.1,loc=(x0+W/10,0,(TH+TI)/2),bm=planks)
    po=obj('dPlanks',planks,DOORW,R,bevel=.01,bseg=2)
    cut=obj('dCut',prism(shape,.2),None,None)
    po.modifiers.new('i','BOOLEAN');m=po.modifiers['i'];m.object=cut;m.operation='INTERSECT';m.solver='EXACT';bake(po);finish(po,True,40)
    bpy.data.objects.remove(cut)
    # uv per le venature
    me=po.data;uv=me.uv_layers.new() if not me.uv_layers else me.uv_layers[0]
    for l in me.loops:
        v=me.vertices[l.vertex_index].co;uv.data[l.index].uv=(v.x/W,v.z/(TH+TI))
    for z in (.22,.88):
        for y in (-.035,.035):obj('dBand',box(W-.06,.012,.06,loc=(W/2,y,z)),IRON,R,bevel=.004)
        for x in (.08,.3,.5,.7,W-.08):
            for y in (-.043,.043):obj('dRivet',sphere(.012,scale=(1,.5,1)),IRON,R,loc=(x,y,z))
    # cardini
    for z in (.22,.88):obj('dHinge',cyl(.02,.02,.1,12,loc=(0,0,z)),IRON,R)
    # maniglia ad anello
    obj('dHandleBase',cyl(.035,.035,.01,20,loc=(W-.14,-.04,.58),rot=(PI/2,0,0)),BRASS,R,bevel=.003)
    obj('dHandle',torus(.04,.008,24,8,loc=(W-.14,-.05,.54),rot=(PI/2,0,0)),BRASS,R)
    obj('dHandleIn',torus(.04,.008,24,8,loc=(W-.14,.05,.54),rot=(PI/2,0,0)),BRASS,R)
    # ghirlanda con foglie, bacche e fiocco
    Wr=empty('wreath',R,(W/2,-.06,1.0),(PI/2,0,0))
    obj('wrBase',torus(.15,.045,40,12),LEAF,Wr,sub=1)
    for i in range(36):
        a=2*PI*i/36;r=.15+.03*math.sin(i*2.7)
        obj('wrLeaf',sphere(.045,scale=(1,.4,.18),u=10,v=6),mat('leaf2','#237a49',.6) if i%2 else LEAF,Wr,loc=(math.cos(a)*r,math.sin(a)*r,.03*math.cos(i*1.7)),rot=(0,.4,a+1.2))
    for i in range(9):
        a=2*PI*i/9+.3;obj('wrBerry',sphere(.018),BERRY,Wr,loc=(math.cos(a)*.16,math.sin(a)*.16,.05))
    for s in (-1,1):obj('wrBow',torus(.045,.016,20,8,loc=(s*.05,-.15,.05),rot=(0,0,s*.35),scale=(1,.6,.5)),RED,Wr,sub=1)
    obj('wrKnot',sphere(.022,u=12,v=8),RED,Wr,loc=(0,-.15,.055))
    for s in (-1,1):obj('wrTail',box(.03,.01,.12,loc=(s*.03,-.22,.05),rot=(0,0,s*.3)),RED,Wr,bevel=.004)
    # lato interno: traversa a Z
    obj('dBrace',box(.06,.02,.9,loc=(W/2,.04,.55),rot=(0,.75,0)),WOODD,R,bevel=.006)
build_door()

def build_tunnel():
    """arco di blocchi di ghiaccio lungo -Y (verso fuori), dall'interno (y=0) all'esterno (y=-TL-.15)"""
    R=root('tunnel');L=TL+.15;bm=B();rows=3;gap=.012
    def blk(a0,a1,y0,y1,straight=None):
        # blocco tra due angoli dell'arco (0=destra, PI=sinistra) o dritto (lato) tra z0 e z1
        def P(t,u,rr):
            if straight:
                s,z0,z1=straight;return Vector((s*rr,-(y0+(y1-y0)*u),z0+(z1-z0)*t))
            a=a0+(a1-a0)*t;return Vector((math.cos(a)*rr,-(y0+(y1-y0)*u),TH+math.sin(a)*rr))
        n=3;V={}
        for i in range(n+1):
            for j in range(2):
                for k,rr in enumerate((TI,TO)):V[i,j,k]=bm.verts.new(P(i/n,j,rr))
        F=lambda *q:bm.faces.new([V[x] for x in q])
        for i in range(n):
            F((i,0,0),(i+1,0,0),(i+1,1,0),(i,1,0));F((i,0,1),(i,1,1),(i+1,1,1),(i+1,0,1))
            F((i,0,0),(i,0,1),(i+1,0,1),(i+1,0,0));F((i,1,0),(i+1,1,0),(i+1,1,1),(i,1,1))
        F((0,0,0),(0,1,0),(0,1,1),(0,0,1));F((n,0,0),(n,0,1),(n,1,1),(n,1,0))
    for r in range(rows):
        y0=r*L/rows+gap;y1=(r+1)*L/rows-gap;k=6;off=(r%2)*.5
        for i in range(k):
            a0=PI*(i+off-.5 if r%2 else i)/k;a1=PI*(i+off+.5 if r%2 else i+1)/k
            a0=max(0,a0);a1=min(PI,a1)
            if a1-a0<.05:continue
            blk(a0+.006,a1-.006,y0,y1)
        for s in (-1,1):
            for (z0,z1) in ((0,.38),(.4,TH-.004)) if r%2==0 else ((0,.18),(.2,.58),(.6,TH-.004)):blk(0,0,y0,y1,(s,z0+.006,z1-.006))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    obj('tBlocks',bm,ICE,R,bevel=.018,bseg=2,angle=40)
    # fondo che chiude le fughe
    sh=arch_pts(TO-.04,TH,24,TO-.04);sh2=arch_pts(TI+.04,TH,24,TI+.04)
    obj('tJoint',prism([(x,z) for x,z in sh],L),ICEJ,R,loc=(0,-L/2,0)) if False else None
    jb=B();lathe_like=None
    # pavimento del tunnel
    obj('tFloor',box(2*TI,L,.02,loc=(0,-L/2,.005)),mat('tunnelFloor','#c9d6e8',.9),R,bevel=.005)
    # neve sopra e ghiaccioli
    sb=B();prof=[(math.cos(a)*(TO+.03),TH+math.sin(a)*(TO+.03)) for a in [PI*(.15+.7*i/16) for i in range(17)]]
    rows_=[[sb.verts.new((x,-y,z)) for x,z in prof] for y in (-.02,L+.03)]
    for i in range(len(prof)-1):sb.faces.new((rows_[0][i],rows_[1][i],rows_[1][i+1],rows_[0][i+1]))
    obj('tSnow',sb,SNOW,R,solid=.07,sub=2)
    for i in range(9):
        a=PI*(.08+i*.105);x=math.cos(a)*(TO+.0);z=TH+math.sin(a)*(TO+.0)
        obj('icicle',cyl(.022,.002,.12+.08*((i*5)%3)/2,10,loc=(x*.97,-L-.01,z-.08),rot=(PI,0,0)),ICICLE,R,sub=1)
    empty('hinge',R,(-TI+.02,-L-.02,0))
build_tunnel()

# fughe del tunnel: guscio scuro tra i blocchi
def tunnel_joint():
    R=bpy.data.objects['tunnel'];L=TL+.15;bm=B();seg=24;rm=(TI+TO)/2
    prof=[(rm,0)]+[(math.cos(PI*i/seg)*rm,TH+math.sin(PI*i/seg)*rm) for i in range(seg+1)]+[(-rm,0)]
    rows=[[bm.verts.new((x,-y,z)) for x,z in prof] for y in (0,L)]
    for i in range(len(prof)-1):bm.faces.new((rows[0][i],rows[0][i+1],rows[1][i+1],rows[1][i]))
    obj('tJoint',bm,ICEJ,R,solid=.02)
tunnel_joint()

# ================== IGLOO (cupola di blocchi) ==================
RD,DH,CZ=2.2,2.1,-1.45
def wallT(az,r):c=math.cos(az);return -CZ*c+math.sqrt(CZ*CZ*c*c-(CZ*CZ-r*r))
a=-29*PI/180;t=wallT(a,RD);DX,DZ=t*math.sin(a),CZ+t*math.cos(a)   # coordinate vecchie
# nel sito: mondo (x, y, -z_old); in Blender: (x, z_old... ) -> X=x, Y=z_old? (three z = -Blender y) => Blender y = -three z = z_old
AD=math.atan2(DX,-DZ)   # azimut della porta nel mondo three (da +z)
def build_igloo():
    R=root('igloo');TH2=.2;rowsN=10;bm=B();gap=.012
    def surf(az,ph,k):  # k=0 interno, 1 esterno; az misurato come in three (x=sin, z=cos) -> Blender y=-cos
        rx=RD+TH2*k;ry=DH+.2*k
        return Vector((rx*math.cos(ph)*math.sin(az),-rx*math.cos(ph)*math.cos(az),ry*math.sin(ph)))
    for r in range(rowsN):
        p0=PI/2*r/rowsN*0.93;p1=PI/2*(r+1)/rowsN*0.93
        circ=2*PI*RD*math.cos((p0+p1)/2);n=max(6,round(circ/.62));off=random.random()
        for i in range(n):
            a0=2*PI*(i+off)/n;a1=2*PI*(i+1+off)/n
            g=gap/(RD*math.cos((p0+p1)/2));gp=gap/DH
            A0,A1,P0,P1=a0+g,a1-g,p0+gp,p1-gp;NU,NV=4,3;V={}
            for iu in range(NU+1):
                for iv in range(NV+1):
                    for k in range(2):V[iu,iv,k]=bm.verts.new(surf(A0+(A1-A0)*iu/NU,P0+(P1-P0)*iv/NV,k))
            F=lambda *q:bm.faces.new([V[x] for x in q])
            for iu in range(NU):
                for iv in range(NV):
                    F((iu,iv,0),(iu,iv+1,0),(iu+1,iv+1,0),(iu+1,iv,0));F((iu,iv,1),(iu+1,iv,1),(iu+1,iv+1,1),(iu,iv+1,1))
            for iu in range(NU):
                F((iu,0,0),(iu+1,0,0),(iu+1,0,1),(iu,0,1));F((iu,NV,0),(iu,NV,1),(iu+1,NV,1),(iu+1,NV,0))
            for iv in range(NV):
                F((0,iv,0),(0,iv,1),(0,iv+1,1),(0,iv+1,0));F((NU,iv,0),(NU,iv+1,0),(NU,iv+1,1),(NU,iv,1))
    # calotta in cima
    pc=PI/2*.93+gap/DH;cap=B()
    lathe([(0,DH+.2),*[((RD+.2)*math.cos(pc+(PI/2-pc)*0),DH*0+(DH+.2)*math.sin(pc))],],8) if False else None
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=obj('iglooBlocks',bm,ICE,R,bevel=.022,bseg=2,angle=40)
    top=lathe([(0,DH+.2-.01),(math.cos(pc)*(RD+.2),math.sin(pc)*(DH+.2)),(math.cos(pc)*RD,math.sin(pc)*DH),(0,DH-.0)],40)
    obj('iglooCap',top,ICE,R,sub=1)
    # guscio delle fughe a metà spessore
    sh=B();NU,NV=96,24;V={}
    for iu in range(NU):
        for iv in range(NV+1):
            ph=PI/2*.95*iv/NV;az=2*PI*iu/NU;rx=RD+.1;ry=DH+.1
            V[iu,iv]=sh.verts.new((rx*math.cos(ph)*math.sin(az),-rx*math.cos(ph)*math.cos(az),ry*math.sin(ph)))
    for iu in range(NU):
        for iv in range(NV):sh.faces.new((V[iu,iv],V[(iu+1)%NU,iv],V[(iu+1)%NU,iv+1],V[iu,iv+1]))
    j=obj('iglooJoint',sh,ICEJ,R,solid=.03)
    # buco della porta: prisma ad arco lungo la direzione della porta
    cut=obj('cutter',prism(arch_pts(TI+.03,TH,24,TI+.03),4.0),None,None,loc=(math.sin(AD)*RD,-math.cos(AD)*RD,0),rot=(0,0,AD))
    for t_ in (o,j):boolean(t_,cut)
    bpy.data.objects.remove(cut)
    # cumuli di neve alla base
    obj('iglooDrift',torus(RD+.3,.22,64,10,scale=(1,1,.45)),SNOW,R,sub=1)
build_igloo()

# ================== CORNICE, FINESTRA, VISCHIO, LUCINA ==================
def build_misc():
    F=root('frame');fw,fh=.42,.56
    for (w,h,x,z) in [(fw+.1,.06,0,fh/2+.02),(fw+.1,.06,0,-fh/2-.02),(.06,fh+.1,fw/2+.02,0),(.06,fh+.1,-fw/2-.02,0)]:
        obj('frBar',box(w,.05,h,loc=(x,0,z)),GOLD,F,bevel=.015,bseg=3)
    obj('frBack',box(fw+.02,.01,fh+.02,loc=(0,.02,0)),WOODD,F)
    tube('frWire',[(-.12,.01,fh/2+.05),(0,.01,fh/2+.16),(.12,.01,fh/2+.05)],.004,IRON,F,res=0)
    obj('frNail',sphere(.012),BRASS,F,loc=(0,.01,fh/2+.16))
    empty('picture',F,(0,-.026,0))
    Wn=root('window')
    obj('wnRing',torus(.22,.04,40,12,rot=(PI/2,0,0)),mat('winFrame','#eef6ff',.4),Wn,sub=1)
    for r in (0,PI/2):obj('wnBar',box(.42,.025,.025,rot=(0,r,0)),mat('winFrame','#eef6ff',.4),Wn,bevel=.008)
    obj('wnSill',box(.34,.1,.04,loc=(0,-.04,-.24)),SNOW,Wn,bevel=.015,sub=1)
    Mi=root('mistletoe')
    tube('miString',[(0,0,0),(0,0,.4)],.002,mat('string','#5a4636',.9),Mi,res=0)
    for i in range(8):
        a=i*PI/4;obj('miLeaf',sphere(.05,scale=(1,.35,.15),u=10,v=6),LEAF,Mi,loc=(math.cos(a)*.05,math.sin(a)*.05,-.03-.02*(i%2)),rot=(.3*(i%2),-.5,a),sub=1)
    for i in range(5):obj('miBerry',sphere(.016),WHITE,Mi,loc=((i-2)*.02,.01*(i%2),-.06))
    for s in (-1,1):obj('miBow',torus(.025,.009,16,8,loc=(s*.025,0,.0),rot=(PI/2,0,s*.3),scale=(1,1,.6)),RED,Mi)
    Bu=root('bulb')
    obj('buGlass',sphere(.028,scale=(1,1,1.5),u=16,v=12),mat('bulbW','#ffffff',.2,0,'#ffffff',2.),Bu,loc=(0,0,-.04))
    obj('buCap',cyl(.014,.012,.02,12,loc=(0,0,-.003)),mat('bulbCap','#2f8f4e',.5),Bu)
    Mo=root('mountain')
    bm=B();o=bmesh.ops.create_cone(bm,cap_ends=False,segments=48,radius1=1,radius2=0,depth=1);xf(bm,(0,0,.5))
    bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=3,use_grid_fill=True)
    for v in bm.verts:
        if v.co.z<.98:
            n=.06*math.sin(v.co.x*5+v.co.y*3)+.03*math.sin(v.co.y*9-v.co.x*2)
            d=Vector((v.co.x,v.co.y,0));v.co+=d.normalized()*n*(1-v.co.z) if d.length>0 else Vector()
    obj('mtRock',bm,ROCK,Mo,angle=50)
    sb=B();top=sb.verts.new((0,0,1.01));rg=[]
    for k in range(48):
        a=2*PI*k/48;z=.6+.07*math.sin(a*5)+.04*math.sin(a*11);rr=(1-z)*1.12+.02
        rg.append(sb.verts.new((rr*math.cos(a),rr*math.sin(a),z)))
    for k in range(48):sb.faces.new((rg[k],rg[(k+1)%48],top))
    obj('mtSnow',sb,SNOW,Mo,solid=.02,sub=1)
build_misc()

# ---------- unisce gli oggetti di ogni modello per materiale (meno disegni = più fluido) ----------
KEEP=('blanket','flame','ball','dPlanks')
bpy.context.view_layer.update()
roots=[o for o in bpy.data.objects if o.parent is None and o.type=='EMPTY']
for R in roots:
    inv=R.matrix_world.inverted();groups={}
    def walk(o):
        for c in o.children:
            walk(c)
            if c.type=='MESH' and not c.name.startswith(KEEP):
                m=c.data.materials[0].name if c.data.materials else 'none';groups.setdefault(m,[]).append(c)
    walk(R)
    for m,objs in groups.items():
        bm=B()
        for o in objs:
            me=o.data.copy();me.transform(inv@o.matrix_world)
            if (inv@o.matrix_world).determinant()<0:me.flip_normals()
            bm.from_mesh(me);bpy.data.meshes.remove(me)
        me=bpy.data.meshes.new(R.name+'_'+m);bm.to_mesh(me);bm.free();me.materials.append(bpy.data.materials[m])
        n=bpy.data.objects.new(R.name+'_'+m,me);bpy.context.scene.collection.objects.link(n);n.parent=R
        me.calc_loop_triangles();nt=len(me.loop_triangles)
        if nt>1500 and R.name not in ('igloo','tunnel'):
            d=n.modifiers.new('dec','DECIMATE');d.ratio=.3 if R.name=='pine' else .45;bake(n);n.data.shade_smooth()
            if R.name in ('door','fireplace','sofa','table','frame','nutcracker'):n.data.set_sharp_from_angle(angle=math.radians(40))
        for o in objs:
            for c in list(o.children):
                mw=c.matrix_world.copy();c.parent=R;c.matrix_world=mw
        for o in objs:bpy.data.objects.remove(o)
        bpy.context.view_layer.update()
# ---------- esporta ----------
for o in bpy.data.objects:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_apply=True,export_yup=True,export_texcoords=True,export_normals=True,export_materials='EXPORT',export_image_format='WEBP' if False else 'AUTO')
print('OK',len(bpy.data.objects))
