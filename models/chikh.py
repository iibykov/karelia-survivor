"""Generate the trail outfit and rig in Blender (bpy). Run from the repo root.
python models/chikh.py [optional-output.blend]
Distances in metres. Model space is right/up/front until the final mesh write.
"""
from pathlib import Path
from math import sin, cos, pi, exp, sqrt
import bpy
from mathutils import Vector
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
art = Path('art').resolve()
atlas = bpy.data.images.load(str(art/'wave.png'))
atlas.pack()
atlas.filepath = '//wave.png'
V = Vector
def world(p): return (p[0], -p[2], p[1])
def sat(x): return min(1,max(0,x))
def step(a,b,t):
    f = sat((t-a)/(b-a))
    return f*f*(3-2*f)
def blend(a,b,t):
    if t<.001: return {a:1}
    if t>.999: return {b:1}
    return {a:1-t,b:t}
def mat(name,rough=.84,metal=0,texture=False):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if texture:
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=atlas
        tex.location=(-540,300)
        tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    return m

cloth=mat('Jersey • brushed cotton',.91,texture=True)
skin=mat('Summer tan',.67,texture=True)
rubber=mat('Oiled rubber',.52,texture=True)
trim=mat('Piping')
gold=mat('Brushed brass',.31,.63)
dial=mat('Enamel',.22,.19)
arm=bpy.data.armatures.new('Shalozero')
rig=bpy.data.objects.new('Trail',arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,point,end,parent=None):
    b=arm.edit_bones.new(name)
    b.head=world(point)
    b.tail=world(end)
    if parent: b.parent=arm.edit_bones[parent]
bone('pelvis',(0,0,0),(0,.948,0))
bone('chest',(0,.948,0),(0,1.52,0),'pelvis')
bone('neck',(0,1.604,.024),(0,1.73,.024),'chest')
for i,s in enumerate((-1,1)):
    a=s*.233
    x=s*.204*.499
    bone(f'upper{i}',(a,1.401,-.009),(a,1.088,-.009),'chest')
    bone(f'fore{i}',(a,1.088,-.009),(a,.824,-.009),f'upper{i}')
    bone(f'palm{i}',(a,.824,-.009),(a,.71,-.009),f'fore{i}')
    bone(f'thigh{i}',(x,.889,0),(x,.454,0),'pelvis')
    bone(f'calf{i}',(x,.454,0),(x,.089,0),f'thigh{i}')
    bone(f'boot{i}',(x,.089,0),(x,.045,.15),f'calf{i}')
bpy.ops.object.mode_set(mode='OBJECT')

def tint(rgb,k=1):
    return tuple(min(1,k*(c/255)**2.2) for c in bytes.fromhex(rgb))+(1,)
def spline(points,sub):
    for i in range(len(points)-1):
        for j in range(sub):
            t=j/sub
            yield tuple(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
                        for a,b,c,d in zip(points[max(0,i-1)],points[i],points[i+1],points[min(i+2,len(points)-1)]))
    yield points[-1]

class Surface:
    def __init__(self,name,material,weights,color='ffffff',tile=1):
        self.name,self.material,self.weights,self.color,self.tile=name,material,weights,color,tile
        self.p,self.faces,self.uv,self.col,self.w,self.opened=[],[],[],[],[],[]
    def grid(self,n,m,fn,flip=False):
        # Keep the seam split for UVs but evaluate the surface periodically.
        # Relax the control cage across and along the fibres independently.
        rows=[[fn(i/n,j) for i in range(n+1)] for j in range(m)]
        fabric=self.material==cloth
        if fabric:
            positions=[[V(item[0]) for item in row[:n]] for row in rows]
            for iteration in range(3):
                def relaxed(i,j):
                    mid=positions[j][i]
                    across=positions[j][(i+1)%n]+positions[j][i-1]-2*mid
                    along=(positions[j+1][i]+positions[j-1][i]-2*mid) if 0<j<m-1 else V((0,0,0))
                    return mid+.145*across+.12*along
                positions=[[relaxed(i,j) for i in range(n)] for j in range(m)]
        for j,row in enumerate(rows):
            for i,(p,u,v,k,*rest) in enumerate(row):
                if fabric:p=positions[j][i%n]
                tile=rest[0] if rest else self.tile
                self.p.append(world(p))
                self.uv.append(((tile%3*512+10+492*sat(u))/1536,1-(tile//3*512+10+492*sat(v))/1024))
                self.col.append(tint(self.color,k))
                self.w.append(self.weights(*p) if callable(self.weights) else {self.weights:1})
                self.opened.append(world(rest[1]) if len(rest)>1 else world(p))
                if i*j:
                    b=len(self.p)-1
                    face=(b-n-2,b-n-1,b,b-1)
                    self.faces.append(face[::-1] if flip else face)
    def loft(self,profiles,n=32,sub=2,modify=None):
        # y, half width, half depth, centre x, centre z, cavity light
        rows=list(spline(profiles,sub))
        def fn(u,j):
            y,w,d,x,z,k=rows[j]
            a=(u-.5)*2*pi
            p=[x+w*sin(a),y,z+d*cos(a)]
            v=1-j/(len(rows)-1)
            if modify:return modify(p,a,u,v,k)
            return p,u,v,k
        self.grid(n,len(rows),fn)
    def path(self,points,n=12,sub=3,axis=(1,0,0),wrinkle=0):
        # x,y,z, half width, thickness, light, twist
        rows=list(spline(points,sub))
        frames=[]
        side=V(axis)
        for j,row in enumerate(rows):
            tangent=(V(rows[min(j+1,len(rows)-1)][:3])-V(rows[max(0,j-1)][:3])).normalized()
            if abs(tangent.dot(side))>.999: side=tangent.orthogonal().normalized()
            perp=side.cross(tangent).normalized()
            side=tangent.cross(perp).normalized()
            b=row[6] if len(row)>6 else 0
            frames.append((side*cos(b)+perp*sin(b),perp*cos(b)-side*sin(b)))
        def fn(u,j):
            x,y,z,w,d,k=rows[j][:6]
            a=2*pi*u
            l,r=frames[j]
            v=j/(len(rows)-1)
            f=wrinkle*(sin(5*a+v*5)+.6*cos(a*8-v*3)+.53*cos(3*a+v*18))
            p=V((x,y,z))+l*w*sin(a)*(1+f*.42)+r*d*cos(a)*(1+f)
            return p,u,v,k*(1+f*.84)
        self.grid(n,len(rows),fn)
    def line(self,pts,r=.002,k=1,n=7,sub=2):
        self.path([(*p,r,r,k) for p in pts],n,sub)
    def finish(self,morph=False):
        me=bpy.data.meshes.new(self.name)
        me.from_pydata(self.p,[],self.faces)
        me.materials.append(self.material)
        layer=me.uv_layers.new()
        layer.data.foreach_set('uv',[x for f in self.faces for i in f for x in self.uv[i]])
        col=me.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
        col.data.foreach_set('color',[v for c in self.col for v in c])
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        me.update()
        obj=bpy.data.objects.new(self.name,me)
        bpy.context.collection.objects.link(obj)
        obj.parent=rig
        groups={b.name:obj.vertex_groups.new(name=b.name) for b in arm.bones}
        for j,row in enumerate(self.w):
            for name,w in row.items():groups[name].add([j],w,'REPLACE')
        if morph:
            obj.shape_key_add(name='Basis')
            def shape(name,data):
                key=obj.shape_key_add(name=name)
                key.data.foreach_set('co',[v for p in data for v in p])
            if morph=='cloth':
                # The shoulder seam and knot remain stationary. The free ends
                # swing together, with more travel on the longer sleeve.
                swing,flutter=[],[]
                for x,back,y in self.p:
                    w=step(1.405,1.123,y)
                    swing.append((x+.036*w,back-.006*w,y+.003*w))
                    flutter.append((x,back+.029*w*(1 if back>0 else -1),y+.009*w))
                shape('Swing',swing)
                shape('Flutter',flutter)
            elif morph=='jersey':
                # The belly compresses below the sternum as the actor bends.
                folds=[]
                for x,back,y in self.p:
                    w=step(.88,1.04,y)*step(1.37,1.18,y)*step(.04,-.15,back)
                    a=sin(73*y+4*sin(11*x+2*y)+1.2*sin(17*x))
                    folds.append((x*(1+.024*w),back-.009*w*a,y+.013*w*a))
                shape('Gather',folds)
            elif morph=='sleeve':
                folds=[]
                for x,back,y in self.p:
                    w=step(1.215,1.255,y)*step(1.426,1.36,y)
                    phase=76*y+41*back+6*sin(14*x)
                    folds.append((x+.005*w*sin(phase),back+.005*w*cos(phase),y+.015*w))
                shape('Bunch',folds)
            else:
                shape('Open',self.opened)
        obj.modifiers.new('Trail','ARMATURE').object=rig

def trunk(x,y,z):return blend('pelvis','chest',step(.82,1.08,y))
def chest(x,y,z):return blend('chest','neck',.87*step(1.47,1.614,y))
neck=Surface('Throat',skin,chest,'c9c4c6',4)
neck.loft([(1.39,.14,.12,0,0,.49),(1.449,.113,.1,0,0,.79),(1.485,.089,.083,0,0,.78),
           (1.51,.082,.078,0,.002,.67),(1.565,.075,.075,0,.011,.44),(1.61,.071,.071,0,.012,.39)],48)
neck.finish()
chain=Surface('Chain',gold,'chest','dbb573')
chain.line([(.087*sin(t*.15708),1.482-.018*cos(t*.15708),.014+.085*cos(t*.15708)) for t in range(-20,21)],.0016)
chain.finish()

tee=Surface('The Wave',cloth,trunk,'ece9e1')
def jersey(p,a,u,v,k):
    x,y,z=p
    c,s=cos(a),sin(a)
    waist=step(1.26,.91,y)
    side=abs(s)**3
    # Gravity folds hanging from armpits and the tuck above the drawstring.
    f=(.004*sin(11*a+y*4)+.003*cos(a*17-y*10))*(.24+side+.42*waist)
    f+=.004*sin(y*72+4*cos(3*a+y*6)+a*2)*waist**2
    for level,slope,phase in [(1.025,.046,.2),(1.142,-.064,1.1),(1.262,.058,2.4)]:
        height=y-level-slope*sin(2*a+phase)
        f+=(.005*exp(-(height/.026)**2)-.004*exp(-((height+.021)/.013)**2))*(.2+.8*abs(s))
    f+=.005*cos(47*y-4*cos(3*a+2*y))*side
    f-=.006*exp(-((y-1.206-.087*s*s+.022*s)/.014)**2)*abs(s)
    f-=.005*exp(-((y-1.107-.04*sin(5*a))/.018)**2)*waist
    f+=waist*(.012+.017*max(0,-c))
    p[0]+=f*s
    p[1]+=(.006*sin(2*a)+.004*cos(4*a-.2)-.019*c)*waist
    p[2]+=f*c
    k*=.98+(f-waist*.013)*15-.15*side-.27*step(1.31,1.47,y)
    # Cast the soft contact shadow of the two cuffs into the knit.
    k*=1-.37*exp(-((x+.098)/.091)**2)*step(1.09,1.2,y)*step(.3,.85,c)
    if c>.26:
        # Keep the print centred and the knit scale continuous on the flanks.
        def fit(t):
            return .5+(.5 if t>0 else -.5)*(min(.84,abs(t)*2)+.16*step(.42,.82,abs(t)))
        return p,fit((x-.021)/.252),fit((1.277-y)/.277),k,0
    return p,1-abs(a)/pi,v,k,1
tee.loft([(.87,.187,.134,0,.017,.52),(.863,.202,.149,0,.017,.83),(.874,.21,.157,0,.018,.96),
 (.89,.21,.157,0,.019,.88),(.916,.22,.166,0,.021,1),(.95,.218,.173,0,.024,1),
 (1.015,.221,.177,0,.026,1),(1.094,.222,.177,0,.026,1),(1.16,.22,.17,0,.023,.99),
 (1.215,.218,.164,0,.015,.94),(1.28,.228,.17,0,.009,1),(1.35,.24,.159,0,.003,1),
 (1.397,.249,.136,0,-.002,1),(1.431,.241,.112,0,-.003,.95),
 (1.455,.197,.096,0,0,.92),(1.478,.121,.089,0,0,.9),(1.482,.071,.061,0,0,.81)],100,5,jersey)
tee.finish('jersey')
collar=Surface('Rib knit',cloth,'chest','eac66f')
# Turn the binding in against the throat so the neck cannot show through
# between the collar and the shoulder during a deep nod.
collar.loft([(1.457,.138,.121,0,0,.68),(1.478,.129,.117,0,0,.84),
             (1.489,.112,.109,0,0,.99),(1.494,.101,.099,0,0,1),
             (1.494,.095,.092,0,0,.85),(1.491,.076,.073,0,0,.55)],72,2,
             lambda p,a,u,v,k:([p[0],p[1]-.017*max(0,cos(a)),p[2]+.012*max(0,cos(a))],u,v,k))
collar.finish()

# Sweatshirt draped from the back over both shoulders. Two flattened
# sleeves cross under the beard, one loop folds back through the knot.
wool=Surface('Melange • back and shoulders',cloth,'chest','f0ede8',2)
wool.loft([(1.048,.182,.012,0,-.171,.53),(1.051,.199,.025,0,-.17,.82),
 (1.107,.203,.028,0,-.171,.93),(1.119,.21,.032,0,-.172,.84),
 (1.183,.218,.035,0,-.161,1),(1.305,.23,.04,0,-.159,.97),(1.408,.245,.054,0,-.121,.9),
 (1.461,.214,.057,0,-.088,1),(1.495,.151,.039,0,-.076,.97),(1.499,.066,.016,0,-.069,.88)],
 64,3,lambda p,a,u,v,k:([p[0],p[1]+.017*sin(3*a+.3)*v,p[2]+.015*sin(13*p[0]+1.8)**2+.013*sin(p[0]*79+3*v)+.043*sin(a)**4],u,v,k*(.91-.17*sin(p[0]*79+3*v))))
for s in [-1,1]:
    wool.path([(s*.179,1.349,-.136,.064,.023,.65,0),(s*.176,1.43,-.122,.074,.029,.94,0),
       (s*.169,1.458,-.079,.077,.033,.98,.12*s),(s*.165,1.473,-.014,.078,.028,1,.28*s),
       (s*.139,1.468,.054,.064,.024,.98,.22*s),(s*.106,1.451,.099,.056,.022,.94,.13*s),
       (s*.066,1.438,.133,.045,.02,.91,.12*s),
       (-.059 if s>0 else -.085,1.412,.166,.043,.023,.82,.22*s)],48,6,(1,0,0),.098)
# The outer sleeve crosses the sternum in a soft diagonal.
wool.path([(.173,1.473,-.018,.041,.016,.8,0),(.146,1.481,.062,.047,.015,.97,.19),
 (.091,1.461,.115,.046,.015,.98,.32),(.03,1.437,.151,.041,.014,.96,.48),
 (-.064,1.411,.182,.034,.014,.79,.53)],32,6,(1,0,0),.084)
wool.path([(-.045,1.407,.154,.032,.019,.53,0),(-.082,1.429,.178,.035,.021,.88,.25),
 (-.121,1.457,.162,.04,.021,.98,.75),(-.139,1.442,.135,.036,.023,.91,1.2),
 (-.111,1.40,.147,.031,.023,.87,1.35),(-.062,1.388,.176,.027,.02,.66,1.5)],40,6,(0,1,0),.11)
wool.path([(-.094,1.423,.151,.032,.02,.56,0),(-.098,1.375,.183,.043,.021,.8,-.25),
 (-.109,1.291,.173,.044,.026,1,-.38),(-.108,1.217,.168,.042,.026,.92,-.27),
 (-.104,1.178,.177,.037,.021,.7,-.22)],42,6,(1,0,0),.126)
wool.path([(-.067,1.423,.17,.023,.017,.52,.06),(-.072,1.395,.194,.035,.022,.79,.15),
 (-.069,1.34,.214,.038,.026,.95,.18),(-.06,1.271,.217,.041,.023,1,-.15),
 (-.049,1.211,.219,.045,.021,.88,-.36),(-.047,1.182,.216,.038,.02,.72,-.34)],46,6,(1,0,0),.135)
wool.finish('cloth')
rib=Surface('Cuffs',cloth,'chest','e6e2db',2)
for x,y,z in [(-.105,1.199,.178),(-.047,1.192,.217)]:
    rib.loft([(y-.066,.001,.001,x+.009,z+.009,.27),
              (y-.067,.035,.021,x+.009,z+.009,.63),
              (y-.063,.037,.023,x+.009,z+.009,1),
              (y-.055,.036,.022,x+.008,z+.008,.88),
              (y-.014,.041,.023,x,z,1),(y-.009,.042,.024,x,z,.94),
              (y-.005,.042,.024,x,z,.77),(y,.037,.019,x,z,.64)],44,3,
              lambda p,a,u,v,k:([p[0],p[1]+.012*sin(a+.7)*v,p[2]+.007*sin(3*a+v)],u,v,k))
rib.finish('cloth')

for i,s in enumerate((-1,1)):
    a=s*.233
    upper,fore,palm=f'upper{i}',f'fore{i}',f'palm{i}'
    def shoulder(x,y,z):
        return blend('chest',upper,max(step(1.425,1.303,y),.83*step(.14,.31,x*s)))
    def arm_weights(x,y,z):
        if y<.93:return blend(fore,palm,step(.874,.792,y))
        # Fold the inside crease more tightly than the point of the elbow.
        span=.068-.024*sat(z/.055)
        return blend(fore,upper,step(1.088-span,1.088+span,y))
    sleeve=Surface(f'Raglan {i}',cloth,shoulder,'eee9e1')
    def fabric(p,t,u,v,k):
        f=.0025*cos(7*t+p[1]*9)+.003*cos(4*t-13*p[1])+.002*sin(5*t+42*p[1])
        p[0]+=f*sin(t)
        p[2]+=f*cos(t)
        p[1]+=.012*s*sin(t)*v+.004*cos(3*t)*v
        return p,u,v,k*(1+23*f)
    sleeve.loft([(1.223,.071,.074,a,-.009,.42),(1.217,.088,.092,a,-.009,.83),
       (1.223,.089,.092,a,-.009,1),(1.232,.089,.092,a,-.009,.88),
       (1.236,.087,.091,a,-.009,.93),(1.254,.088,.09,a,-.009,1),
       (1.319,.088,.094,a,-.009,.98),(1.382,.09,.102,a-s*.004,-.009,1),
       (1.431,.079,.087,a-s*.02,-.009,1),(1.451,.071,.07,a-s*.041,-.009,.98),
       (1.467,.037,.054,a-s*.055,-.009,.82),(1.473,.001,.001,a-s*.062,-.009,.73)],60,4,fabric)
    sleeve.finish('sleeve')
    limb=Surface(f'Elbow {i}',skin,arm_weights,'dedbda',4)
    def tendon(p,t,u,v,k):
        x,y,z=p
        f=.0026*cos(3*t+y*9)*step(.81,.95,y)
        f+=.0011*cos(7*t-y*3)*step(1.08,.87,y)
        return [x+sin(t)*f,y,z+cos(t)*f],u,v,k*(1+13*f)
    limb.loft([(.786,.034,.033,a,-.009,.87),(.817,.034,.034,a,-.009,.97),
       (.83,.035,.035,a,-.009,1),(.854,.036,.038,a,-.009,.95),
       (.913,.042,.047,a,-.008,1),(.978,.054,.058,a,-.006,1),
       (1.024,.059,.063,a,-.005,1),(1.058,.056,.06,a,-.009,.98),
       (1.082,.054,.055,a,-.014,.95),(1.096,.055,.057,a,-.014,.96),
       (1.127,.059,.062,a,-.008,1),(1.176,.068,.071,a,-.006,.98),
       (1.214,.068,.073,a,-.009,.77),(1.239,.068,.071,a,-.009,.49),
       (1.277,.062,.063,a,-.009,.55)],36,3,tendon)
    limb.finish()
    hand=Surface(f'Hands{i}',skin,palm,'ded9d8',4)
    hand.loft([(.736,.011,.032,a,-.009,.78),(.745,.021,.043,a,-.009,.94),
       (.758,.026,.046,a,-.009,.96),(.779,.03,.044,a,-.009,1),
       (.803,.034,.039,a,-.009,1),(.82,.033,.033,a,-.009,.89),
       (.835,.025,.024,a,-.009,.91)],28,2)
    # Phalanges follow a curling arc, opening into a relaxed fan. The
    # shape key shares its vertex order and weights with the closed grip.
    for j in range(5):
        thumb=j==4
        z=.024-.021*j
        length=[.074,.081,.075,.059,.058][j]
        width=[.0108,.011,.0101,.0093,.0134][j]
        def digit(u,row):
            t=row/14
            angle=u*2*pi
            radius=width*(1-.17*t+.075*cos(4*pi*t))*sqrt(1-step(.85,1.01,t))
            def point(opened):
                if thumb:
                    theta=t*(.84 if opened else 1.65)
                    b=.97 if opened else .56
                    X=.009+length*sin(theta)*b
                    Y=.797-length*t*(.93 if opened else .87)
                    Z=.009+.037*sin(t*1.93)-(.004 if opened else .024)*t**3
                    return [a-s*(X+radius*sin(angle)),Y,Z+radius*cos(angle)]
                theta=t*(.64 if opened else 3.64)
                r=length/(.64 if opened else 3.64)
                Y=.755+(.006 if j==3 else 0)-r*sin(theta)
                X=-.012+r*(1-cos(theta))+radius*sin(angle)*cos(theta)
                Y+=radius*sin(angle)*sin(theta)
                return [a-s*X,Y,z+radius*cos(angle)+(1.35-j)*(.009 if opened else .001)*t]
            return point(False),.3+.16*u,.22+.31*t,.94-.15*t+.06*cos(4*pi*t),4,point(True)
        hand.grid(12,15,digit,flip=s<0)
    hand.finish(True)
    if i==0:
        watch=Surface('Watch • links and bezel',gold,fore,'e9b468')
        watch.loft([(.841,.037,.039,a,-.009,.72),(.844,.04,.042,a,-.009,.96),
                    (.865,.041,.045,a,-.009,1),(.869,.038,.041,a,-.009,.78)],32,1)
        for j in range(19):
            t=j*2*pi/19
            watch.line([(a+.04*sin(t),.843,-.009+.042*cos(t)),(a+.042*sin(t),.867,-.009+.045*cos(t))],.0016,.65,6,1)
        watch.path([(a-.033,.856,.001,.025,.025,.67),(a-.043,.856,.001,.027,.027,1),
                    (a-.049,.856,.001,.026,.026,1),(a-.049,.856,.001,.022,.022,.88)],40,1,(0,1,0))
        for j in range(12):
            t=j*pi/6
            watch.line([(a-.05,.856+r*sin(t),.001+r*cos(t)) for r in (.017,.021)],.001,1,5,1)
        for t,r in [(1.17,.016),(-1.3,.011)]:
            watch.line([(a-.05,.856,.001),(a-.05,.856+r*sin(t),.001+r*cos(t))],.0011)
        watch.finish()
        face=Surface('Watch • midnight',dial,fore,'152232')
        face.path([(a-.048,.856,.001,.023,.023,1),(a-.049,.856,.001,.001,.001,1)],40,1,(0,1,0))
        face.finish()

seat=Surface('Twill • waist',cloth,'pelvis','ffffff',3)
seat.loft([(.738,.108,.073,0,-.013,.55),(.78,.183,.107,0,-.009,.8),(.837,.199,.131,0,-.006,1),
           (.88,.199,.133,0,0,.8),(.95,.182,.137,0,0,.6)],44)
seat.finish()
cord=Surface('Drawstring',trim,'pelvis','2b302f')
for s in (-1,1):
    points=[(.017*s,.891,.154),(.024*s,.81,.149),(.038*s,.754,.134),(.031*s,.689,.124)]
    cord.line(points,.006)
    for j in range(6):
        x,y,z=list(spline(points,4))[2*j]
        cord.color='b9b29f'
        cord.line([(x-.005,y+.005,z+.004),(x+.005,y-.005,z+.004)],.0013)
        cord.color='2b302f'
cord.finish()
for i,s in enumerate((-1,1)):
    x=.204*.499*s
    thigh,calf,boot=f'thigh{i}',f'calf{i}',f'boot{i}'
    def trousers(px,y,pz):
        if y>.69:return blend(thigh,'pelvis',step(.767,.927,y))
        return blend(calf,thigh,step(.382,.529,y))
    def pleat(p,t,u,v,k):
        f=(.004*cos(7*t+p[1]*7)+.003*cos(11*t-p[1]*7)+.005*cos(79*p[1]+3*sin(t*3+p[1]*4)))*(.42+.74*step(.69,.377,p[1]))
        p[0]+=f*sin(t)
        p[2]+=f*cos(t)
        return p,u,v,k*(1+f*22)
    leg=Surface(f'Twill • leg {i}',cloth,trousers,'ffffff',3)
    leg.loft([(.289,.059,.064,x,0,.38),(.351,.069,.069,x,0,.69),(.376,.078,.078,x,0,1),
      (.409,.075,.077,x,0,.96),(.459,.082,.084,x,.008,1),(.519,.083,.086,x,.004,1),
      (.592,.092,.098,x,0,1),(.658,.098,.109,x,0,1),(.73,.107,.116,x,0,1),(.79,.106,.12,x,0,.93),
      (.84,.103,.119,x,0,.92),(.89,.084,.085,x,0,.79)],54,4,pleat)
    leg.loft([(.597,.014,.051,x+.087*s,.002,.68),(.604,.023,.065,x+.087*s,.002,.94),
      (.71,.025,.069,x+.092*s,.005,.93),(.721,.022,.067,x+.092*s,.005,.57),
      (.723,.029,.07,x+.092*s,.005,1),(.757,.028,.071,x+.094*s,.005,1),
      (.765,.017,.065,x+.094*s,.005,.83)],40,3)
    leg.finish()
    def sole(px,y,pz):return blend(boot,calf,step(.063,.188,y))
    shoe=Surface(f'Milan • rubber {i}',rubber,sole,'ffffff',5)
    shoe.loft([(.021,.069,.137,x,.057,.69),(.042,.072,.139,x,.057,.94),
       (.052,.072,.14,x,.057,1),(.061,.069,.134,x,.055,.94),(.076,.067,.129,x,.052,1),
       (.091,.065,.114,x,.04,1),(.11,.061,.092,x,.024,1),(.135,.059,.072,x,.006,1),
       (.161,.059,.064,x,0,.9),(.18,.062,.069,x,0,.96),(.215,.062,.071,x,0,1),
       (.304,.079,.084,x,-.007,1),(.343,.086,.091,x,-.006,1),
       (.354,.09,.094,x,-.006,.72),(.362,.091,.095,x,-.006,1),(.368,.09,.094,x,-.006,1),
       (.368,.083,.087,x,-.006,.44),(.326,.081,.082,x,-.006,.25)],40,2)
    shoe.finish()
    tread=Surface(f'Milan • tread {i}',trim,boot,'1b2320')
    tread.loft([(.011,.001,.001,x,.057,.66),(.012,.07,.137,x,.057,.79),
                (.027,.073,.141,x,.057,1),(.033,.073,.142,x,.057,.91),(.038,.07,.139,x,.057,.97)],40,1)
    for j in range(12):
        z=-.067+.022*j
        w=.068*sqrt(1-((z-.057)/.14)**2)
        tread.path([(x-w,.01,z,.009,.009,.79),(x,.01,z+.014,.009,.009,.92),
                    (x+w,.01,z,.009,.009,.8)],8,1,(0,1,0))
    tread.finish()

if len(sys.argv)>1:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[1]).resolve()),compress=True)
bpy.ops.export_scene.gltf(filepath=str(art/'chikh.glb'),export_format='GLB',export_animations=False,
                          export_vertex_color='ACTIVE',export_all_vertex_colors=True,
                          export_morph=True,export_skins=True,export_image_format='AUTO')
