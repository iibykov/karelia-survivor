"""Run from the repo with bpy and numpy installed: python models/hand.py path/to/base.obj [hand.blend].
Source: MakeHuman hm08, CC0. See README for attribution.
"""
import sys
from pathlib import Path
import numpy as np
v=[];groups={};g=''
for l in open(sys.argv[1]):
 a=l.split()
 if not a:continue
 if a[0]=='v':v.append([float(c) for c in a[1:4]])
 if a[0]=='g':g=a[1];groups[g]=[]
 if a[0]=='f':groups[g].append([int(k.split('/')[0])-1 for k in a[1:]])
v=np.array(v)

import json
def center(k):return v[np.unique(groups['joint-l-'+k])].mean(0)
def norm(x):return x/np.linalg.norm(x)
w=center('hand')
fingers=np.array([[center(f'finger-{i}-{j}') for j in range(1,5)] for i in range(1,6)])
y=norm(w-fingers[1:,0].mean(0)); x=norm(np.cross(y,fingers[1,0]-fingers[4,0]));z=np.cross(x,y)
def space(p):return (p-w)@np.column_stack([x,y,z])*.102
p=space(v);a=space(fingers)
print(a.round(3))
faces=[f for f in groups['body'] if p[f,1].mean()<.021 and np.linalg.norm(p[f],axis=1).max()<.26 and np.abs(p[f,0]).max()<.128 and np.abs(p[f,2]).max()<.11]
keys=np.unique(faces);q=p[keys]
print(len(q),q.min(0),q.max(0))
# Keep the topology, curl around three successive interphalangeal pivots.
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new("Hand • MakeHuman CC0")
def basis(p):
 x,y,z=p
 return (x*1.14+.006,y*.85,z*.97)
def close(p):
 x,y,z=p
 if z>.042 and x<-.017:
  t=np.clip((-x-.017)/.019,0,1)
  return [x-.01*t,y+.013*t,z-(z-.037)*1.32*t]
 # Nearest ray rather than section number keeps the finger webs intact.
 line=min(a[1:],key=lambda h:abs(z-np.interp(-y,-h[:,1],h[:,2])))
 for j in (2,1,0):
  u,h,r=line[j]
  t=-[.89,1.21,.68][j]*np.clip((h+.011-y)/.022,0,1)
  x,y=u+(x-u)*np.cos(t)-(y-h)*np.sin(t),h+(x-u)*np.sin(t)+(y-h)*np.cos(t)
 return x,y,z-(z-line[0,2])*.77
m.from_pydata([basis(close(row)) for row in q],[],np.searchsorted(keys,faces).tolist());m.update()
o=bpy.data.objects.new('Left • Spinning grip',m);bpy.context.scene.collection.objects.link(o)
o.shape_key_add(name="Grip");opened=o.shape_key_add(name="Relax")
for pt,row in zip(opened.data,q):pt.co=basis(row)
for poly in m.polygons:poly.use_smooth=True
o.modifiers.new('Skin','SUBSURF').levels=1
if len(sys.argv)>2:
 bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[2]).resolve()))
m.calc_loop_triangles()
json.dump(dict(open=np.round(np.array([basis(row) for row in q])*1e5).astype(int).tolist(),grip=np.round(np.array([basis(close(row)) for row in q])*1e5).astype(int).tolist(),tri=[list(t.vertices) for t in m.loop_triangles]),open('art/hand.json','w'),separators=(',',':'))
