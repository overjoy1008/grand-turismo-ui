"""Rebuild the native circuit materials with the UE PythonScript commandlet."""
import math
import os
import random
import struct
import unreal as ue

LIB = ue.MaterialEditingLibrary
ASSETS = ue.EditorAssetLibrary
TOOLS = ue.AssetToolsHelpers.get_asset_tools()
ROOT = "/Game/Circuit"


def canopy():
    # One spray of leaves. Lower layers are darker, the interstices let the
    # sky through even at a shallow viewing angle. No photographic textures.
    size = 512
    rng = random.Random(177)
    pixels = bytearray([168, 168, 168, 0]) * (size*size)
    for i in range(132):
        radius = rng.uniform(0, 185)
        a = rng.uniform(0, math.tau)
        cx, cy = 256 + radius*math.cos(a), 256 + radius*math.sin(a)
        light = rng.uniform(120, 210) + i*.19
        for _ in range(113):
            r, b = 56*rng.random()**.86, rng.uniform(0, math.tau)
            x, y = round(cx + r*math.cos(b)), round(cy + r*math.sin(b))
            v = int(max(50, min(255, light + rng.uniform(-45, 45) - .35*(y-cy))))
            leaf = bytes([v, v, v, 255])
            k = rng.randint(1, 5)
            skew = rng.uniform(-1, 1)
            for dy in range(-k, k+1):
                w = 1 + round((k - abs(dy))*.75)
                pos = ((y+dy)*size+x+round(dy*skew)-w)*4
                pixels[pos:pos+8*w] = leaf * (w*2)
    path = os.path.abspath(os.path.join(ue.Paths.project_saved_dir(), 'T_Branch.tga'))
    with open(path, 'wb') as f:
        f.write(struct.pack('<BBBHHBHHHHBB', 0,0,2,0,0,0,0,0,size,size,32,40))
        f.write(pixels)
    task = ue.AssetImportTask()
    for key, val in dict(automated=True, filename=path, destination_path=ROOT,
                         replace_existing=True, save=True).items():
        task.set_editor_property(key, val)
    TOOLS.import_asset_tasks([task])
    return ASSETS.load_asset(ROOT + "/T_Branch")


def expression(cls, x, y, **props):
    obj = LIB.create_material_expression(material, getattr(ue, 'MaterialExpression' + cls), x, y)
    for k, v in props.items():
        obj.set_editor_property(k, v)
    return obj


def shader(src, **inputs):
    pins = []
    for name in inputs:
        pin = ue.CustomInput()
        pin.set_editor_property("input_name", name)
        pins.append(pin)
    node = expression("Custom", -610, 60, code=src, inputs=pins,
                      output_type=ue.CustomMaterialOutputType.CMOT_FLOAT3)
    for name, obj in inputs.items():
        assert LIB.connect_material_expressions(obj, "", node, name), name
    return node


def output(node, attr, pin=""):
    assert LIB.connect_material_property(node, pin, getattr(ue.MaterialProperty, "MP_" + attr)), attr


def lit(color, ambient, rough):
    output(color, 'BASE_COLOR')
    fill = expression("Multiply", -270, 190, const_b=ambient)
    LIB.connect_material_expressions(color, "", fill, "A")
    output(fill, "EMISSIVE_COLOR")
    output(expression("Constant", -260, 370, r=rough), "ROUGHNESS")


NOISE = """
struct Surface {
 float hash(float2 p) {
   float3 v = frac(p.xyx * float3(.1031,.1030,.0973));
   v += dot(v,v.yzx+33.33);
   return frac((v.x+v.y)*v.z) - .5;
 }
 float grain(float2 p) {
   float2 f=frac(p), i=floor(p);
   f=f*f*(3.-2.*f);
   float n=lerp(lerp(hash(i),hash(i+float2(1,0)),f.x),
                lerp(hash(i+float2(0,1)),hash(i+1.),f.x),f.y);
   return n * saturate(1.4-.7*min(length(ddx(p)),length(ddy(p))));
 }
};
Surface s;
"""

ROAD = NOISE + """
// Longitudinal distance, lateral distance, offset to the driven line and rubber density.
float2 p = Pave.xy;
float grit=s.grain(p*143.)*1.08+s.grain(p*78.)*.63+s.grain(p*35.)*.41;
float wear=s.grain(p*4.2)*.085+s.grain(p*.85)*.119+s.grain(p*.18)*.14;
float stripe=s.grain(p*float2(.09,22.))+.5*s.grain(p*float2(.17,55.));
float t=Line.x;
float r=Line.y;
float lanewear = exp(-.35*t*t);
float tread=abs(abs(t+.055*sin(.3*p.x))-.84);
float tracks=exp(-4.3*tread*tread);
float dark=r*(.21*lanewear+.20*tracks-.28*stripe*lanewear);
float seam=1.-smoothstep(.002,.013+min(.035,fwidth(p.y)),abs(abs(p.y)-3.25+.018*sin(p.x)));
return Tint.rgb * max(.18,1.+grit+wear+.056*stripe-dark-.13*seam);
"""
GROUND = NOISE + """
float fine=s.grain(Pave*42.)*.72+s.grain(Pave*11.)*.58;
float tint=s.grain(Pave*2.2)*.47+s.grain(Pave*.6)*.45+s.grain(Pave*.134)*.47;
return Tint.rgb * max(.16,1.+fine+tint);
"""
SKY = """
float3 v=-Dir.xyz;
float3 sun=normalize(float3(-.16,-.81,.56));
float mu=length(v-sun);
float haze=pow(saturate(1.-abs(v.z)),4.6);
float3 rgb=lerp(float3(.045,.105,.225),float3(.318,.478,.701),haze);
return rgb + float3(1.,.86,.71)*(.006/(.002+mu*mu)+12.*(1.-smoothstep(.009,.017,mu)));
"""

leaves = canopy()
for name in ["Road", "Ground", "Site", "Branch", "Sky", "Beacon"]:
    name = "M_" + name
    path = ROOT + "/" + name
    if ASSETS.does_asset_exist(path):
        material = ASSETS.load_asset(path)
        LIB.delete_all_material_expressions(material)
    else:
        material = TOOLS.create_asset(name, ROOT, ue.Material, ue.MaterialFactoryNew())
    material.set_editor_property("two_sided", True)
    if name in ("M_Sky", "M_Beacon"):
        material.set_editor_property('shading_model', ue.MaterialShadingModel.MSM_UNLIT)
        if name == "M_Sky":
            output(shader(SKY, Dir=expression("CameraVectorWS", -920, 0)), "EMISSIVE_COLOR")
        else:
            rgb = expression("Multiply", -260, 0, const_b=3.8)
            LIB.connect_material_expressions(expression("VertexColor", -850, 0), "", rgb, "A")
            output(rgb, "EMISSIVE_COLOR")
    else:
        vertex = expression("VertexColor", -1010, 0)
        if name == "M_Branch":
            material.set_editor_property('blend_mode', ue.BlendMode.BLEND_MASKED)
            tex = expression("TextureSample", -1010, 250, texture=leaves)
            output(tex, "OPACITY_MASK", "A")
            sign = expression("TwoSidedSign", -1030, 650)
            normal = shader("return float3(0.,0.,Face);", Face=sign)
            normal.set_editor_property("material_expression_editor_y", 650)
            output(normal, "NORMAL")
            lit(shader("return Tint.rgb*(.115+1.27*Leaf.rgb);", Tint=vertex, Leaf=tex), .35, .93)
        elif name == "M_Site":
            lit(vertex, .26, .69)
        else:
            uv = expression("TextureCoordinate", -1020, 210)
            if name == "M_Road":
                line = expression("TextureCoordinate", -1020, 440, coordinate_index=1)
                lit(shader(ROAD, Tint=vertex, Pave=uv, Line=line), .29, .68)
            else:
                lit(shader(GROUND, Tint=vertex, Pave=uv), .23, .87)
    LIB.recompile_material(material)
    ASSETS.save_loaded_asset(material, only_if_is_dirty=False)
    ue.log("Circuit saved " + path)
