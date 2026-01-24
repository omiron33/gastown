# Blender MCP Workflow: Card Image Swap (Chibi Cards)

This workflow documents how to apply a generated chibi image to the cardboard
card mesh using Blender MCP. It is designed for repeatable, agent-friendly
execution so the same card mesh can be reused with different images.

## Assumptions

- Scene name: `Creation_Room`
- Card face plane object: `Chibi_Image_Plane`
- Card body object: `Cardboard_Corrugation`
- Image file exists on disk (PNG recommended)
- The image plane is positioned correctly on the card face

## Prompt Template (Agent-Friendly)

```
Use Blender MCP to swap the image shown on the card front:
- Scene: Creation_Room
- Target plane: Chibi_Image_Plane
- Image path: {{ABSOLUTE_IMAGE_PATH}}
- Keep plane position/rotation, only update the texture
- Ensure the image fills the plane (cover) without stretching
- Store the path in custom property `card_image`
```

## Reference Script (MCP Python)

```python
import bpy
from pathlib import Path

scene = bpy.data.scenes.get('Creation_Room') or bpy.context.scene
plane = scene.objects.get('Chibi_Image_Plane')
if plane is None:
    raise RuntimeError('Chibi_Image_Plane not found')

img_path = Path('/ABS/PATH/TO/IMAGE.png')
if not img_path.exists():
    raise FileNotFoundError(img_path)

img = bpy.data.images.load(str(img_path), check_existing=True)

# Ensure material
mat = plane.data.materials[0] if plane.data.materials else None
if mat is None:
    mat = bpy.data.materials.get('Chibi_Image_Mat')
    if mat is None:
        mat = bpy.data.materials.new('Chibi_Image_Mat')
        mat.use_nodes = True
    plane.data.materials.append(mat)

mat.use_nodes = True
nt = mat.node_tree

# Build minimal node graph with Mapping for cover scaling
for n in list(nt.nodes):
    nt.nodes.remove(n)

out = nt.nodes.new('ShaderNodeOutputMaterial')
bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
texcoord = nt.nodes.new('ShaderNodeTexCoord')
mapping = nt.nodes.new('ShaderNodeMapping')
tex = nt.nodes.new('ShaderNodeTexImage')
tex.name = 'Card_Image'
tex.image = img
tex.extension = 'CLIP'

nt.links.new(texcoord.outputs['UV'], mapping.inputs['Vector'])
nt.links.new(mapping.outputs['Vector'], tex.inputs['Vector'])
nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

# Cover-fit to plane aspect
img_w, img_h = img.size
image_aspect = (img_w / img_h) if img_h else 1.0
pane_w = plane.dimensions.x
pane_h = plane.dimensions.z
pane_aspect = (pane_w / pane_h) if pane_h else 1.0

scale_x = 1.0
scale_y = 1.0
if image_aspect > pane_aspect:
    scale_x = image_aspect / pane_aspect
elif image_aspect < pane_aspect:
    scale_y = pane_aspect / image_aspect

mapping.inputs['Scale'].default_value[0] = scale_x
mapping.inputs['Scale'].default_value[1] = scale_y
mapping.inputs['Scale'].default_value[2] = 1.0

# Tag metadata for easy swaps later
plane['card_image'] = str(img_path)
plane['card_image_scale_x'] = scale_x
plane['card_image_scale_y'] = scale_y
```

## Quick Swap (No Rebuild)

If the material already exists, you can swap by replacing the image on the
`Card_Image` texture node and updating the `card_image` property.

```python
tex = nt.nodes.get('Card_Image')
tex.image = bpy.data.images.load(str(img_path), check_existing=True)
plane['card_image'] = str(img_path)
```

## Notes

- The card front pane should be a single plane, aligned to the cardboard face.
- Keep the image plane as the only visible front face (remove old white pane).
- Use `cover` UV scaling to avoid stretching while filling the plane.
