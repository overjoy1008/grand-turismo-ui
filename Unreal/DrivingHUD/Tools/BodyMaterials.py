"""Build the car paint, rubber and live mirror materials with PythonScript."""
import unreal as ue

lib = ue.MaterialEditingLibrary
tools = ue.AssetToolsHelpers.get_asset_tools()
assets = ue.EditorAssetLibrary
root = "/Game/Body"


def asset(name, cls, factory):
    path = root + "/" + name
    if assets.does_asset_exist(path):
        return assets.load_asset(path)
    obj = tools.create_asset(name, root, cls, factory())
    if obj is None:
        raise RuntimeError(path)
    return obj


def node(kind, x, y, **properties):
    n = lib.create_material_expression(mat, getattr(ue, "MaterialExpression"+kind), x, y)
    for key, value in properties.items():
        n.set_editor_property(key, value)
    return n


def code(src, **values):
    pins = []
    for name in values:
        pin = ue.CustomInput()
        pin.set_editor_property("input_name", name)
        pins.append(pin)
    custom = node("Custom", -490, 50, code=src, inputs=pins,
                  output_type=ue.CustomMaterialOutputType.CMOT_FLOAT3)
    for name, value in values.items():
        assert lib.connect_material_expressions(value, "", custom, name)
    return custom


def output(n, slot):
    assert lib.connect_material_property(n, "", getattr(ue.MaterialProperty, "MP_"+slot))


def sample(kind, texture, parameter, coords):
    n = node("TextureSampleParameter"+kind, -850, 0, texture=texture,
             parameter_name=parameter, sampler_type=ue.MaterialSamplerType.SAMPLERTYPE_COLOR)
    assert lib.connect_material_expressions(coords, "", n, "UVs")
    return n


# The material sampler follows the default asset. The per-car capture targets
# are floating-point scene colour with linear gamma.
glass = asset("RT_Glass", ue.TextureRenderTarget2D, ue.TextureRenderTargetFactoryNew)
probe = asset("RT_Probe", ue.TextureRenderTargetCube, ue.TextureRenderTargetCubeFactoryNew)
for tex in [glass, probe]:
    assets.save_loaded_asset(tex)

for name in ("Paint", "Trim", "Mirror"):
    mat = asset("M_"+name, ue.Material, ue.MaterialFactoryNew)
    lib.delete_all_material_expressions(mat)
    mat.set_editor_property("two_sided", True)
    if name == "Mirror":
        mat.set_editor_property("shading_model", ue.MaterialShadingModel.MSM_UNLIT)
        uv = node("TextureCoordinate", -1260, 30)
        rear = sample("2D", glass, "RearView", uv)
        output(code("""
float edge = smoothstep(.31,.51,length(Disc.xy-.5));
return ViewRGB.rgb * float3(.58,.59,.61) * (1.-.38*edge) + float3(.002,.002,.003);
""", ViewRGB=rear, Disc=uv), "EMISSIVE_COLOR")
    else:
        paint = name == "Paint"
        if paint:
            mat.set_editor_property("shading_model", ue.MaterialShadingModel.MSM_CLEAR_COAT)
            # Use the engine's top coat defaults. Roughness below is the base layer.
        output(node("Constant", -250, 320, r=.39 if paint else .42), "ROUGHNESS")
        if not paint:
            output(node("Constant", -250, 455, r=.11), "SPECULAR")
        tint = node("VertexColor", -920, -270)
        output(tint, "BASE_COLOR")
        env = sample("Cube", probe, "Surround", node("ReflectionVectorWS", -1290, -60))
        surface = """
float f=pow(1.-saturate(dot(Normal.xyz,Eye.xyz)),5.);
float3 sky=min(Reflection.rgb,3.5);
sky=lerp(dot(sky,float3(.26,.65,.09)).xxx,sky,.58);
return Pigment.rgb*float3(.15,.186,.236) + sky*(.08+.56*f);
""" if paint else """
float f=pow(1.-saturate(dot(Normal.xyz,Eye.xyz)),4.);
return Pigment.rgb*.26+min(Reflection.rgb,2.5)*(.006+.021*f);
"""
        output(code(surface, Reflection=env, Pigment=tint,
                    Eye=node("CameraVectorWS", -930, 370),
                    Normal=node("PixelNormalWS", -930, 500)), "EMISSIVE_COLOR")
    lib.recompile_material(mat)
    assets.save_loaded_asset(mat, only_if_is_dirty=False)
    ue.log("Body saved " + name)
