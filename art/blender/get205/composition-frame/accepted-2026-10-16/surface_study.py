# Materials for the composition scene only; original exporter is unchanged.
import bpy

def world_texture(material, kind, scale):
    tree=material.node_tree; n=tree.nodes; l=tree.links
    coord=n.new('ShaderNodeNewGeometry'); tex=n.new(kind)
    l.new(coord.outputs['Position'],tex.inputs['Vector']);tex.inputs['Scale'].default_value=scale
    return tree,tex

def ramp(tree,source,a,b):
    n=tree.nodes.new('ShaderNodeValToRGB');n.color_ramp.elements[0].color=(*a,1);n.color_ramp.elements[1].color=(*b,1)
    tree.links.new(source,n.inputs['Fac']);return n.outputs['Color']

stone=bpy.data.materials['Study pedestrian concrete']
t,brick=world_texture(stone,'ShaderNodeTexBrick',1)
brick.offset=0;brick.inputs['Brick Width'].default_value=.65;brick.inputs['Row Height'].default_value=.65
brick.inputs['Mortar Size'].default_value=.012;brick.inputs['Mortar Smooth'].default_value=.01
brick.inputs['Color1'].default_value=(.18,.18,.17,1);brick.inputs['Color2'].default_value=(.29,.28,.25,1);brick.inputs['Mortar'].default_value=(.065,.07,.075,1)
p=t.nodes.get('Principled BSDF');t.links.new(brick.outputs['Color'],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.56
b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.28;b.inputs['Distance'].default_value=.035
b.invert=True;t.links.new(brick.outputs['Fac'],b.inputs['Height']);t.links.new(b.outputs['Normal'],p.inputs['Normal'])
road=bpy.data.materials['Study worn asphalt'];t,noise=world_texture(road,'ShaderNodeTexNoise',.65);noise.inputs['Detail'].default_value=5
p=t.nodes.get('Principled BSDF');t.links.new(ramp(t,noise.outputs['Fac'],(.042,.047,.05),(.092,.10,.105)),p.inputs['Base Color'])
t.links.new(ramp(t,noise.outputs['Fac'],(.18,.18,.18),(.54,.54,.54)),p.inputs['Roughness'])
t,fine=world_texture(road,'ShaderNodeTexNoise',65);fine.inputs['Detail'].default_value=3
b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.25;b.inputs['Distance'].default_value=.018;t.links.new(fine.outputs['Fac'],b.inputs['Height']);t.links.new(b.outputs['Normal'],p.inputs['Normal'])
for material in bpy.data.materials:
    if not material.use_nodes:continue
    if any(token in material.name.lower() for token in ['ads','advert']):
        t=material.node_tree
        for n in list(t.nodes):
            if n.type=='BSDF_PRINCIPLED':
                for channel in ['Base Color','Emission Color']:
                    socket=n.inputs.get(channel)
                    if socket and socket.is_linked:
                        upstream=socket.links[0].from_socket;h=t.nodes.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=.25;h.inputs['Value'].default_value=.50;t.links.new(upstream,h.inputs['Color']);t.links.new(h.outputs['Color'],socket)
                n.inputs['Emission Strength'].default_value=.12
