"""Convert the read-only Blender reference into indexed game batches. Run inside Blender."""
from pathlib import Path
import bpy
import numpy as np
import json
import gzip
import re

root = Path(__file__).resolve().parents[1]
materials = list(bpy.data.materials)
meta = dict(groups=[], materials=[], trees=[])
stream = bytearray()

def add(buf):
    stream.extend(buf.tobytes())
    stream.extend(bytes((-len(stream)) % 4))

for m in materials:
    bs = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
    color = bs.inputs[0].default_value if bs else m.diffuse_color
    meta['materials'].append([m.name, *[round(x, 4) for x in color[:3]]])

def read(items, key, width, dtype):
    data = np.empty(len(items)*width, dtype=dtype)
    items.foreach_get(key, data)
    return data.reshape(-1, width)

def mesh(o, category):
    data = o.data
    matrix = np.asarray(o.matrix_world)
    v = np.einsum('ij,kj->ik', read(data.vertices, 'co', 3, 'f'), matrix[:3,:3]) + matrix[:3,3]
    if not np.isfinite(v).all():
        raise ValueError('Invalid coordinates: ' + o.name)
    # Three.js uses Y up, -Z north. Library centre at origin.
    v = v[:,[0,2,1]] * [1,1,-1] + [-7,0,204]
    if category == 14:
        meta['trees'].append([round(float(x),2) for x in [*v.mean(axis=0)[[0,2]],v[:,1].max(),np.ptp(v[:,0])]])
        return
    data.calc_loop_triangles()
    triangles = read(data.loop_triangles,'vertices',3,'i')
    mids = read(data.loop_triangles,'material_index',1,'i')[:,0]
    palette = np.array([materials.index(m) if m else 0 for m in data.materials] or [0], dtype='u1')
    mids = palette[mids]
    if not len(triangles):
        return
    # Keep one vertex per (point, material) pair for vertex colours without draw-call splits.
    key, indices = np.unique((triangles.astype('i8') << 8) + mids[:,None], return_inverse=True)
    pos = v[key >> 8]
    lo, hi = pos.min(axis=0), pos.max(axis=0)
    scale = np.maximum(hi-lo, .0001)/65535
    index_format = 'u2' if len(key) < 65536 else 'u4'
    meta['groups'].append([o.name,category,len(key),triangles.size,len(stream),lo.tolist(),scale.tolist()])
    add(np.rint((pos-lo)/scale).astype('u2'))
    add((key & 255).astype('u1'))
    add(indices.astype(index_format))

bpy.context.scene.frame_set(1)
for collection in bpy.data.collections:
    category = int(collection.name[:2])
    if category in [10,11,13,15]:
        continue
    for o in collection.objects:
        if o.type != 'MESH' or o.hide_render or '沙盘底座' in o.name:
            continue
        if re.search('桌面浮雕|门楣铜章|校徽桌与纪年带',o.name):
            continue
        mesh(o, category)

dest = root / 'assets'
(dest/'campus.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':')))
(dest/'campus.bin.gz').write_bytes(gzip.compress(stream,compresslevel=5,mtime=0))
print('Batches', len(meta['groups']), 'trees',len(meta['trees']), 'size', len(stream), 'triangles',sum(g[3]//3 for g in meta['groups']))
