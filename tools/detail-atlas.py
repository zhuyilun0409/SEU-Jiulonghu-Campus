"""Blender 4.5: reproducible, editable prototypes for the Jiulonghu campus.

blender -b --factory-startup --python-exit-code 1 -P tools/detail-atlas.py -- \
  --asset assets/campus-details.gz --blend .tmp/jiulonghu.blend

Authoring follows the game (u, height, v) in metres. Parent offsets lay out
the parts on the Blender workbench only. A bevel and weighted-normal stack
stays editable there. Export evaluates it, traces near-field ambient visibility
using the actual triangles, then writes a compact indexed mesh per module.
"""
import argparse
import gzip
import json
import math
import random
import struct
import sys
from math import pi, sin, cos, tau, sqrt
from pathlib import Path
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

parser = argparse.ArgumentParser()
parser.add_argument('--asset', type=Path, default=Path('assets/campus-details.gz'))
parser.add_argument('--blend', type=Path)
parser.add_argument('--samples', type=int, default=20)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new("湖边环境光")
scene.world.color = (.48, .52, .61)
random.seed(1978)
rnd = random.random
V = Vector
UP = V((0, 1, 0))
STONE, BRONZE, LIGHT, LEAF, PETAL, STEM, SOIL, WOOD, IRON, PAD, BARK = range(11)
types = ['花岗岩', '铜', '灯芯', '叶片', '花瓣', '茎', '驳岸岩石', '木饰面', '钢', '浮叶', '树皮']
modules, materials = {}, {}


def module(name, title, offset, ao=.36):
    global group, parent
    group = bpy.data.collections.new(title)
    scene.collection.children.link(group)
    group['asset'] = name
    parent = bpy.data.objects.new(title, None)
    parent.empty_display_size = .18
    group.objects.link(parent)
    parent.location = xyz(offset)
    modules[name] = group, ao


def xyz(p):
    return p[0], -p[2], p[1]


def radial(a, r, y):
    return V((r * cos(a), y, r * sin(a)))


def rgb(col):
    return tuple((col >> n & 255) for n in (16, 8, 0))


def tint(color, scale):
    return sum(max(0, min(255, int(c * scale))) << n for c, n in zip(rgb(color), (16, 8, 0)))


def mat(role, col):
    if (role, col) not in materials:
        m = bpy.data.materials.new(types[role] + ' · %06x' % col)
        m.use_nodes = True
        m['kind'] = role
        m['ink'] = col
        rgb_linear = tuple(((n/255+.055)/1.055)**2.4 for n in rgb(col)) + (1,)
        m.diffuse_color = rgb_linear
        bs = m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value = rgb_linear
        bs.inputs['Roughness'].default_value = .375 if role in [BRONZE, IRON, PAD] else .77
        if role in [BRONZE, IRON]:
            bs.inputs['Metallic'].default_value = .61
        if role == LIGHT:
            bs.inputs['Emission Color'].default_value = rgb_linear
            bs.inputs['Emission Strength'].default_value = 3.6
        materials[role, col] = m
    return materials[role, col]


def mesh(role, col, points, faces, bevel=0, segments=2, smooth=False, wind=None, desc=None):
    data = bpy.data.meshes.new(desc or types[role])
    data.from_pydata([xyz(p) for p in points], [], faces)
    data.update()
    data.materials.append(mat(role, col))
    if wind is not None:
        attr = data.attributes.new('flex', 'FLOAT', 'POINT')
        for x, v in zip(attr.data, wind):
            x.value = v
    obj = bpy.data.objects.new(desc or types[role], data)
    obj.parent = parent
    group.objects.link(obj)
    if smooth:
        for poly in data.polygons:
            poly.use_smooth = True
    if bevel:
        b = obj.modifiers.new('倒角', 'BEVEL')
        b.width = bevel
        b.segments = segments
        b.harden_normals = True
        b.limit_method = 'ANGLE'
        b.angle_limit = .42
        b.use_clamp_overlap = True
        w = obj.modifiers.new('加权法线', 'WEIGHTED_NORMAL')
        w.keep_sharp = True
    return obj


def box(role, col, x, y, z, w, h, d, bevel=0, segments=2, angle=0, desc=None):
    pts = []
    for k in range(8):
        a, b, c = ((k & 1)-.5)*w, ((k >> 1 & 1)-.5)*h, ((k >> 2 & 1)-.5)*d
        pts.append((x+a*cos(angle)+c*sin(angle), y+b, z+c*cos(angle)-a*sin(angle)))
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 4, 6, 2), (1, 3, 7, 5), (0, 1, 5, 4), (2, 6, 7, 3)]
    return mesh(role, col, pts, faces, bevel, segments, desc=desc)


def tube(role, col, path, radii, sides=8, bend=None, closed=False):
    path = [V(p) for p in path]
    if isinstance(radii, (float, int)):
        radii = [radii]*len(path)
    points, faces, wind, ref = [], [], [], None
    count = len(path)
    for j, (p, radius) in enumerate(zip(path, radii)):
        axis = (path[(j+1)%count if closed else min(count-1, j+1)] -
                path[j-1 if closed or j else 0]).normalized()
        if ref is None:
            ref = axis.orthogonal().normalized()
        v = axis.cross(ref).normalized()
        ref = v.cross(axis).normalized()
        for k in range(sides):
            a = tau*k/sides
            points.append(p+radius*(cos(a)*ref+sin(a)*v))
            wind.append(bend[j] if bend is not None else 0.)
            if j or closed:
                lo = ((j-1)%count)*sides
                hi = j*sides
                nxt = (k+1)%sides
                faces.append((lo+k, lo+nxt, hi+nxt, hi+k))
    if not closed:
        faces += [tuple(reversed(range(sides))), tuple(range((count-1)*sides, count*sides))]
    mesh(role, col, points, faces, smooth=True, wind=wind)


def ring(role, col, x, y, z, radius, r, sides=28, thickness=6):
    path = [V((x, y, z))+radial(i*tau/sides, radius, 0) for i in range(sides)]
    tube(role, col, path, r, thickness, closed=True)


def leaf(role, col, profile, width, right, strength=0., arc=.19, base=0., desc=None):
    points, faces, wind = [], [], []
    for i, (tip, w) in enumerate(zip(profile, width)):
        for k in (-1, 0, 1):
            points.append(tip+right*(w*k)+UP*(abs(k)*w*arc))
            wind.append(base+strength*(i/(len(profile)-1))**1.72)
        if i:
            for k in (0, 1):
                j = 3*i+k
                faces.append((j-3, j, j+1, j-2))
    mesh(role, col, points, faces, smooth=True, wind=wind, desc=desc)


def flora():
    # Water irises, rushes and low fountain grass. The middle vein and the
    # two sides of each blade bend together. The roots stay fixed in storms.
    for j, (name, title, root, count, height) in enumerate([
        ('rush', '水际 · 灯心草', (0, 0, 0), 31, 1.05),
        ('iris', '水际 · 黄菖蒲', (1.8, 0, 0), 17, .767),
        ('sedge', '林下 · 苔草', (3.35, 0, 0), 21, .46),
    ]):
        module(name, title, root, .173)
        for i in range(count):
            a = i*2.39996+.12*rnd()
            r = .347*sqrt(rnd())
            top = height*(.79+.75*rnd())*(1.-.66*r)
            lean = .108+r*.93+.073*rnd()
            p = radial(a, r*.59, -.052)
            length = .55+.6*rnd()
            color = random.choice((0x718936, 0x687e2d, 0x889c3c, 0xb1b050, 0x536730))
            if j == 1:
                color = random.choice((0x53743e, 0x6a9148, 0x759639))
            profile = [p+radial(a, lean*t**1.4, top*(t-.36*t**4*r*3.1)) for t in (0, .42, .72, 1)]
            width = (.022 if j != 1 else .051)*length
            leaf(LEAF, color, profile, [width*.41, width, width*.71, .00073], radial(a+pi/2, 1, 0), .85)
        if j == 0:
            for i in range(4):
                a = i*2.4
                end = radial(a, .24, 1.12+.45*rnd())
                col = random.choice((0xbf9f61, 0x93783a, 0xe5cb90))
                tube(STEM, 0x8d853c, [radial(a, .072, -.1), end*.57, end], [.009, .007, .0044], 4, [0, .32, .89])
                tube(STEM, col, [end*.88, end*.92, end, end+UP*.038], [.003, .017, .013, .0008], 5, [.7, .735, .89, .91])
        if j == 1:
            for i in range(2):
                end = radial(i*2.4, .21, .61+i*.214)
                tube(STEM, 0x749440, [(0, -.06, 0), end], .008, 5, [0, .57])
                for k in range(6):
                    a = k*pi/3
                    profile = [end, end+radial(a, .052, .048), end+radial(a, .091, .046+.042*(k%2)),
                               end+radial(a, .123-.041*(k%2), -.028+.163*(k%2))]
                    leaf(PETAL, 0xffcd37 if k%2 else 0xffe271, profile, [.006, .022, .036, .005],
                         radial(a+pi/2, 1, 0), .04, base=.57)

    # Slit lily pads lift very slightly at the edge. A single off-centre bloom
    # can be instantiated more sparingly than the ordinary leaves.
    module('pads', '水面 · 睡莲叶', (0, 0, 2), .148)
    for i in range(8):
        a, r = i*2.39996, .157+.092*rnd()
        p = radial(a, .239*sqrt(i), .005+.0025*i)
        pts = [p]
        for j in range(16):
            b = a+j*.3942
            edge = r*(1.+.086*cos(b*4.5+a))
            delta = .013*(.056+cos(a*3+b*4)*.28+sin(b))
            pts.append(p+radial(b, edge, .019+delta))
        faces = [(0, j+2, j+1) for j in range(15)]
        mesh(PAD, random.choice((0x478046, 0x649034, 0x547a2c, 0x82974a)), pts, faces, smooth=True)
    module('bloom', '水面 · 初绽睡莲', (1.89, 0, 2), .094)
    tube(PAD, 0x63904b, [(0, -.11, 0), (0, .078, 0)], [.012, .015], 6)
    for i in range(20):
        a = 2.39996*i
        r = .129-.0039*i
        y = .036+.0038*i
        profile = [V((0, .055, 0)), radial(a, r*.43, .047+.31*y),
                   radial(a, r*.814, .056+.674*y), radial(a, r, .071+y)]
        col = [0xde86a3, 0xf7bbca, 0xffdfe2, 0xffeee3][i//5]
        leaf(PETAL, col, profile, [.008, .03, .028, .001], radial(a+pi/2, 1, 0), 0, .24)
    for k in range(7):
        tip = radial(k*2.4, .025, .133+.006*rnd())
        tube(PETAL, 0xf5b628, [(0, .068, 0), tip], [.009, .006], 4)

    for variant in range(3):
        module('rock'+str(variant), '湖石 · '+('扁岩', '砾石', '苔石')[variant], (3.3+2.15*variant, 0, 2), .27)
        count = 9+variant
        pts, faces = [], []
        rim = [(.671+.254*rnd(), .092*rnd()-.046, .093*rnd()-.047) for _ in range(count)]
        # Eroded sedimentary rock with an inclined top and an undercut.
        for j, (h, span) in enumerate([(-.54, .65), (-.247, .952), (.099, 1.), (.419, .886), (.542, .528)]):
            for k, (r, turn, y) in enumerate(rim):
                a = k*tau/count+turn+.071*sin(j+.567*k)
                x = r*cos(a)*span+.27*h
                z = r*sin(a)*span*.775+.097*h
                pts.append((x, h+y+.127*x-.08*z+.035*rnd(), z))
                if j:
                    m = count*(j-1)
                    u, v = m+k, m+(k+1)%count
                    faces += [(u, u+count, v+count), (u, v+count, v)]
        faces += [tuple(range(count)), tuple(reversed(range(4*count, 5*count)))]
        mesh(SOIL, [0x888277, 0x9f9280, 0x777a67][variant], pts, faces, .028, 1, desc='水蚀面')


def shore_proxies():
    # Small distant models retain the outline and colour. Only the near model
    # needs the fluted leaf vein or the bevel on each fracture of a rock.
    for j, name in enumerate(['rush', 'iris', 'sedge']):
        module(name+'Low', '远景 · '+['灯心草', '黄菖蒲', '苔草'][j], (0+j*1.8, 0, 4), .1)
        for i in range(11):
            a = i*2.39996
            r = .336*sqrt(rnd())
            h = [1.16, .72, .443][j]*(.78+.39*rnd())*(1.-.49*r)
            p = radial(a, r*.65, -.065)
            w = radial(a+pi*.5, .041 if j!=1 else .069, 0)
            v = p+radial(a, .111, .616*h)
            end = p+radial(a, .136+r*.98, h)
            mesh(LEAF, random.choice((0x738c3b, 0x8a9d41, 0x617d32)), [p-w, p+w, v-w, v+w, end],
                 [(0, 2, 3, 1), (2, 4, 3)], wind=[0, 0, .37, .37, .85])
        if j == 1:
            tube(PETAL, 0xffd44e, [(.19, .71, 0), (.21, .903, 0)], [.017, .089], 4, [.49, .57])
    for j in range(3):
        module('rock'+str(j)+'Low', '远景 · 湖石 '+str(j+1), (3.3+2.15*j, 0, 4), .23)
        pts, faces = [], []
        for k in range(6):
            a = k*tau/6
            x, z = (.764+.195*rnd())*cos(a), (.531+.157*rnd())*sin(a)
            pts += [(x-.061, -.483, z), (.89*x+.1, .372+.096*x+.042*rnd(), z*.85)]
            i = k*2
            faces.append((i, i+1, (i+3)%12, (i+2)%12))
            faces.append(((i+3)%12, i+1, 12))
        pts.append((.123, .54, 0))
        mesh(SOIL, [0x888277, 0x9f9280, 0x777a67][j], pts, faces)



def library():
    ash, pale, granite = 0xababa3, 0xdfdcd1, 0x928d82
    bronze, brass, iron, silver = 0x72563b, 0xbe9d65, 0x343b3c, 0xabb3af
    led = 0xffda93

    module('entrance', '图书馆 · 双扇地弹门与隔尘栅', (0, 0, 8))
    for s in (-1, 1):
        # Folded channel and inner weather strip stay clear of the recessed
        # reflection plane. Handles are returned at both ends.
        x = s*1.343
        box(IRON, iron, x, 1.49, 0, .098, 3., .128, .007)
        box(BRONZE, brass, x+.043*s, 1.49, .073, .012, 2.95, .021, .004, 1)
        box(IRON, 0x232a2d, s*.038, 1.479, .004, .063, 2.953, .119, .005)
        box(IRON, silver, s*.688, .147, .041, 1.212, .222, .089, .007)
        box(IRON, iron, s*.682, .282, .033, 1.228, .019, .078)
        for y in (.302, 2.714):
            box(IRON, 0x7c8184, x-s*.1, y, .034, .242, .147, .097, .009)
            for a in (-1, 1):
                tube(IRON, iron, [(x-s*.111+a*.052, y, .079), (x-s*.111+a*.052, y, .092)], .012, 6)
        u = .16*s
        tube(IRON, 0xd4c6ac, [(u, .887, .056), (u, .887, .191), (u, .917, .227),
                              (u, 1.998, .227), (u, 2.028, .191), (u, 2.028, .054)], .027, 10)
        for y in (.896, 2.02):
            tube(BRONZE, brass, [(u, y, .038), (u, y, .107)], .047, 10)
        for y in (1.063, 1.848):
            ring(BRONZE, bronze, u, y, .227, .027, .005, 12, 4)
        # Frosted safety dots instead of adding invented lettering.
        for j in range(11):
            box(IRON, 0xd3d6cb, s*(.155+.106*j), 1.373, -.006, .052, .032, .022)
    box(IRON, iron, 0, 3.03, .018, 2.873, .143, .178, .012)
    box(BRONZE, bronze, 0, 3.088, .131, 2.844, .053, .069, .005)
    box(LIGHT, 0xffecb7, 0, 2.957, .119, 2.537, .026, .027, .006)
    box(IRON, 0x353433, 0, .014, 1.196, 3.39, .033, 2.12, .014)
    for j in range(20):
        box(IRON, 0x6d6f69, 0, .035, .216+j*.102, 3.317, .016, .038, .004, 1)
    for s in (-1, 1):
        box(BRONZE, 0xa08d62, s*1.667, .037, 1.188, .031, .022, 2.086, .004, 1)

    module('pier', '图书馆 · 门廊双石肋与壁灯', (5.15, 0, 8), .54)
    # An element in each of the four gaps, in front of existing paired stones.
    box(IRON, 0x353432, 0, 3.296, -.139, .211, 6.632, .121, .015)
    for z, y, h, w, d, c in [
        (.052, .133, .241, 1.225, .353, granite),
        (.07, .276, .052, 1.266, .394, ash),
        (.029, .351, .072, 1.209, .178, pale),
        (.017, 6.075, .047, 1.183, .165, ash),
        (.041, 6.238, .263, 1.224, .223, pale),
        (.065, 6.42, .103, 1.296, .321, 0xc7bfaf),
        (.11, 6.562, .15, 1.336, .441, 0xdbd7ca),
    ]:
        for side in (-1, 1):
            box(STONE, c, .69*side, y, z, w, h, d, .012, 2)
    for side in (-1, 1):
        x = side*.69
        for i in range(5):
            box(STONE, tint(pale, 1.+.017*((2*i+1)%3-1)), x, .96+i*1.133, .026, 1.147, 1.119, .079, .009, 1)
            if i < 4:
                box(STONE, 0x706e63, x, 1.527+i*1.133, .029, 1.142, .012, .036)
        for k in (-1, 1):
            box(STONE, 0xc1bba9, x+k*.554, 3.216, .072, .029, 5.64, .037, .006)
        box(BRONZE, 0x9c835e, side*.086, 3.246, -.021, .026, 6.347, .069, .009)
    # The anchor, opaque collar and narrow housing catch the light even
    # with the lamp off. Its centre coincides with the wall wash in GLSL.
    box(IRON, iron, 0, 1.811, .073, .281, 1.365, .197, .021)
    box(BRONZE, bronze, 0, 1.808, .183, .245, 1.332, .09, .017)
    box(LIGHT, 0xffdfaa, 0, 1.815, .231, .191, 1.071, .094, .029)
    for sign in (-1, 1):
        box(BRONZE, brass, sign*.094, 1.819, .289, .021, 1.133, .026, .006)
        box(BRONZE, 0x705b42, 0, 1.816+sign*.556, .218, .29, .089, .206, .018)
        box(BRONZE, brass, 0, 1.816+sign*.591, .248, .302, .018, .194, .005)
    box(BRONZE, 0xab8a55, 0, 1.816, .283, .017, 1.076, .024, .004)

    module('cornice', '图书馆 · 南立面双肋檐托', (9.41, 0, 8), .59)
    for s in (-1, 1):
        x = .704*s
        for y, h, w, d, c in [(.028, .056, 1.096, .16, 0x988e7c), (.178, .223, 1.21, .244, pale),
                               (.326, .056, 1.277, .298, ash), (.447, .138, 1.339, .418, pale)]:
            box(STONE, c, x, y, .024, w, h, d, .013, 1)
        box(IRON, 0x595750, x, -.049, .028, .837, .071, .143, .009)
        box(LIGHT, led, x, -.086, .047, .713, .033, .146, .006)
        for k in (-1, 1):
            box(STONE, 0xe3e0d8, x+k*.539, -4.93, -.019, .04, 9.84, .075, .01, 1)
    box(IRON, 0x545149, 0, -4.91, -.139, .18, 9.874, .12, .006)
    box(BRONZE, 0x90744b, 0, -4.91, -.071, .037, 9.823, .044, .005)

    module('basePier', '图书馆 · 石肋柱础和护角', (13.09, 0, 8))
    for s in (-1, 1):
        x = s*.704
        for y, h, w, d, c in [(.229, .46, 1.224, .345, granite), (.522, .109, 1.256, .384, ash),
                               (.617, .065, 1.198, .238, pale)]:
            box(STONE, c, x, y, .03, w, h, d, .019, 1)
        for k in (-1, 1):
            box(STONE, 0xe3e0d8, x+k*.539, 7.035, -.019, .042, 12.82, .075, .009, 1)
        for j in range(1, 7):
            y = j*1.942
            box(STONE, 0x908778, x, y, -.011, 1.076, .023, .041)
            box(STONE, pale, x, y+.028, .003, 1.073, .019, .038)
    box(IRON, iron, 0, 6.67, -.142, .18, 13.49, .135)
    box(BRONZE, 0x947951, 0, 6.67, -.053, .037, 13.48, .059)

    module('nosing', '图书馆 · 磨石踏面与防滑槽', (0, 0, 12))
    # A single tread, extended to 21.94 or 34.82 m by the instance matrix.
    box(STONE, 0xc1bdb3, 0, -.017, -.026, 1., .047, .111, .009)
    box(STONE, 0x807b6d, 0, -.051, .013, .999, .021, .033, .005)
    box(IRON, 0x969387, 0, .009, -.051, .998, .008, .014)
    for s in (-1, 1):
        box(STONE, 0x8c8980, s*.221, .006, -.098, .433, .014, .024)

    module('cheek', '图书馆 · 台阶边墙压顶', (4.76, 0, 13))
    box(STONE, 0xaba89e, 0, -.055, 0, 3.174, .099, 5.158, .017)
    box(STONE, 0xe1ded3, 0, .059, 0, 3.239, .138, 5.185, .021)
    for s in (-1, 1):
        box(STONE, 0xbebbb1, s*1.543, .117, 0, .068, .051, 5.142, .011)
        for z in (-1.26, 1.26):
            box(STONE, 0xc9c6bd, s*.76, .134, z, 1.502, .024, 2.496, .008)
    for s in (-1, 1):
        box(BRONZE, bronze, s*.78, -.076, 2.596, 1.498, .072, .047, .008)
        box(LIGHT, led, s*.78, -.084, 2.621, 1.309, .021, .023, .003)

    module('drain', '图书馆 · 雨水沟篦子', (8, 0, 12))
    box(IRON, 0x2a2d2d, 0, 0, 0, 1.433, .012, .179)
    for z in (-.088, .088):
        box(IRON, silver, 0, .005, z, 1.429, .014, .012)
    for j in range(32):
        box(IRON, 0x827d74, (j-15.5)*.0442, .004, 0, .028, .015, .16)
    for x in (-.706, .706):
        box(IRON, 0x797b73, x, .006, 0, .012, .02, .17)


    module('rainLip', '图书馆 · 雨篷泛水与檐底', (11, 0, 12))
    box(STONE, pale, 0, .548, .044, 1.479, .751, .079, .014, 1)
    for y, d, h, col in [(.034, .13, .057, 0x847e71), (.122, .197, .089, 0xb1a38d),
                          (.956, .119, .082, 0xc2bba8), (1.055, .198, .133, 0xd9d9cf)]:
        box(STONE, col, 0, y, .057, 1.498, h, d, .012, 1)
    box(IRON, 0x7e7562, 0, .138, .172, 1.487, .031, .033)
    box(BRONZE, brass, 0, .897, .101, 1.471, .021, .015)
    for s in (-1, 1):
        x = s*.374
        box(IRON, 0x6d6455, x, -.057, -3.961, .068, .155, 7.811, .011, 1)
        for z in (-1.461, -6.736):
            box(BRONZE, brass, x, -.143, z, .171, .038, .213, .007, 1)

    module('plaqueRim', '图书馆 · 铜匾侧扣与绞边', (15.06, 0, 12))
    # An outer corner fixing. Neither plate nor brush strokes are replaced.
    box(BRONZE, 0x77583c, 0, 0, -.054, .133, 2.293, .201, .024)
    for s in (-1, 1):
        box(BRONZE, brass, .041*s, 0, .052, .021, 2.263, .018, .006)
        for y in (.932, 1.065):
            tube(BRONZE, 0xd0a971, [(0, s*y, .04), (0, s*y, .067)], .029, 12)
    for y in (-.778, .778):
        box(BRONZE, bronze, 0, y, -.314, .238, .091, .391, .012)



def court():
    gunmetal, brass, zinc = 0x393e3c, 0xb99559, 0x818886
    module('bench', '月牙湾 · 长凳木料与钢架', (0, 0, 17), .23)
    # The original seat markers and physical surface remain available.
    # End grain, rolled edges and screw heads fit just outside that envelope.
    for i in range(5):
        z = .105*i-.21
        col = [0x9e613c, 0xb26f44, 0x935532, 0xa6633a, 0x9e603e][i]
        box(WOOD, col, 0, .475, z, 2.316, .069, .094, .008, 2)
        for k in (-1, 1):
            tube(IRON, zinc, [(.87*k, .503, z), (.87*k, .515, z)], .012, 8)
    for i in range(3):
        y = .647+.11*i
        box(WOOD, 0x985933 if i%2 else 0xaa6a41, 0, y, -.196, 2.316, .10, .075, .009)
        for k in (-1, 1):
            tube(IRON, 0x826d52, [(.87*k, y, -.163), (.87*k, y, -.148)], .013, 8)
    for k in (-1, 1):
        x = k*.871
        box(IRON, gunmetal, x, .042, 0, .174, .08, .58, .011)
        box(IRON, 0x4e5247, x, .357, 0, .135, .077, .588, .012)
        for s in (-1, 1):
            tube(IRON, 0xb6b09c, [(x+.044*s, .079, .187), (x+.044*s, .096, .187)], .014, 6)
        tube(IRON, 0x3d4c4c, [(x, .396, -.248), (x, .858, -.262), (x, .947, -.234)], .036, 8)
        box(BRONZE, brass, x, .943, -.229, .104, .027, .081, .007)
    tube(IRON, gunmetal, [(-.883, .259, -.014), (.883, .259, -.014)], .043, 8)

    module('well', '月牙湾 · 水下灯套环', (2, 0, 17), .117)
    ring(BRONZE, brass, 0, .008, 0, .112, .011, 20, 5)
    ring(IRON, 0x39302b, 0, .009, 0, .086, .005, 20, 4)
    for i in range(4):
        p = radial(i*pi*.5+.41, .101, .006)
        tube(IRON, 0x969589, [p, p+UP*.011], .006, 6)

    module('nozzle', '月牙湾 · 黄铜喷头与格栅', (2.64, 0, 17), .12)
    ring(BRONZE, 0xc19c59, 0, .017, 0, .081, .008, 14, 5)
    ring(IRON, 0x8f8974, 0, .047, 0, .031, .005, 12, 4)
    for i in range(6):
        p = radial(i*tau/6, .032, .023)
        tube(BRONZE, 0x8c653f, [p, p*2.48-UP*.032], .0035, 4)

    module('postCap', '九曲桥 · 望柱斜角压顶', (3.8, 0, 17), .182)
    # The foot of this module is at the walking surface, not the lake.
    for y, h, w, c, r in [(.128, .058, .445, 0xb2a999, .009),
                            (.322, .061, .426, 0xd6ceb9, .012),
                            (.368, .038, .357, 0x978974, .007),
                            (1.072, .049, .356, 0xc1b49e, .009),
                            (1.173, .038, .383, 0xc2b79f, .008),
                            (1.218, .061, .433, 0xece2d5, .016),
                            (1.254, .031, .351, 0xd2c9b8, .01)]:
        box(STONE, c, 0, y, 0, w, h, w, r, 1)
    for y in (.351, 1.101):
        box(BRONZE, 0x92724a, 0, y, 0, .401, .014, .401, .004, 1)

    module('lantern', '九曲桥 · 灯笼压圈与竖棂', (4.8, 0, 17), .16)
    for i in range(8):
        a = tau*i/8+pi/8
        p = radial(a, .131, -.042)
        tube(BRONZE, 0x6d4e33, [p, p+UP*.183], .009, 5)
        tube(BRONZE, brass, [radial(a, .191, .154), radial(a, .053, .253)], .006, 4)
    for h, r in [(-.053, .158), (.136, .156), (.151, .201), (.277, .049)]:
        ring(BRONZE, brass, 0, h, 0, r, .0065, 8, 5)
    tube(BRONZE, 0xb59253, [(0, .284, 0), (0, .317, 0), (0, .333, 0)], [.039, .036, .016], 10)


def pavilion():
    # Coordinates are measured from the centre of the existing octagon.
    # One wedge repeats eight times. The smaller opening at the apex is clear.
    wood, dark, bronze, alloy = 0xad6337, 0x573629, 0x875a32, 0xc7945a
    module('caisson', '至善亭 · 藻井八分之一与榫头', (0, 0, 23), .44)
    rows = [(3.68, 9.365), (2.78, 10.10), (2.439, 10.378), (2.107, 10.654),
            (1.772, 10.926), (1.436, 11.203), (.616, 11.813)]
    c, s = cos(pi/8), sin(pi/8)
    # Upper and lower mouldings along each existing bronze joint.
    for i, (r, h) in enumerate(rows):
        k = .6 if i == 6 else 1
        x, y, w = r*c, h-9.2, 2*r*s
        box(WOOD, wood, x+.026*k, y-.045, 0, .142*k, .112*k, w-.009, .009, 2, desc='井枋')
        box(WOOD, dark, x+.015*k, y-.107*k, 0, .103*k, .038*k, w-.022, .006, 1)
        box(BRONZE, alloy, x-.034*k, y-.12*k, 0, .042*k, .016*k, w-.058, .003, 1)
        for j in [-1, 1]:
            box(WOOD, dark, x+.022, y-.125*k, j*w*.29, .218*k, .082*k, .092*k, .008, 1, desc='短托')
            box(BRONZE, bronze, x+.053, y-.167*k, j*w*.29, .079*k, .018*k, .074*k, .004, 1)
        if i == 6:
            continue
        r1, h1 = rows[i+1]
        for t in (-1, 0):
            a, b = V((x, y-.069, r*s*t)), V((r1*c, h1-9.269, r1*s*t))
            u = (b-a).normalized()
            across = UP.cross(u).normalized()
            normal = u.cross(across).normalized()
            width = .054 if t else .038
            pts = [pos + width*across*sign + normal*rise
                   for pos in [a, b] for rise in [-.045, .066] for sign in [-1, 1]]
            faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 4, 6, 2),
                     (1, 3, 7, 5), (0, 1, 5, 4), (2, 6, 7, 3)]
            mesh(WOOD, 0x814329 if t else wood, pts, faces, .008, 1, desc='斜向木肋')
            tube(BRONZE, alloy, [a-normal*.047, b-normal*.047], .009, 5)
    module('skylight', '至善亭 · 天光口与接缝', (6, 0, 23), .19)
    for r, y, thick, material, col in [(.438, .086, .033, BRONZE, bronze), (.471, .041, .027, WOOD, dark),
                                        (.472, .008, .008, BRONZE, alloy), (.552, -.046, .023, WOOD, wood)]:
        tube(material, col, [radial(pi/8+j*pi/4, r, y) for j in range(8)], thick, 8, closed=True)
    for j in range(8):
        a = pi/8+j*pi/4
        tube(BRONZE, bronze, [radial(a, .431, .13), radial(a, .435, .549)], .017, 6)
        tube(BRONZE, alloy, [radial(a, .471, .042), radial(a, .594, -.072)], .017, 6)
    # The existing uplight is tucked inside the exterior pier. A small
    # casing and egg-crate baffles give it a readable profile at eye level.
    module('wash', '至善亭 · 柱脚洗墙灯防眩格栅', (8, 0, 23), .11)
    box(IRON, 0x454347, 0, 0, .024, 1.176, .222, .192, .016)
    box(BRONZE, bronze, 0, .089, .107, 1.15, .042, .064, .007)
    box(LIGHT, 0xffda92, 0, .122, .074, 1.01, .022, .071, .008)
    for j in range(-8, 9):
        box(IRON, 0x333234, j*.065, .132, .078, .013, .034, .117, .003, 1)
    for j in [-1, 1]:
        box(IRON, 0x302f2f, j*.573, .022, .036, .059, .239, .204, .008)
        tube(BRONZE, alloy, [(j*.575, .034, .132), (j*.575, .034, .146)], .016, 6)
    module('inscribedBase', '至善亭 · 题石压边与台座', (13, 0, 23), .21)
    box(STONE, 0x877f76, 0, .019, 0, 4.489, .082, 2.954, .018, 3, desc='浅台座')
    box(STONE, 0x5d5854, 0, .065, 0, 4.411, .034, 2.906, .006, 1, desc='嵌缝')
    # No raised frame on the inscribed face. A recessed joint at its foot only.
    for j in (-1, 1):
        box(STONE, 0xa6a19a, j*2.237, .059, .22, .076, .097, 2.52, .013, 2)
    module('hallSill', '至善亭 · 内侧石柱收脚', (17, 0, 23), .21)
    for side in (0, 1):
        for y, h, t, col in [(.051, .103, .209, 0x9c9384), (.142, .078, .159, 0xbfb6a7),
                             (.21, .066, .121, 0xb7a996), (.273, .061, .107, 0xd7cfbe)]:
            box(STONE, col, .015 if side else 1.094, y, 1.094 if side else .015,
                t if side else 2.212, h, 2.212 if side else t, .011, 2, desc='石柱下缘')
        box(BRONZE, bronze, .012 if side else 1.094, .315, 1.094 if side else .012,
            .092 if side else 2.21, .027, 2.21 if side else .092, .004, 1)


def promenade():
    # Two halves of a cast grate. Each rib terminates outside the root opening.
    module('grate', '月牙湾 · 树池篦板和角码', (7, 0, 17), .153)
    iron, edge = 0x55514a, 0x847564
    for i in range(4):
        a = i*pi/2
        box(IRON, edge, .846*sin(a), 0, .846*cos(a), 1.686, .029, .054, .007, 2, angle=a)
        box(IRON, iron, .344*sin(a), 0, .344*cos(a), .697, .026, .039, .005, 1, angle=a)
        for j in range(-10, 11):
            k = j*.078
            # Long outer ribs parallel on each half, stagger at the corners.
            end = max(.363, abs(k)+.006)
            z = (end+.821)*.5
            box(IRON, iron, z*sin(a)+k*cos(a), -.002, z*cos(a)-k*sin(a), .039, .023, .821-end,
                .004, 1, angle=a)
        x, z = .78*(cos(a)+sin(a)), .78*(cos(a)-sin(a))
        box(BRONZE, edge, x, .006, z, .116, .021, .116, .006, 1)
        tube(IRON, 0x343432, [(x, .012, z), (x, .023, z)], .024, 6)


def vertex_bake(group, radius):
    # Vertices are split on true hard edges, yet stay shared across curved
    # fillets. Evaluate without the workbench translation of the parent.
    dep = bpy.context.evaluated_depsgraph_get()
    points, polys, indices, rows, index = [], [], [], [], {}
    for obj in group.objects:
        if obj.type != 'MESH':
            continue
        evaluated = obj.evaluated_get(dep)
        data = evaluated.to_mesh()
        data.calc_loop_triangles()
        start = len(points)
        points += [obj.matrix_local @ v.co for v in data.vertices]
        normals = data.corner_normals
        normal_matrix = obj.matrix_local.to_3x3().inverted().transposed()
        bend = data.attributes.get('flex')
        for tri in data.loop_triangles:
            m = data.materials[tri.material_index]
            polys.append([start+i for i in tri.vertices])
            for i in tri.loops:
                u = data.loops[i].vertex_index
                n = (normal_matrix @ normals[i].vector).normalized()
                key = start+u, tuple(round(t, 4) for t in n), m['ink']
                if key not in index:
                    index[key] = len(rows)
                    rows.append((points[start+u], n, m['ink'], m['kind'], bend.data[u].value if bend else 0.))
                indices.append(index[key])
        evaluated.to_mesh_clear()

    assert 0 < len(rows) < 65536
    tree = BVHTree.FromPolygons(points, polys, all_triangles=True)
    rays = []
    samples = args.samples
    for i in range(samples):
        r, a = sqrt((i+.5)/samples), 2.3999632297*i
        rays.append((r*cos(a), r*sin(a), sqrt(1.-r*r)))
    lo = [min(p[k] for p in points) for k in range(3)]
    hi = [max(p[k] for p in points) for k in range(3)]
    def game(v):
        return v[0], v[2], -v[1]
    bias = [lo[0], lo[2], -hi[1]]
    scale = [max(1e-7, (b-a)/65535) for a, b in zip([lo[0], lo[2], lo[1]], [hi[0], hi[2], hi[1]])]
    positions, normals, colors, masks = bytearray(), bytearray(), bytearray(), bytearray()
    for p, n, col, role, wind in rows:
        t = n.orthogonal().normalized()
        b = n.cross(t)
        shade = 0.
        if role != LIGHT:
            origin = p+n*.0016
            for x, y, z in rays:
                hit = tree.ray_cast(origin, t*x+b*y+n*z, radius)[3]
                if hit is not None:
                    shade += 1.-(hit/radius)**.61
        visibility = 1.-.724*min(1., shade/max(1, samples))
        # sRGB bytes preserve dark joint colours better than linear bytes.
        positions += struct.pack('<3H', *(max(0, min(65535, round((q-v)/s))) for q, v, s in zip(game(p), bias, scale)))
        normals += struct.pack('<3b', *(round(k*127) for k in game(n)))
        colors += bytes(round(c*visibility**.45) for c in rgb(col))
        masks += bytes([role, round(min(1., max(0., wind))*255)])
    header = [len(rows), len(indices), [round(n, 7) for n in bias], scale]
    return header, b''.join([positions, normals, colors, masks, struct.pack('<%dH'%len(indices), *indices)])


def export():
    bpy.context.view_layer.update()
    chunks, meta = [], {}
    for name, (objects, radius) in modules.items():
        header, buffer = vertex_bake(objects, radius)
        meta[name] = header
        chunks.append(buffer)
        print('%-18s %6d verts %6d tris' % (name, header[0], header[1]//3), flush=True)
    meta_bytes = json.dumps(meta, separators=(',', ':')).encode('utf-8')
    meta_bytes += b' '*(-len(meta_bytes) % 4)
    payload = struct.pack('<I', len(meta_bytes))+meta_bytes+b''.join(chunks)
    args.asset.parent.mkdir(parents=True, exist_ok=True)
    args.asset.write_bytes(gzip.compress(payload, compresslevel=9, mtime=0))
    print('Bytes', args.asset.stat().st_size)
    if args.blend:
        args.blend.parent.mkdir(parents=True, exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()), compress=True)


flora()
shore_proxies()
library()
court()
pavilion()
promenade()
export()
