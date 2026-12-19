extends Node3D
## Native scene presentation. All construction commands go to the TypeScript bridge.
const TERRAIN = preload("res://terrain.gdshader")
const WATER = preload("res://water.gdshader")
const RIVER = preload("res://river.gdshader")
const PALETTE = {"mountain":"#77916d","clay":"#b77c53","forest":"#527847","farmland":"#b4a04e","pasture":"#90b35c","lake":"#438ea4","desert":"#d3b47b"}
var camera: Camera3D
var sun: DirectionalLight3D
var env: Environment
var world_root: Node3D
var build_root: Node3D
var marker: MeshInstance3D
var rain: GPUParticles3D
var request: HTTPRequest
var hud: CanvasLayer
var status: Label
var seed_field: SpinBox
var radius_field: OptionButton
var tool_field: OptionButton
var weather_field: OptionButton
var mode := "inspect"
var session_id := ""
var nodes: Array = []
var edges: Array = []
var tiles: Array = []
var animated: Array[Node3D] = []
var movers: Array[Dictionary] = []
var models := {}
var target := Vector3.ZERO
var yaw := 0.65
var pitch := 0.78
var distance := 14.0
var orbiting := false
var panning := false
var night := false
var storm := false
var busy := false
var pending := ""
var selected := ""
var clock := 0.0
var last_report := 0.0
var frame_times: Array[float] = []
var benchmark := false
var bench_start := 0
var last_frame_us := 0
var movie_frames := 0
var load_started := 0
var scene_load_ms := 0
var ground_meshes: Array[MeshInstance3D] = []
var scene_structures: Array = []
var markers_root: Node3D
var sound_enabled := false
var audio_root: Node3D
var feature_field: OptionButton
var walking := false
var walk_root: Node3D
var walker: CharacterBody3D
var agent: NavigationAgent3D
var walk_yaw := 0.0
var walk_pitch := 0.38
var base_url := "http://127.0.0.1:47932"

func point(p: Array) -> Vector3:
	return Vector3(float(p[0]), float(p[2]), -float(p[1]))

func _ready() -> void:
	if OS.has_feature("web"):
		base_url = str(JavaScriptBridge.eval("location.origin"))
	request = HTTPRequest.new()
	request.timeout = 30
	request.use_threads = not OS.has_feature("web")
	add_child(request)
	request.request_completed.connect(_response)
	world_root = Node3D.new()
	add_child(world_root)
	build_root = Node3D.new()
	world_root.add_child(build_root)
	_environment()
	_ui()
	_camera()
	call_deferred("load_scene")

func _environment() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#527fa8")
	sky_mat.sky_horizon_color = Color("#f5d5a4")
	sky_mat.ground_bottom_color = Color("#536b65")
	sky_mat.ground_horizon_color = Color("#e7cba4")
	sky_mat.sun_angle_max = 12
	var sky := Sky.new()
	sky.sky_material = sky_mat
	env = Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.65
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.0
	# These features are supported by Forward+, and are omitted for web Compatibility.
	if RenderingServer.get_current_rendering_method() == "forward_plus":
		env.sdfgi_enabled = true
		env.sdfgi_use_occlusion = true
		env.ssao_enabled = true
		env.ssil_enabled = true
		env.ssr_enabled = true
		env.glow_enabled = true
	var world_env := WorldEnvironment.new()
	world_env.environment = env
	add_child(world_env)
	sun = DirectionalLight3D.new()
	sun.light_color = Color("#ffe0aa")
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 65
	sun.rotation_degrees = Vector3(-51, -34, 0)
	add_child(sun)
	if OS.has_feature("web"):
		sun.light_energy = 0.85
		env.ambient_light_energy = 0.55
		env.tonemap_exposure = 0.8
	var probe := ReflectionProbe.new()
	probe.size = Vector3(35, 12, 35)
	probe.position.y = 2
	probe.update_mode = ReflectionProbe.UPDATE_ONCE
	probe.intensity = 0.55
	add_child(probe)
	rain = GPUParticles3D.new()
	rain.amount = 900
	rain.lifetime = 1.8
	rain.visibility_aabb = AABB(Vector3(-20,-6,-20),Vector3(40,18,40))
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(18, 0.2, 18)
	pm.direction = Vector3(0.22,-1,0)
	pm.spread = 1
	pm.initial_velocity_min = 9
	pm.initial_velocity_max = 12
	pm.gravity = Vector3.ZERO
	rain.process_material = pm
	var drop := BoxMesh.new()
	drop.size = Vector3(0.008,0.28,0.008)
	var dm := StandardMaterial3D.new()
	dm.albedo_color = Color("#c4dce0")
	drop.material = dm
	rain.draw_pass_1 = drop
	rain.position.y = 10
	rain.emitting = false
	rain.visible = false
	add_child(rain)

func _camera() -> void:
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.near = 0.05
	camera.far = 180
	add_child(camera)
	update_camera()

func update_camera() -> void:
	if not camera:
		return
	camera.size = distance * 0.73
	camera.position = target + Vector3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))*distance
	camera.look_at(target,Vector3.UP)

func _ui() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	var panel := PanelContainer.new()
	panel.position = Vector2(14,14)
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#253a36ed")
	style.border_color = Color("#a89462")
	style.set_border_width_all(1)
	style.set_corner_radius_all(10)
	style.content_margin_left = 14
	style.content_margin_right = 14
	style.content_margin_top = 10
	style.content_margin_bottom = 10
	panel.add_theme_stylebox_override("panel",style)
	hud.add_child(panel)
	var col := VBoxContainer.new()
	panel.add_child(col)
	var title := Label.new()
	title.text = "HEXLAND  /  Godot field study"
	title.add_theme_font_size_override("font_size",19)
	col.add_child(title)
	var row := HBoxContainer.new()
	col.add_child(row)
	seed_field = SpinBox.new()
	seed_field.min_value = 1
	seed_field.max_value = 999999
	seed_field.value = 42851
	seed_field.prefix = "Seed "
	row.add_child(seed_field)
	radius_field = OptionButton.new()
	for label in ["19 hexes","37 hexes","61 hexes","217 hexes"]:
		radius_field.add_item(label)
	radius_field.select(1)
	row.add_child(radius_field)
	var load_btn := Button.new()
	load_btn.text = "Generate"
	load_btn.pressed.connect(load_scene)
	row.add_child(load_btn)
	var row2 := HBoxContainer.new()
	col.add_child(row2)
	tool_field = OptionButton.new()
	for label in ["Inspect","Road","Settlement","Upgrade"]:
		tool_field.add_item(label)
	tool_field.item_selected.connect(func(i: int): mode = ["inspect","road","settlement","upgrade"][i])
	row2.add_child(tool_field)
	weather_field = OptionButton.new()
	weather_field.add_item("Day")
	weather_field.add_item("Night")
	weather_field.add_item("Rain")
	weather_field.add_item("Overcast")
	weather_field.add_item("Golden hour")
	weather_field.item_selected.connect(func(i: int): set_weather(i))
	row2.add_child(weather_field)
	feature_field = OptionButton.new()
	for label in ["Full lighting","No GI","No AO","No indirect","No SSR","No glow"]:
		feature_field.add_item(label)
	feature_field.item_selected.connect(_lighting_feature)
	row2.add_child(feature_field)
	var bench_btn := Button.new()
	bench_btn.text = "Benchmark"
	bench_btn.pressed.connect(start_benchmark)
	row2.add_child(bench_btn)
	status = Label.new()
	status.text = "Connecting to local simulation…"
	status.add_theme_font_size_override("font_size",13)
	col.add_child(status)
	var help := Label.new()
	help.text = "Right drag orbit · middle drag pan · wheel zoom\n1/2/3 cameras · P walk · G markers · H UI · C capture"
	help.add_theme_font_size_override("font_size",12)
	col.add_child(help)

func _lighting_feature(i: int) -> void:
	if RenderingServer.get_current_rendering_method() != "forward_plus":
		return
	env.sdfgi_enabled = i != 1
	env.ssao_enabled = i != 2
	env.ssil_enabled = i != 3
	env.ssr_enabled = i != 4
	env.glow_enabled = i != 5

func set_weather(i: int) -> void:
	night = i == 1
	storm = i == 2
	sun.light_color = Color("#a5bbff") if night else Color("#b6c9da") if storm else Color("#ffe0aa")
	sun.light_energy = 0.28 if night else 0.8 if storm else 1.35
	env.ambient_light_energy = 0.32 if night else 0.62 if storm else 0.65
	env.background_energy_multiplier = 0.22 if night else 0.62 if storm else 1.0
	if i == 3:
		sun.light_color = Color("#c0ceda")
		sun.light_energy = 0.65
		env.ambient_light_energy = 0.75
		env.background_energy_multiplier = 0.8
	elif i == 4:
		sun.light_color = Color("#ffad61")
		sun.light_energy = 1.1
		env.background_energy_multiplier = 0.85
	rain.visible = storm
	rain.emitting = storm

func load_scene() -> void:
	if busy:
		return
	busy = true
	pending = "session"
	load_started = Time.get_ticks_msec()
	status.text = "Generating world…"
	var radii := [2,3,4,8]
	var body := JSON.stringify({"seed":int(seed_field.value),"radius":radii[radius_field.selected]})
	var err := request.request(base_url+"/api/session",PackedStringArray(["Content-Type: application/json"]),HTTPClient.METHOD_POST,body)
	if err != OK:
		busy = false
		status.text = "Start the local bridge with run-godot.sh"

func _response(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	busy = false
	print("Bridge response ",result," / ",code," bytes ",body.size())
	if result != HTTPRequest.RESULT_SUCCESS:
		status.text = "Bridge unavailable. Start run-godot.sh."
		return
	var data = JSON.parse_string(body.get_string_from_utf8())
	if code != 200 or not data is Dictionary:
		status.text = str(data.get("error","Request failed")) if data is Dictionary else "Request failed"
		return
	if pending == "session":
		session_id = data.id
		nodes = data.nodes
		edges = data.edges
		tiles = data.scene.tiles
		_rebuild(data.scene)
		if OS.has_feature("web"):
			JavaScriptBridge.eval("window.hexlandSceneReady = true")
		scene_load_ms = Time.get_ticks_msec()-load_started
		status.text = "Seed %s · %s hexes · %s ms" % [data.scene.seed,tiles.size(),scene_load_ms]
		if OS.has_environment("HEXLAND_LIGHTING_BENCH"):
			call_deferred("_lighting_benchmark")
		elif OS.has_environment("HEXLAND_CAPTURE"):
			call_deferred("_automate")
		if OS.has_environment("HEXLAND_MOVIE"):
			hud.visible = false
			markers_root.visible = false
			movie_frames = 180
	else:
		_buildings(data)
		if sound_enabled:
			var hit := AudioStreamPlayer3D.new()
			hit.stream = load("res://generated/wood-hammer-hit.ogg")
			hit.bus = "Environment"
			hit.volume_db = -24
			audio_root.add_child(hit)
			hit.finished.connect(hit.queue_free)
			hit.play()
		status.text = "Construction completed"

func _clear_children(root: Node) -> void:
	for child in root.get_children():
		root.remove_child(child)
		child.queue_free()

func _rebuild(scene: Dictionary) -> void:
	if walking:
		_toggle_walk()
	ground_meshes.clear()
	_clear_children(world_root)
	animated.clear()
	movers.clear()
	build_root = Node3D.new()
	world_root.add_child(build_root)
	var tile_map := {}
	for tile in scene.tiles:
		tile_map[tile.id] = tile
	for surface in scene.meshes:
		var terrain: String = tile_map[surface.tileId].terrain
		if terrain != "lake":
			var mat := ShaderMaterial.new()
			mat.shader = TERRAIN
			mat.set_shader_parameter("base_color",Color(PALETTE[terrain]))
			mat.set_shader_parameter("vertex_pigment",surface.has("colors"))
			mat.set_shader_parameter("web_grade",OS.has_feature("web"))
			mat.set_shader_parameter("rock_amount",1.0 if terrain == "mountain" else 0.35 if terrain == "clay" else 0.0)
			var tile: Dictionary = tile_map[surface.tileId]
			var center := Vector2(float(tile.center.x),-float(tile.center.y))
			var mask := 0
			for direction in range(6):
				var angle := PI/6.0+direction*PI/3.0
				var neighbor := center+Vector2(cos(angle),-sin(angle))*sqrt(3.0)
				var coastal := true
				for other in scene.tiles:
					if Vector2(float(other.center.x),-float(other.center.y)).distance_to(neighbor)<0.05:
						coastal = other.terrain == "lake"
						break
				if coastal:
					mask |= 1 << direction
			mat.set_shader_parameter("tile_center",center)
			mat.set_shader_parameter("coast_mask",mask)
			_surface(surface,mat,world_root)
	var rock_mat := StandardMaterial3D.new()
	rock_mat.vertex_color_use_as_albedo = true
	rock_mat.roughness = 0.93
	rock_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	for relief in scene.get("relief",[]):
		_surface(relief,rock_mat,world_root)
	if scene.get("beach") != null:
		var sand := StandardMaterial3D.new()
		sand.vertex_color_use_as_albedo = true
		sand.roughness = 0.94
		sand.cull_mode = BaseMaterial3D.CULL_DISABLED
		_surface(scene.beach,sand,world_root)
	for river in scene.rivers:
		var mat := ShaderMaterial.new()
		mat.shader = RIVER
		_surface(river,mat,world_root)
	var water := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	var extent := 90.0
	plane.size = Vector2(extent,extent)
	var wm := ShaderMaterial.new()
	wm.shader = WATER
	plane.material = wm
	water.mesh = plane
	water.position.y = -0.07
	world_root.add_child(water)
	_strategic_markers(scene)
	_vegetation(scene.vegetation)
	_crop_fields(scene.meshes,tile_map)
	_buildings(scene)
	_audio_study(scene)
	for item in scene.instances:
		var obj := _asset(str(item.asset),point([item.x,item.y,item.z]),float(item.size),world_root)
		if item.asset in ["ship","fish"]:
			animated.append(obj)
		if item.asset in ["farmer","horse","rider"]:
			movers.append({"node":obj,"origin":obj.position,"phase":0.0 if item.asset in ["horse","rider"] else 1.4})
			for player in obj.find_children("*","AnimationPlayer",true,false):
				for clip in player.get_animation_list():
					if "walk" in clip.to_lower():
						player.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
						player.play(clip)
						break
	marker = MeshInstance3D.new()
	var ring := TorusMesh.new()
	ring.inner_radius = 0.15
	ring.outer_radius = 0.19
	var rm := StandardMaterial3D.new()
	rm.albedo_color = Color("#ffd15c")
	rm.emission_enabled = true
	rm.emission = Color("#bd8a29")
	rm.emission_energy_multiplier = 0.4
	ring.material = rm
	marker.mesh = ring
	marker.visible = false
	world_root.add_child(marker)
	target = Vector3.ZERO
	distance = [11.0,14.0,19.0,38.0][radius_field.selected]
	update_camera()

func _strategic_markers(scene: Dictionary) -> void:
	markers_root = Node3D.new()
	world_root.add_child(markers_root)
	var lines := ImmediateMesh.new()
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.albedo_color = Color(0.12,0.20,0.15,0.27)
	lines.surface_begin(Mesh.PRIMITIVE_LINES,material)
	for segment in scene.get("borders",[]):
		lines.surface_add_vertex(point(segment[0]))
		lines.surface_add_vertex(point(segment[1]))
	lines.surface_end()
	var mesh := MeshInstance3D.new()
	mesh.mesh = lines
	markers_root.add_child(mesh)
	for label in scene.get("labels",[]):
		var number := Label3D.new()
		number.text = str(int(label.number))
		number.font_size = 48
		number.pixel_size = 0.003
		number.outline_size = 8
		number.modulate = Color("#e9aa72") if int(label.number) in [6,8] else Color("#eee0b9")
		number.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		number.no_depth_test = true
		number.position = point(label.position)
		markers_root.add_child(number)

func _surface(data: Dictionary, mat: Material, parent: Node) -> void:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	tool.set_smooth_group(0)
	for tri in data.triangles:
		# Export uses CCW in Z-up coordinates, Godot expects clockwise.
		for idx in [tri[0],tri[2],tri[1]]:
			if data.has("colors"):
				var rgb: Array = data.colors[int(idx)]
				tool.set_color(Color(float(rgb[0]),float(rgb[1]),float(rgb[2]),1.0))
			if data.has("course"):
				tool.set_uv(Vector2(int(idx)%2, floori(float(idx)/2.0)/72.0))
			tool.add_vertex(point(data.vertices[int(idx)]))
	tool.generate_normals()
	var mesh := MeshInstance3D.new()
	mesh.mesh = tool.commit()
	mesh.material_override = mat
	parent.add_child(mesh)
	ground_meshes.append(mesh)
	if data.has("tileId"):
		for tile in tiles:
			if tile.id == data.tileId and tile.terrain not in ["mountain","clay"]:
				mesh.set_meta("nav_ground",true)
				break

func _bounds(node: Node3D, transform_acc: Transform3D = Transform3D.IDENTITY) -> AABB:
	var t := transform_acc * node.transform
	var box := AABB()
	var found := false
	if node is MeshInstance3D and node.mesh:
		box = t * node.mesh.get_aabb()
		found = true
	for child in node.get_children():
		if child is Node3D:
			var b := _bounds(child,t)
			if b.size.length_squared() > 0:
				box = box.merge(b) if found else b
				found = true
	return box

func _asset(key: String, pos: Vector3, size_hint: float, parent: Node) -> Node3D:
	if not models.has(key):
		models[key] = load("res://generated/"+key+".glb")
	var holder := Node3D.new()
	parent.add_child(holder)
	holder.position = pos
	if not models[key]:
		return holder
	var model: Node3D = models[key].instantiate()
	var box := _bounds(model)
	var factor := size_hint / maxf(0.001,maxf(box.size.x,maxf(box.size.y,box.size.z)))
	model.position -= Vector3(box.get_center().x,box.position.y,box.get_center().z)
	holder.scale = Vector3.ONE * factor
	holder.add_child(model)
	for player in model.find_children("*","AnimationPlayer",true,false):
		var clips: PackedStringArray = player.get_animation_list()
		for clip in clips:
			if "idle" in clip.to_lower():
				player.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
				player.play(clip)
				break
	return holder

func _bridge(a: Vector3,b: Vector3) -> void:
	var stone := StandardMaterial3D.new()
	stone.albedo_color = Color("#9f927a")
	stone.roughness = 0.92
	var heading := atan2(-(b-a).z,(b-a).x)
	var side := Vector3(sin(heading),0,cos(heading))
	var length := a.distance_to(b)
	for i in range(9):
		var t := (i+0.5)/9.0
		var center := a.lerp(b,t)+Vector3.UP*(0.06+sin(t*PI)*0.16)
		for rail in [-1,0,1]:
			var block := MeshInstance3D.new()
			var box := BoxMesh.new()
			box.size = Vector3(length/9.0*0.98,0.075,0.25) if rail == 0 else Vector3(length/9.0*0.93,0.095,0.032)
			box.material = stone
			block.mesh = box
			block.position = center+side*float(rail)*0.115+Vector3.UP*(0.065 if rail != 0 else 0.0)
			block.rotation.y = heading
			build_root.add_child(block)

func _chimney(pos: Vector3) -> void:
	var smoke := GPUParticles3D.new()
	smoke.amount = 24
	smoke.lifetime = 4.5
	smoke.visibility_aabb = AABB(Vector3(-2,-1,-2),Vector3(4,4,4))
	var process := ParticleProcessMaterial.new()
	process.direction = Vector3(0.22,1,0.1)
	process.spread = 14
	process.initial_velocity_min = 0.10
	process.initial_velocity_max = 0.16
	process.gravity = Vector3.ZERO
	process.scale_min = 0.6
	process.scale_max = 1.4
	smoke.process_material = process
	var puff := SphereMesh.new()
	puff.radius = 0.033
	puff.height = 0.066
	puff.radial_segments = 8
	puff.rings = 4
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.8,0.78,0.7,0.22)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	puff.material = mat
	smoke.draw_pass_1 = puff
	smoke.position = pos
	build_root.add_child(smoke)

func _audio_study(scene: Dictionary) -> void:
	audio_root = Node3D.new()
	world_root.add_child(audio_root)
	if AudioServer.get_bus_index("Environment") < 0:
		AudioServer.add_bus()
		AudioServer.set_bus_name(AudioServer.bus_count-1,"Environment")
	var sources := [
		["gold-waterfall.ogg",Vector3(0,0,0)],
		["birds.ogg",Vector3(-2,0,2)],
		["gulls-distant.ogg",Vector3(4,0,1)]
	]
	for entry in sources:
		var stream = load("res://generated/"+str(entry[0]))
		if not stream:
			continue
		var player := AudioStreamPlayer3D.new()
		player.stream = stream
		if stream is AudioStreamOggVorbis:
			stream.loop = true
		player.bus = "Environment"
		player.volume_db = -28 if entry[0] != "wood-hammer-hit.ogg" else -35
		player.unit_size = 1.0
		player.max_distance = 7
		player.position = entry[1]
		audio_root.add_child(player)
		player.playing = sound_enabled

func _buildings(data: Dictionary) -> void:
	scene_structures = data.structures
	_clear_children(build_root)
	for s in data.structures:
		var pos := point([s.x,s.y,s.z])
		_asset(str(s.asset),pos,1.05 if s.asset == "city" else 0.72,build_root)
		_chimney(pos+Vector3(0.08,0.45,0.04))
	for r in data.roads:
		var a := point(r.from)
		var b := point(r.to)
		var mesh := MeshInstance3D.new()
		if r.get("bridge",false):
			_bridge(a,b)
			continue
		var box := BoxMesh.new()
		box.size = Vector3(a.distance_to(b),0.035,0.12)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#a9987b")
		box.material = mat
		mesh.mesh = box
		build_root.add_child(mesh)
		mesh.position = (a+b)*0.5+Vector3.UP*0.05
		mesh.quaternion = Quaternion(Vector3.RIGHT,(b-a).normalized())

func _vegetation(sites: Array) -> void:
	var file := FileAccess.open("res://woodland.json",FileAccess.READ)
	if not file:
		push_error("Generate woodland.json with export-woodland.ts")
		return
	var data: Dictionary = JSON.parse_string(file.get_as_text())
	for species in ["oak","pine","birch"]:
		var model: Dictionary = data[species]
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var positions: Array = model.positions
		var normals: Array = model.normals
		var colors: Array = model.colors
		# The shared source meshes are Z-up with counterclockwise faces.
		for i in range(0,positions.size(),9):
			for offset in [0,6,3]:
				var n: int = i+offset
				st.set_normal(point([normals[n],normals[n+1],normals[n+2]]))
				st.set_color(Color(colors[n],colors[n+1],colors[n+2],1))
				st.add_vertex(point([positions[n],positions[n+1],positions[n+2]]))
		var mesh := st.commit()
		var mat := StandardMaterial3D.new()
		mat.vertex_color_use_as_albedo = true
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		mat.roughness = 0.9
		mesh.surface_set_material(0,mat)
		var matching: Array = sites.filter(func(v): return v.species == species)
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = mesh
		mm.instance_count = matching.size()
		for j in range(matching.size()):
			var site: Dictionary = matching[j]
			var scale_value: float = float(site.height)/float(model.height)*0.62
			var basis := Basis(Vector3.UP,float(site.rotation)).scaled(Vector3.ONE*scale_value)
			mm.set_instance_transform(j,Transform3D(basis,Vector3(site.x,site.z,-float(site.y))))
		var inst := MultiMeshInstance3D.new()
		inst.multimesh = mm
		world_root.add_child(inst)

func _crop_fields(meshes: Array, tile_map: Dictionary) -> void:
	# Shared blade geometry, instanced over the authoritative terrain surface.
	for crop in ["farmland","pasture"]:
		var wheat: bool = crop == "farmland"
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		st.set_smooth_group(-1)
		for k in range(7 if wheat else 5):
			var a := float(k)*2.399
			var side := Vector3(cos(a),0,sin(a))
			var root := side*0.018
			var tangent := Vector3(-sin(a),0,cos(a))*0.009
			var tip := root+side*0.018+Vector3.UP*(0.15+0.025*sin(a*2)) if wheat else root+side*0.02+Vector3.UP*0.065
			var color := Color("#c1a24e") if wheat else Color("#93b35a")
			st.set_color(color)
			st.add_vertex(root-tangent)
			st.add_vertex(root+tangent)
			st.add_vertex(tip)
			if wheat:
				st.set_color(Color("#dfbd62"))
				st.add_vertex(tip-tangent*0.8)
				st.add_vertex(tip+tangent*0.8)
				st.add_vertex(tip+Vector3.UP*0.035+side*0.008)
		st.generate_normals()
		var blade := st.commit()
		var mat := StandardMaterial3D.new()
		mat.vertex_color_use_as_albedo = true
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		mat.roughness = 0.95
		blade.surface_set_material(0,mat)
		var sites: Array[Transform3D] = []
		for surface in meshes:
			var tile: Dictionary = tile_map[surface.tileId]
			if tile.terrain != crop:
				continue
			var count := 240 if wheat else 110
			for j in range(count):
				var a := j*2.399963+float(tile.q)*0.83
				var r := 0.83*sqrt((j+0.5)/count)
				var x: float = tile.center.x+cos(a)*r
				var y: float = tile.center.y+sin(a)*r
				var best := INF
				var z := 0.0
				for v in surface.vertices:
					var d := pow(float(v[0])-x,2)+pow(float(v[1])-y,2)
					if d < best:
						best = d
						z = float(v[2])
				var scale_value := 0.83+0.18*sin(j*7.13)
				sites.append(Transform3D(Basis(Vector3.UP,a).scaled(Vector3.ONE*scale_value),Vector3(x,z+0.008,-y)))
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = blade
		mm.instance_count = sites.size()
		for j in range(sites.size()):
			mm.set_instance_transform(j,sites[j])
		var inst := MultiMeshInstance3D.new()
		inst.multimesh = mm
		inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		world_root.add_child(inst)

func pick_at(screen: Vector2) -> Dictionary:
	var best := 28.0
	var result := {}
	if mode == "inspect":
		for tile in tiles:
			var p := point([tile.center.x,tile.center.y,0.1])
			var d := camera.unproject_position(p).distance_to(screen)
			if d < best:
				best = d
				result = {"kind":"tile","id":tile.id,"pos":p}
	elif mode == "road":
		var by_id := {}
		for n in nodes:
			by_id[n.id] = point([n.x,n.y,n.z])
		for edge in edges:
			if not by_id.has(edge.from) or not by_id.has(edge.to):
				continue
			var p: Vector3 = (by_id[edge.from]+by_id[edge.to])*0.5
			var d := camera.unproject_position(p).distance_to(screen)
			if d < best:
				best = d
				result = {"kind":"edge","id":edge.id,"pos":p}
	else:
		for n in nodes:
			var p := point([n.x,n.y,n.z])
			var d := camera.unproject_position(p).distance_to(screen)
			if d < best:
				best = d
				result = {"kind":"node","id":n.id,"pos":p}
	return result

func _click(screen: Vector2) -> void:
	if busy or session_id.is_empty():
		return
	var pick := pick_at(screen)
	if pick.is_empty():
		return
	selected = str(pick.id)
	marker.position = pick.pos + Vector3.UP*0.06
	marker.visible = true
	if mode == "inspect":
		status.text = "Selected "+selected
		return
	var command := {"playerId":"p1","type":""}
	if mode == "road":
		command.type = "buildRoad"
		command.connectionId = selected
	else:
		command.type = "buildSettlement" if mode == "settlement" else "upgrade"
		command.nodeId = selected
	busy = true
	pending = "command"
	var err := request.request(base_url+"/api/command",PackedStringArray(["Content-Type: application/json"]),HTTPClient.METHOD_POST,JSON.stringify({"id":session_id,"command":command}))
	if err != OK:
		busy = false
		status.text = "Bridge request failed"

func _toggle_walk() -> void:
	walking = not walking
	if not walking:
		if is_instance_valid(walk_root):
			walk_root.queue_free()
		camera.projection = Camera3D.PROJECTION_ORTHOGONAL
		update_camera()
		status.text = "Strategic camera"
		return
	walk_root = Node3D.new()
	add_child(walk_root)
	var source := NavigationMeshSourceGeometryData3D.new()
	var nav := NavigationMesh.new()
	nav.cell_size = 0.05
	nav.cell_height = 0.025
	nav.agent_radius = 0.10
	nav.agent_height = 0.35
	nav.agent_max_climb = 0.075
	nav.agent_max_slope = 35
	for mesh in ground_meshes:
		if not is_instance_valid(mesh) or not mesh.mesh:
			continue
		var body := StaticBody3D.new()
		var shape := CollisionShape3D.new()
		shape.shape = mesh.mesh.create_trimesh_shape()
		body.add_child(shape)
		walk_root.add_child(body)
		body.global_transform = mesh.global_transform
		if mesh.has_meta("nav_ground"):
			source.add_faces(mesh.mesh.get_faces(),mesh.global_transform)
	for s in scene_structures:
		var body := StaticBody3D.new()
		var shape := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(0.46,0.55,0.46) if s.asset == "city" else Vector3(0.34,0.4,0.34)
		shape.shape = box
		body.add_child(shape)
		walk_root.add_child(body)
		body.position = point([s.x,s.y,s.z])+Vector3.UP*box.size.y*0.5
		var obstacle := BoxMesh.new()
		obstacle.size = box.size
		source.add_faces(obstacle.get_faces(),body.global_transform)
	var region := NavigationRegion3D.new()
	region.navigation_mesh = nav
	NavigationServer3D.bake_from_source_geometry_data(nav,source)
	walk_root.add_child(region)
	walker = CharacterBody3D.new()
	var collider := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.075
	capsule.height = 0.34
	collider.shape = capsule
	collider.position.y = 0.17
	walker.add_child(collider)
	walk_root.add_child(walker)
	var spawn := Vector3(0,1.5,0)
	if not scene_structures.is_empty():
		var s: Dictionary = scene_structures[0]
		spawn = point([s.x,s.y,s.z])+Vector3(0.55,1.0,0)
	walker.position = spawn
	_asset("farmer",Vector3.ZERO,0.39,walker)
	agent = NavigationAgent3D.new()
	agent.path_desired_distance = 0.08
	agent.target_desired_distance = 0.1
	walker.add_child(agent)
	agent.target_position = spawn
	walk_yaw = 0
	walk_pitch = 0.38
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	status.text = "Walk study · WASD move · click to navigate · right drag orbit · P return"

func _physics_process(delta: float) -> void:
	if not walking or not is_instance_valid(walker):
		return
	var axis := Vector2.ZERO
	if Input.is_physical_key_pressed(KEY_W): axis.y -= 1
	if Input.is_physical_key_pressed(KEY_S): axis.y += 1
	if Input.is_physical_key_pressed(KEY_A): axis.x -= 1
	if Input.is_physical_key_pressed(KEY_D): axis.x += 1
	var direction := Vector3.ZERO
	if axis.length_squared() > 0:
		direction = Vector3(axis.x,0,axis.y).normalized().rotated(Vector3.UP,walk_yaw)
		agent.target_position = walker.position
	elif not agent.is_navigation_finished() and NavigationServer3D.map_get_iteration_id(agent.get_navigation_map()) > 0:
		direction = walker.position.direction_to(agent.get_next_path_position())
		direction.y = 0
	walker.velocity.x = direction.x*0.7
	walker.velocity.z = direction.z*0.7
	walker.velocity.y -= 3.0*delta
	walker.move_and_slide()
	if direction.length_squared() > 0.01:
		walker.rotation.y = atan2(-direction.x,-direction.z)

func _follow_walk() -> void:
	if not is_instance_valid(walker):
		return
	var focus := walker.position+Vector3.UP*0.22
	var offset := Vector3(sin(walk_yaw)*cos(walk_pitch),sin(walk_pitch),cos(walk_yaw)*cos(walk_pitch))*1.65
	camera.position = focus+offset
	camera.look_at(focus)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_P:
		_toggle_walk()
		return
	if walking:
		if event is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
			walk_yaw -= event.relative.x*0.005
			walk_pitch = clampf(walk_pitch+event.relative.y*0.005,0.1,1.2)
		if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
			var origin := camera.project_ray_origin(event.position)
			var end := origin+camera.project_ray_normal(event.position)*20
			var query := PhysicsRayQueryParameters3D.create(origin,end)
			query.exclude = [walker.get_rid()]
			var hit := get_world_3d().direct_space_state.intersect_ray(query)
			if not hit.is_empty():
				agent.target_position = hit.position
		return
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_RIGHT:
			orbiting = event.pressed
		if event.button_index == MOUSE_BUTTON_MIDDLE:
			panning = event.pressed
		if event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
			_click(event.position)
		if event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_UP:
			distance = maxf(3,distance*0.9)
		if event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			distance = minf(90,distance*1.1)
	elif event is InputEventMouseMotion:
		if orbiting:
			yaw -= event.relative.x*0.005
			pitch = clampf(pitch+event.relative.y*0.005,0.12,1.5)
		if panning and camera:
			var scale_factor := camera.size/get_viewport().get_visible_rect().size.y
			target += (-camera.global_basis.x*event.relative.x+Vector3(camera.global_basis.z.x,0,camera.global_basis.z.z)*-event.relative.y)*scale_factor
	elif event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_1: distance = 22; pitch = 0.78
			KEY_2: distance = 10; pitch = 0.65
			KEY_3: distance = 5; pitch = 0.3
			KEY_H: hud.visible = not hud.visible
			KEY_G:
				if is_instance_valid(markers_root): markers_root.visible = not markers_root.visible
			KEY_N: set_weather(0 if night else 1); weather_field.select(0 if not night else 1)
			KEY_R: set_weather(0 if storm else 2); weather_field.select(0 if not storm else 2)
			KEY_M:
				sound_enabled = not sound_enabled
				if is_instance_valid(audio_root):
					for player in audio_root.get_children():
						player.playing = sound_enabled
			KEY_C: capture()
			KEY_B: start_benchmark()
	update_camera()

func _process(delta: float) -> void:
	clock += delta
	if walking:
		_follow_walk()
	if movie_frames > 0:
		yaw += delta*0.14
		update_camera()
		movie_frames -= 1
		if movie_frames == 0:
			get_tree().quit()
	for mover in movers:
		if is_instance_valid(mover.node):
			var t: float = clock*0.8+float(mover.phase)
			mover.node.position = Vector3(mover.origin)+Vector3(sin(t)*0.10,0,cos(t)*0.08)
	for i in range(animated.size()):
		if is_instance_valid(animated[i]):
			animated[i].rotation.x = sin(clock*1.3+i)*0.025
			animated[i].rotation.z = cos(clock*1.1+i)*0.018
	if benchmark:
		var now := Time.get_ticks_usec()
		if last_frame_us > 0:
			frame_times.append(float(now-last_frame_us)/1000.0)
		last_frame_us = now
		if Time.get_ticks_msec()-bench_start > 10000:
			finish_benchmark()

func capture() -> void:
	var path := "user://hexland-capture.png"
	get_viewport().get_texture().get_image().save_png(path)
	status.text = "Captured "+ProjectSettings.globalize_path(path)

func start_benchmark() -> void:
	frame_times.clear()
	last_frame_us = 0
	bench_start = Time.get_ticks_msec()
	benchmark = true
	status.text = "Sampling 10 seconds…"

func finish_benchmark() -> void:
	benchmark = false
	frame_times.sort()
	if frame_times.is_empty():
		return
	var n := frame_times.size()
	var report := {"renderer":RenderingServer.get_current_rendering_method(),"adapter":RenderingServer.get_video_adapter_name(),"seed":seed_field.value,"radius_index":radius_field.selected,"frames":n,"p50_ms":frame_times[int((n-1)*0.5)],"p95_ms":frame_times[int((n-1)*0.95)],"p99_ms":frame_times[int((n-1)*0.99)],"draw_calls":Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),"memory_bytes":OS.get_static_memory_usage(),"video_bytes":Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED),"load_ms":scene_load_ms}
	var f := FileAccess.open("user://benchmark.json",FileAccess.WRITE)
	f.store_string(JSON.stringify(report,"  "))
	status.text = "Benchmark saved to "+ProjectSettings.globalize_path("user://benchmark.json")
	if OS.has_environment("HEXLAND_CAPTURE"):
		var out := FileAccess.open(OS.get_environment("HEXLAND_CAPTURE")+"-benchmark.json",FileAccess.WRITE)
		out.store_string(JSON.stringify(report,"  "))
		out.close()
		get_tree().quit()

func _percentiles(values: Array[float]) -> Dictionary:
	if values.is_empty():
		return {}
	values.sort()
	var n := values.size()-1
	return {"p50":values[int(n*0.5)],"p95":values[int(n*0.95)],"p99":values[int(n*0.99)]}

func _lighting_benchmark() -> void:
	print("Starting native lighting benchmark")
	var rid := get_viewport().get_viewport_rid()
	RenderingServer.viewport_set_measure_render_time(rid,true)
	Engine.max_fps = 0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	var results: Array = []
	for repeat in range(2):
		for feature in range(6):
			print("Lighting sample ",repeat," / ",feature)
			_lighting_feature(feature)
			await get_tree().create_timer(1.0).timeout
			var frames: Array[float] = []
			var cpu: Array[float] = []
			var gpu: Array[float] = []
			var start := Time.get_ticks_usec()
			var previous := start
			while Time.get_ticks_usec()-start < 2000000:
				await get_tree().process_frame
				var now := Time.get_ticks_usec()
				frames.append((now-previous)/1000.0)
				previous = now
				cpu.append(RenderingServer.viewport_get_measured_render_time_cpu(rid))
				gpu.append(RenderingServer.viewport_get_measured_render_time_gpu(rid))
			results.append({"repeat":repeat,"feature":feature,"frames":frames.size(),"frame_ms":_percentiles(frames),"render_cpu_ms":_percentiles(cpu),"gpu_ms":_percentiles(gpu)})
	var f := FileAccess.open(OS.get_environment("HEXLAND_CAPTURE")+"-lighting.json",FileAccess.WRITE)
	f.store_string(JSON.stringify({"adapter":RenderingServer.get_video_adapter_name(),"renderer":RenderingServer.get_current_rendering_method(),"resolution":str(get_viewport().size),"results":results},"  "))
	f.close()
	get_tree().quit()

func _automate() -> void:
	# Native window capture and sampling. No headless renderer is used.
	await get_tree().create_timer(5.0).timeout
	var base := OS.get_environment("HEXLAND_CAPTURE")
	hud.visible = false
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(base+"-strategic.png")
	markers_root.visible = false
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(base+"-day.png")
	set_weather(1)
	await get_tree().create_timer(2.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(base+"-night.png")
	set_weather(2)
	await get_tree().create_timer(2.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(base+"-rain.png")
	set_weather(3)
	await get_tree().create_timer(2.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(base+"-overcast.png")
	set_weather(4)
	await get_tree().create_timer(2.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(base+"-golden.png")
	set_weather(0)
	distance = 6
	pitch = 0.55
	update_camera()
	await get_tree().create_timer(2.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(base+"-settlement.png")
	if OS.has_environment("HEXLAND_WALK_TEST"):
		_toggle_walk()
		await get_tree().create_timer(3.0).timeout
		var walk_start := walker.position
		agent.target_position = walker.position + Vector3(0.6,0,0.3)
		await get_tree().create_timer(3.0).timeout
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(base+"-character.png")
		print("Walk study position ",walker.position," displacement ",walk_start.distance_to(walker.position)," navigation finished ",agent.is_navigation_finished())
		_toggle_walk()
	distance = 14
	pitch = 0.78
	yaw = 0.65
	update_camera()
	hud.visible = true
	if OS.has_environment("HEXLAND_LIGHTING_BENCH"):
		await _lighting_benchmark()
		return
	start_benchmark()
