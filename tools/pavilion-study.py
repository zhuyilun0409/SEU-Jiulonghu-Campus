"""Assemble the game's pavilion on a study base in a second Blender scene.

Run from the project root, after detail-atlas.py. The existing .blend should
be opened as the input document. The game's baked detail atlas is not touched.
blender -b .tmp/jiulonghu.blend --disable-autoexec --python-exit-code 1 \
    -P tools/pavilion-study.py -- --blend .tmp/jiulonghu-study.blend
"""
import argparse
from collections import defaultdict
import gzip
import json
import math
from pathlib import Path
import struct
import sys
import bmesh
import bpy
from mathutils import Matrix, Vector

parser = argparse.ArgumentParser()
parser.add_argument('--blend', type=Path)
parser.add_argument('--render', type=Path)
parser.add_argument('--view', choices=('front', 'roof', 'ink', 'model'), default='front')
parser.add_argument('--size', type=int, default=1600)
parser.add_argument('--samples', type=int, default=24)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
library = bpy.context.scene
library.name = '02 · 湖畔构件原件'
library.use_fake_user = True
parts = {g['asset']: g for g in library.collection.children if g.get('asset')}
if len(parts) != 34:
    raise ValueError('Open the editable 34-part atlas before running this script')
for group in parts.values():
    root = next(o for o in group.objects if o.parent is None)
    group.instance_offset = root.location
    group.asset_mark()

scene = bpy.data.scenes.new('01 · 至善亭装配')
bpy.context.window.scene = scene
scene.unit_settings.system = 'METRIC'
scene.world = bpy.data.worlds.new('午后 · 天空漫射光')
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get('Background')
background.inputs['Color'].default_value = (.6, .736, .94, 1.)
background.inputs['Strength'].default_value = .41
scene.render.engine = 'CYCLES'
scene.cycles.samples = args.samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_x = args.size
scene.render.resolution_y = round(args.size*.804)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene['reference'] = '游戏网格与可编辑原件联动。独立展台和布光仅供模型检查。'


def section(name):
    g = bpy.data.collections.new(name)
    scene.collection.children.link(g)
    return g


structure = section('01 · 亭身与题字')
ceiling = section('02 · 藻井、天光口与木作')
platform = section('03 · 台基与踏步')
fittings = section('04 · 灯具与收边')
studio = section('05 · 展台与灯光')
cameras = section('06 · 镜头')
palette = {}


def satin(name, color, metal=0., rough=.69, noise_scale=0.):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = tuple(color)+(1.,)
    nt = material.node_tree
    base = nt.nodes.get('Principled BSDF')
    base.inputs['Base Color'].default_value = material.diffuse_color
    base.inputs['Roughness'].default_value = rough
    base.inputs['Metallic'].default_value = metal
    if noise_scale:
        tex = nt.nodes.new('ShaderNodeTexCoord')
        tex.location = (-940, 30)
        grain = nt.nodes.new('ShaderNodeTexNoise')
        grain.location = (-735, 30)
        grain.inputs['Scale'].default_value = noise_scale
        grain.inputs['Detail'].default_value = 4
        grain.inputs['Roughness'].default_value = .623
        nt.links.new(tex.outputs['Object'], grain.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.location = (-464, 233)
        lo, hi = ramp.color_ramp.elements
        lo.position = .25
        lo.color = tuple(.64*c for c in color)+(1.,)
        hi.position = .75
        hi.color = tuple(1.09*c for c in color)+(1.,)
        nt.links.new(grain.outputs['Fac'], ramp.inputs[0])
        nt.links.new(ramp.outputs['Color'], base.inputs['Base Color'])
        bump = nt.nodes.new('ShaderNodeBump')
        bump.location = (-369, -110)
        bump.inputs['Distance'].default_value = .0029
        bump.inputs['Strength'].default_value = .29
        nt.links.new(grain.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], base.inputs['Normal'])
    return material


def pigment(key, value):
    if key in palette:
        return palette[key]
    name, *rgb = value
    if key in (111, 102):
        rgb = (.88, .55, .18) if key == 111 else (.44, .227, .091)
        m = satin(name, rgb, .69, .29)
    elif key in (94, 95, 96, 97):
        m = satin(name, rgb, .035, .6, 6.)
    elif key == 128:
        m = satin(name, rgb)
        lamp = m.node_tree.nodes['Principled BSDF']
        lamp.inputs['Emission Color'].default_value = (1., .684, .327, 1.)
        lamp.inputs['Emission Strength'].default_value = 2.5
    else:
        c = (.308, .273, .24) if key == 132 else rgb
        m = satin(name, c, 0., .59, 34.)
    palette[key] = m
    return m


def mesh(name, group, vertices, triangles, mat, bevel=0.):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], triangles)
    data.update()
    data.materials.append(mat)
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    if bevel:
        edit = bmesh.new()
        edit.from_mesh(data)
        bmesh.ops.remove_doubles(edit, verts=list(edit.verts), dist=.00023)
        edit.to_mesh(data)
        edit.free()
        mod = obj.modifiers.new('边缘亮线', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = 'ANGLE'
        mod.angle_limit = .655
        mod.harden_normals = True
        normals = obj.modifiers.new('加权法线', 'WEIGHTED_NORMAL')
        normals.keep_sharp = True
    return obj


def read_game():
    source = json.loads(Path('assets/campus.json').read_text())
    payload = gzip.decompress(Path('assets/campus.bin.gz').read_bytes())
    c, s = math.cos(.063), math.sin(.063)
    for name, _, count, length, offset, bias, step in source['groups']:
        if not name.startswith('至善亭') or '中轴' in name:
            continue
        verts = []
        for i in range(count):
            xyz = struct.unpack_from('<3H', payload, offset+6*i)
            x, y, z = [a+b*v for a, b, v in zip(bias, step, xyz)]
            verts.append((x*c-z*s+.569, -(x*s+z*c+308.648), y))
        start = (offset+6*count+3) & ~3
        indices = struct.unpack_from('<%dH' % length, payload, (start+count+3) & ~3)
        table = defaultdict(list)
        for j in range(0, length, 3):
            tri = indices[j:j+3]
            key = payload[start+tri[0]]
            if key in (117, 122, 154, 158, 110, 93):
                continue
            table[key].append(tri)
        for key, faces in table.items():
            ids = sorted(set(i for tri in faces for i in tri))
            remap = dict(zip(ids, range(len(ids))))
            # The connecting paths continue beyond the model display base.
            # Trim only their outer ends. Keep the original pavilion meshes.
            coords = [(max(-12.6, min(12.6, verts[i][0])),
                       max(-12.6, min(12.6, verts[i][1])), verts[i][2]) for i in ids]
            tris = [tuple(remap[i] for i in tri) for tri in faces]
            group = ceiling if '藻井' in name else platform if '台基' in name else structure
            mat = pigment(key, source['materials'][key])
            part = mesh(name+' · '+mat.name.split(' · ')[-1], group, coords, tris, mat,
                        0. if key in (111, 102, 116) else .009)
            part['source'] = name
            part['material_id'] = key


def link(key, group, x, h, v, yaw=0.):
    model = parts[key]
    ob = bpy.data.objects.new(model.name, None)
    ob.instance_type = 'COLLECTION'
    ob.instance_collection = model
    group.objects.link(ob)
    ob.empty_display_size = .08
    ob.matrix_world = Matrix.Translation((x, -v, h)) @ Matrix.Rotation(yaw, 4, 'Z')
    return ob


read_game()
for j in range(8):
    link('caisson', ceiling, 0, 9.2, 0, j*math.pi/4)
link('skylight', ceiling, 0, 11.787, 0)
link('inscribedBase', fittings, 0, .233, 7.68)
for j in range(4):
    a = math.pi*j/2
    c, s = math.cos(a), math.sin(a)
    link('hallSill', fittings, 2.466*(c+s), .807, 2.466*(c-s), a)
    for x in [-3.64, 3.64]:
        link('wash', fittings, x*c+5.078*s, 1.055, 5.078*c-x*s, a)


def slab(label, height, size, thickness, mat, rounding):
    verts = [(x*size, y*size, height+z*thickness/2)
             for z in (-1, 1) for x, y in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)]
    faces.extend((i, (i+1) % 4, (i+1) % 4+4, i+4) for i in range(4))
    return mesh(label, studio, verts, faces, mat, rounding)


slab('展台 · 青绿底座', -.374, 12.752, .729, satin('松绿', (.029, .098, .09)), .071)
slab('展台 · 黄铜腰线', -.044, 12.756, .04, satin('黄铜', (.629, .393, .129), .57, .33), .009)
slab('展台 · 外沿', .04, 12.72, .116, satin('岩灰', (.418, .397, .352), 0., .76, 18.), .029)
# A sweep behind the display avoids a hard horizon through the opening.
profile = [(-140., -.742)]
for i in range(25):
    a = math.pi*i/48
    profile.append((18.+13.*math.sin(a), -.742+13.*(1-math.cos(a))))
profile.append((31., 110.))
verts = [(x, y, z) for y, z in profile for x in (-155., 155.)]
sweep = mesh('展台 · 无缝背景', studio, verts, [(i, i+1, i+3, i+2)
    for i in range(0, len(verts)-2, 2)], satin('青灰背景', (.094, .175, .181)))
for poly in sweep.data.polygons:
    poly.use_smooth = True


def aim(ob, eye, target):
    ob.location = eye
    ob.rotation_euler = (Vector(target)-Vector(eye)).to_track_quat('-Z', 'Y').to_euler()


def softbox(label, eye, target, power, width, tint):
    light = bpy.data.lights.new(label, 'AREA')
    light.energy = power
    light.shape = 'DISK'
    light.size = width
    light.color = tint
    obj = bpy.data.objects.new(label, light)
    studio.objects.link(obj)
    aim(obj, eye, target)


softbox('左前方窗光', (-18, -21, 30), (0, 0, 4), 12800, 11.8, (1., .82, .64))
softbox('石面冷补光', (23, -7, 16), (1, -3, 4), 2750, 15., (.69, .826, 1.))
softbox('屋顶高光', (1, 15, 25), (0, 0, 6), 11500, 9., (1., .887, .736))
softbox('石面反弹光', (0, .64, 3.2), (0, 0, 10.7), 290, 4.4, (1., .776, .554))
sun = bpy.data.lights.new('斜阳', 'SUN')
sun.energy = 1.37
sun.angle = .114
sun.color = (1., .865, .709)
day = bpy.data.objects.new('斜阳', sun)
studio.objects.link(day)
aim(day, (-8, -5, 15), (0, 0, 0))


def lens(label, eye, target, mm, shift=0., ortho=None):
    cam = bpy.data.cameras.new(label)
    cam.clip_start = .025
    cam.lens = mm
    cam.shift_y = shift
    if ortho:
        cam.type = 'ORTHO'
        cam.ortho_scale = ortho
    ob = bpy.data.objects.new(label, cam)
    aim(ob, eye, target)
    cameras.objects.link(ob)
    return ob


views = {
    'front': lens('01 · 题石与亭身', (6.7, -36.4, 7.89), (0., 0., 5.7), 51.),
    'model': lens('02 · 全景轴测', (22., -33., 26.), (0., 0., 3.55), 56., ortho=38.7),
    'roof': lens('03 · 仰看藻井', (.0, -.009, 2.787), (0., 0., 11.2), 24.),
    'ink': lens('04 · 金石', (1.3, -12.31, 2.47), (0., -7.481, .915), 39.)
}
# Keep the original collection layout a separately renderable workspace.
bench = lens('05 · 原件总览', (23., -53., 37.), (7., -12., 1.7), 60., ortho=35.8)
library.collection.objects.link(bench)
cameras.objects.unlink(bench)
for ob in studio.objects:
    if ob.type == 'LIGHT' and ob.name != '石面反弹光':
        library.collection.objects.link(ob)
library.camera = bench
library.render.filepath = '//湖畔构件.jpg'
library.cycles.samples = 16
library.cycles.use_denoising = True
scene.camera = views[args.view]
scene.render.use_file_extension = True
scene.render.filepath = '//至善亭装配.jpg'
bpy.context.view_layer.update()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type != 'VIEW_3D':
            continue
        space = area.spaces.active
        space.region_3d.view_perspective = 'CAMERA'
        space.region_3d.view_camera_zoom = 12.
        space.overlay.show_overlays = False
        space.shading.color_type = 'MATERIAL'
        space.shading.show_cavity = True
        space.shading.cavity_type = 'WORLD'
        space.shading.show_shadows = True
if args.blend:
    bpy.context.preferences.filepaths.save_version = 0
    args.blend.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()), compress=True)
if args.render:
    args.render.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(args.render.resolve())
    bpy.ops.render.render(write_still=True, scene=scene.name)
print('PAVILION', len(parts), len(scene.objects), len(ceiling.objects), len(cameras.objects))

