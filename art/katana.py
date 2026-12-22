"""Models the katana on the landing page and renders its turn, one picture per frame.

    pip install bpy pillow
    python art/katana.py            # the 22 frames the site uses, about 4 minutes on 4 cores
    python art/katana.py 35         # just the frames you name

The frames go to public/landing/katana as WebP with a clear background.
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image

FRAMES = 36
OUT = Path(__file__).parent.parent / "public" / "landing" / "katana"

BLADE_LENGTH = 7.2
BLADE_HEIGHT = 0.30
BLADE_THICKNESS = 0.042
TIP_LENGTH = 0.46
MIDDLE = 2.4  # The sword turns around this point of its length.

# How far each corner of the blade's cross-section is from the edge: 0 at the edge, 1 at the spine.
# The temper line follows it, so it stays along the blade whatever the shape does.
FROM_EDGE = [1, 0.95, 0.72, 0.36, 0, 0.36, 0.72, 0.95]


def material(name, color, metallic, roughness):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    shader = made.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return made


def tempered_steel():
    """Polished steel with a pale, wavy temper line along the edge."""
    made = material("steel", (0.62, 0.64, 0.68), 1, 0.16)
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader = nodes["Principled BSDF"]

    from_edge = nodes.new("ShaderNodeAttribute")
    from_edge.attribute_name = "from_edge"
    place = nodes.new("ShaderNodeTexCoord")
    along = nodes.new("ShaderNodeMapping")
    along.inputs["Scale"].default_value = (1, 0, 0)
    waves = nodes.new("ShaderNodeTexNoise")
    waves.inputs["Scale"].default_value = 2.6
    waves.inputs["Detail"].default_value = 3
    height = nodes.new("ShaderNodeMath")
    height.operation = "MULTIPLY_ADD"
    height.inputs[1].default_value = 0.55
    links.new(place.outputs["Object"], along.inputs[0])
    links.new(along.outputs[0], waves.inputs["Vector"])
    links.new(waves.outputs[0], height.inputs[0])
    links.new(from_edge.outputs["Fac"], height.inputs[2])

    color = nodes.new("ShaderNodeValToRGB")
    pale, dark = color.color_ramp.elements
    pale.position, pale.color = 0.60, (0.9, 0.92, 0.96, 1)
    dark.position, dark.color = 0.66, (0.36, 0.37, 0.41, 1)
    links.new(height.outputs[0], color.inputs[0])
    links.new(color.outputs[0], shader.inputs["Base Color"])

    roughness = nodes.new("ShaderNodeMapRange")
    for socket, value in zip(range(1, 5), (0.60, 0.66, 0.42, 0.17)):
        roughness.inputs[socket].default_value = value
    links.new(height.outputs[0], roughness.inputs[0])
    links.new(roughness.outputs[0], shader.inputs["Roughness"])
    return made


def curve(x):
    """How far the blade bends up at this point."""
    return 0.01155 * x**2 if x > 0 else 0


def rounded(angle, power=2.6):
    """The radius of a rounded rectangle at an angle."""
    return (abs(math.cos(angle)) ** power + abs(math.sin(angle)) ** power) ** (-1 / power)


def tube_faces(rings, corners):
    return [
        (ring * corners + a, ring * corners + b, (ring + 1) * corners + b, (ring + 1) * corners + a)
        for ring in range(rings - 1)
        for a, b in ((corner, (corner + 1) % corners) for corner in range(corners))
    ]


def add(name, points, faces, look, sword):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(look)
    made = bpy.data.objects.new(name, mesh)
    made.parent = sword
    bpy.context.scene.collection.objects.link(made)
    return made


def add_blade(sword):
    def section(x, height, thickness):
        spine, ridge = curve(x) + height * 0.5, curve(x) + height * 0.22
        bevel, edge = curve(x) - height * 0.14, curve(x) - height * 0.5
        side = [(spine - 0.012, 0.62), (ridge, 1), (bevel, 0.66)]
        return [
            (x, spine + 0.012, 0),
            *((x, y, thickness * z) for y, z in side),
            (x, edge, 0),
            *((x, y, -thickness * z) for y, z in reversed(side)),
        ]

    points = []
    for i in range(261):
        part = i / 260
        points += section(BLADE_LENGTH * part, BLADE_HEIGHT * (1 - 0.18 * part), BLADE_THICKNESS * (1 - 0.2 * part))
    for i in range(1, 27):  # The tip sweeps from the edge up to the spine.
        part = i / 26
        x = BLADE_LENGTH + part * TIP_LENGTH
        spine = curve(x) + BLADE_HEIGHT * 0.82 * 0.5
        shrink = 1 - part**1.9
        points += [
            (px, spine - (spine - y) * shrink, z)
            for px, y, z in section(x, BLADE_HEIGHT * 0.82, BLADE_THICKNESS * 0.8 * (1 - part * 0.9))
        ]

    rings = len(points) // 8
    blade = add("blade", points, [*tube_faces(rings, 8), tuple(range(len(points) - 8, len(points)))], tempered_steel(), sword)
    from_edge = blade.data.attributes.new("from_edge", "FLOAT", "POINT")
    for i, value in enumerate(from_edge.data):
        value.value = FROM_EDGE[i % 8]


def add_sleeve(name, start, end, height, depth, look, sword, steps=2, corners=48, power=2.6, size=lambda part: 1):
    """A rounded piece around the sword: the collar, the guard and the parts of the grip."""
    points = []
    for step in range(steps + 1):
        part = step / steps
        x = start + (end - start) * part
        for corner in range(corners):
            angle = 2 * math.pi * corner / corners
            reach = rounded(angle, power) * size(part)
            points.append((x, curve(x) + height * reach * math.cos(angle), depth * reach * math.sin(angle)))
    last = steps * corners
    ends = [tuple(range(corners - 1, -1, -1)), tuple(range(last, last + corners))]
    made = add(name, points, tube_faces(steps + 1, corners) + ends, look, sword)
    bevel = made.modifiers.new("bevel", "BEVEL")
    bevel.width, bevel.segments, bevel.limit_method = 0.012, 3, "ANGLE"
    return made


def add_guard(look, sword):
    guard = add_sleeve("guard", -0.12, -0.03, 0.47, 0.44, look, sword, corners=96, power=2.9)
    for i in range(4):
        angle = math.pi / 4 + i * math.pi / 2
        bpy.ops.mesh.primitive_cylinder_add(
            radius=0.105, depth=1, vertices=48, rotation=(0, math.pi / 2, 0),
            location=(-0.075, 0.29 * math.cos(angle), 0.27 * math.sin(angle)),
        )
        hole = bpy.context.object
        hole.hide_render = True
        hole.parent = sword
        cut = guard.modifiers.new("hole", "BOOLEAN")
        cut.object, cut.operation, cut.solver = hole, "DIFFERENCE", "EXACT"
        guard.modifiers.move(len(guard.modifiers) - 1, 0)


def add_wrap(way, start_angle, lift, look, sword):
    """One ribbon around the grip. Four of them cross and leave diamonds between them."""
    turns, steps, width = 5, 900, 0.112
    points = []
    for step in range(steps + 1):
        part = step / steps
        angle = way * part * turns * 2 * math.pi + start_angle
        puff = 0.012 * math.cos(2 * angle) * way
        for across, rise in ((-0.5, 0), (-0.25, 0.016), (0.25, 0.016), (0.5, 0)):
            out = lift + rise + puff
            points.append((
                -2.36 + part * 2 + across * width,
                (0.163 + out) * rounded(angle) * math.cos(angle),
                (0.117 + out) * rounded(angle) * math.sin(angle),
            ))
    faces = [(i, i + 1, i + 5, i + 4) for step in range(steps) for i in range(step * 4, step * 4 + 3)]
    wrap = add("wrap", points, faces, look, sword)
    wrap.data.shade_smooth()
    thick = wrap.modifiers.new("thick", "SOLIDIFY")
    thick.thickness, thick.offset = 0.014, 1


def add_light(place, size, energy, color=(1, 1, 1)):
    light = bpy.data.lights.new("light", "AREA")
    light.shape, light.energy, light.color = "RECTANGLE", energy, color
    light.size, light.size_y = size
    made = bpy.data.objects.new("light", light)
    made.location = place
    made.rotation_euler = (Vector((2, 0, 0)) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(made)


def build():
    """Makes the scene and returns what turns the sword."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    pivot = bpy.data.objects.new("pivot", None)
    pivot.location = (MIDDLE, 0, 0)
    sword = bpy.data.objects.new("sword", None)
    sword.parent, sword.location = pivot, (-MIDDLE, -0.1, 0)
    for made in (pivot, sword):
        scene.collection.objects.link(made)

    black = material("black", (0.018, 0.018, 0.022), 1, 0.33)
    gold = material("gold", (0.75, 0.42, 0.12), 1, 0.3)
    red = material("red", (0.50, 0.006, 0.003), 0, 0.85)
    skin = material("skin", (0.62, 0.58, 0.5), 0, 0.8)

    add_blade(sword)
    add_sleeve("collar", -0.02, 0.30, 0.175, 0.062, gold, sword)
    add_guard(black, sword)
    add_sleeve("back washer", -0.16, -0.12, 0.22, 0.17, gold, sword)
    add_sleeve("front washer", -0.03, 0, 0.22, 0.17, gold, sword)
    add_sleeve("grip end", -0.34, -0.16, 0.185, 0.145, black, sword)
    add_sleeve("grip", -2.38, -0.34, 0.158, 0.112, skin, sword, steps=8)
    add_sleeve("cap", -2.60, -2.38, 0.185, 0.145, black, sword, steps=6,
               size=lambda part: 0.62 + 0.38 * math.sin(min(1, part * 1.6) * math.pi / 2))
    for start_angle in (0, math.pi):
        add_wrap(1, start_angle, 0.004, red, sword)
        add_wrap(-1, start_angle, 0.012, red, sword)

    add_light((1, 5, 5), (11, 1.2), 620)
    add_light((-3, -4, 6), (6, 1), 330)
    add_light((6, 1, 7), (3, 5), 260)
    add_light((2, -6, -1), (12, 1.4), 900, (1, 0.05, 0.02))
    add_light((2, 6, -3), (12, 0.8), 500)
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.05, 0.06, 1)

    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.data.lens = 70
    camera.location = (MIDDLE, 0, 24.5)
    scene.collection.objects.link(camera)
    scene.camera = camera

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 40
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    scene.render.film_transparent = True
    scene.render.use_persistent_data = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - High Contrast"
    return pivot


def render(pivot, index, folder):
    left = (1 - index / (FRAMES - 1)) ** 2.2  # Fast at first, then it settles where it cuts.
    pivot.rotation_euler = [math.radians(angle) for angle in (-22 - 250 * left, -62 * left, 14 - 70 * left)]
    picture = Path(folder) / f"{index:02d}.png"
    bpy.context.scene.render.filepath = str(picture)
    bpy.ops.render.render(write_still=True)
    Image.open(picture).save(OUT / f"{index:02d}.webp", quality=72, alpha_quality=80, method=5)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    turning = build()
    with tempfile.TemporaryDirectory() as folder:
        for index in map(int, sys.argv[1:] or range(14, FRAMES)):
            render(turning, index, folder)
