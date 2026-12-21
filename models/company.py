"""Generate five skinned variants of the same rest rig as chikh.py.
Run in the checkout with bpy. No photographs, video or portraits in this GLB.
"""
from pathlib import Path
import runpy,sys
# The loft builder is shared with the original garment.
src=Path(__file__).with_name('chikh.py').read_text()
exec(compile(src[:src.index('neck=Surface')], 'chikh.py','exec'))
for material in [cloth,skin,rubber]:
    tree=material.node_tree
    tree.nodes.remove(next(n for n in tree.nodes if n.type=='TEX_IMAGE'))
profiles=[(.213,.212,.194,.188,.145,.072,.064,'485339'),
          (.188,.177,.153,.17,.118,.059,.055,'82765c'),
          (.194,.182,.148,.166,.119,.062,.059,'344859'),
          (.204,.206,.187,.184,.141,.069,.061,'454635'),
          (.207,.19,.16,.173,.129,.065,.062,'535740')]
for id,(sh,ch,wa,hip,d,neck,rad,col) in enumerate(profiles,1):
    def part(label,m,bind,c='ffffff'):
        return Surface(f'F{id}_{label}',m,bind,c,0)
    def row(y,w,r,k=1,z=0): return (y,w,r,0,z,k)
    def drape(p,a,u,v,k):
        x,y,z=p
        slack=step(1.38,.88,y)
        fold=.004*sin(11*a+y*4+id)+.003*cos(a*7-y*11)+.0045*cos(62*y+4*sin(2*a+id))*slack
        fold+=.006*sin(98*y+sin(7*a))*step(1.05,.926,y)
        fold-=.007*exp(-((y-1.203-.076*sin(a)**2+.02*sin(a))/.017)**2)*abs(sin(a))
        p[0]+=fold*sin(a);p[2]+=fold*cos(a)
        p[1]+=slack*.013*sin(a*3+id*.53)
        return p,.5+.483*sin(a),v,k*(.95+fold*17-.18*abs(sin(a))**4)
    t=part('jersey',cloth,trunk)
    bottom=[0,.88,.845,.903,.865,.885][id]
    t.loft([row(bottom,hip*.97,d*.89,.64),row(bottom+.012,hip*1.04,d+.009,.87),
      row(bottom+.033,hip*1.05,d+.014),row(.961,wa+.015,d+.015,1,.012),
      row(1.07,wa+.009,d+.011,1,.014),row(1.16,wa+.013,d+.006,1,.011),
      row(1.28,ch,d+.007,1,.005),row(1.36,ch+.007,d),row(1.41,sh+.018,d*.84),
      row(1.449,sh-.01,.105,.94),row(1.48,neck+.044,.09,.86),
      row(1.485,neck-.006,.06,.65)],48,4,drape)
    t.finish('jersey')
    throat=part('neck',skin,chest)
    throat.loft([row(1.414,neck*1.7,.105,.71),row(1.49,neck*1.12,.083,.9),
        row(1.535,neck,neck,.87,.008),row(1.6,neck*.98,neck,.53,.018),
        row(1.65,neck*.94,.063,.52,.021)],34)
    throat.finish()
    collar=part('binding',cloth,'chest','cbcab5' if id==3 else '64605a')
    collar.loft([row(1.467,neck+.04,.099,.6),row(1.486,neck+.026,.098),
        row(1.496,neck+.013,.084),row(1.49,neck-.004,.071,.72)],36,2,
        lambda p,a,u,v,k:([p[0],p[1]-.017*max(0,cos(a)),p[2]+.009*cos(a)],u,v,k))
    collar.finish()
    seat=part('belt',cloth,'pelvis',col)
    seat.loft([row(.777,hip*.69,.086,.74),row(.83,hip,.117),row(.904,hip,d*.91),row(.94,wa,.106)],28)
    seat.finish()
    for i,s in enumerate((-1,1)):
        a=sh*s;x=hip*.499*s
        def arms(x,y,z):return blend('fore'+str(i),'upper'+str(i),step(1.032,1.144,y))
        def shoulder(x,y,z):return blend('chest','upper'+str(i),step(sh-.09,sh+.01,s*x)*step(1.515,1.39,y))
        def leg(x,y,z):
            if y>.69:return blend(f'thigh{i}','pelvis',step(.78,.917,y))
            return blend(f'calf{i}',f'thigh{i}',step(.39,.52,y))
        def pleat(p,t,u,v,k):
            f=.004*cos(9*t+p[1]*11)+.005*cos(77*p[1]+3*sin(t*3+p[1]*4+id))
            return [p[0]+f*sin(t),p[1],p[2]+f*cos(t)],u,v,k*(1+f*19)
        long=id in (1,4)
        if id!=3:
            armwear=part('sleeve'+str(i),cloth,lambda x,y,z:arms(x,y,z) if y<1.22 else shoulder(x,y,z))
            profile=[(.82,.044),(.841,.049),(.86,.053),(.871,.066),(.98,.071),(1.074,.074),(1.118,.073)] if long else [(1.216,rad+.015),(1.23,rad+.021)]
            profile+=[(1.27,rad+.02),(1.37,rad+.028),(1.412,rad+.024),(1.447,rad+.006),(1.464,.029),(1.463,.002)]
            armwear.loft([(y,r,r*1.08,a-s*.033*step(1.36,1.46,y),-.009,.94) for y,r in profile],28,3,pleat)
            armwear.finish('sleeve')
        if not long:
            fore=part('skin'+str(i),skin,arms)
            profile=[(.787,.034),(.847,.036),(.932,.043),(1.012,.052),(1.066,.049),(1.108,.048),(1.17,rad),(1.24,rad+.001)]
            if id==3:profile+=[(1.317,rad),(1.39,rad+.01),(1.431,rad),(1.448,.028),(1.44,.001)]
            fore.loft([(y,r,r*1.03,a,-.009,.72 if y>1.24 and id!=3 else .99) for y,r in profile],26,3)
            fore.finish()
        trouser=part('trouser'+str(i),cloth,leg,col)
        trouser.loft([(y,r,r*.99+step(.42,.75,y)*.016,x,.003,k) for y,r,k in
          [(.31,.065,.51),(.36,.074,.73),(.386,.076,1),(.41,.069,.92),(.49,.072,1),(.58,.081,1),(.68,.093,1),(.76,hip*.54,1),(.849,hip*.53,.95),(.889,hip*.44,.89)]],28,3,pleat)
        if id in (1,2,5):
            trouser.loft([(y,r,z,x+s*.086,.01,k) for y,r,z,k in [(.587,.009,.054,.68),(.62,.021,.065,.94),(.712,.022,.063,.58),(.72,.027,.072,1.2),(.753,.013,.067,.9)]],18)
        trouser.finish()
        boot=part('boot'+str(i),rubber,lambda x,y,z:blend(f'boot{i}',f'calf{i}',step(.06,.19,y)),'313832')
        boot.loft([(y,w,h,x,z,k) for y,w,h,z,k in [(.018,.069,.129,.06,.31),(.03,.074,.143,.06,.47),(.046,.073,.141,.06,.72),(.055,.067,.134,.06,.51),(.084,.065,.128,.051,1),(.113,.06,.09,.022,1),(.17,.057,.061,0,.91),(.26,.069,.073,0,1),(.338,.086,.089,0,1),(.352,.089,.092,0,.63),(.362,.089,.094,0,1.38),(.37,.08,.08,0,.34),(.354,.068,.07,0,.4)]],30)
        boot.finish()
if len(sys.argv)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[1]).resolve()),compress=True)
bpy.ops.export_scene.gltf(filepath=str(art/'company.glb'),export_format='GLB',export_animations=False,
 export_vertex_color='ACTIVE',export_skins=True,export_morph=True,export_image_format='NONE')
