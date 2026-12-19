extends Node3D
## Isolated extension study. The raster is sampled from the canonical world.
func _ready() -> void:
	var camera := Camera3D.new()
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 15
	camera.position = Vector3(24,14,26)
	camera.look_at(Vector3(16,0,16))
	camera.make_current()
	var raw := FileAccess.get_file_as_bytes("res://generated/height.bin")
	if raw.size() != 128*128*4 or not ClassDB.class_exists("Terrain3D"):
		push_error("Run setup.sh and import the project first")
		return
	var terrain: Node3D = ClassDB.instantiate("Terrain3D")
	terrain.set("vertex_spacing",0.25)
	add_child(terrain)
	await get_tree().process_frame
	terrain.call("set_camera",camera)
	var image := Image.create_from_data(128,128,false,Image.FORMAT_RF,raw)
	var colors := Image.create_from_data(128,128,false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes("res://generated/color.bin"))
	var maps: Array[Image] = [image, null, colors]
	terrain.get("material").set("show_checkered",false)
	terrain.get("material").set("show_colormap",true)
	terrain.get("data").import_images(maps,Vector3.ZERO,0.0,1.0)
	var sky_script = load("res://addons/sky_3d/src/Sky3D.gd")
	var sky: WorldEnvironment = sky_script.new()
	add_child(sky)
	sky.get("tod").set("current_time",12.0)
	await get_tree().create_timer(2.0).timeout
	print("Spacing ",terrain.get("vertex_spacing")," samples ",terrain.get("data").get_height(Vector3(16,0,16))," / ",terrain.get("data").get_height(Vector3(64,0,64))," / ",terrain.get("data").get_height(Vector3(4,0,4)))
	var height: float = terrain.get("data").get_height(Vector3(16,0,16))
	var expected := raw.decode_float((64*128+64)*4)
	print("Terrain3D center height: ",height,"; expected: ",expected,"; Sky3D: ",sky.get_class())
	if not is_finite(height) or absf(height-expected)>0.01:
		push_error("Terrain3D height query differs from source")
	if OS.has_environment("HEXLAND_EXTENSION_CAPTURE"):
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(OS.get_environment("HEXLAND_EXTENSION_CAPTURE"))
	if OS.has_environment("HEXLAND_EXTENSION_EXIT"):
		get_tree().quit()
