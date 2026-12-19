extends Node3D
# Unverified until run with Godot 4.8. All coordinates in the export are Z-up.
var camera: Camera3D
var target := Vector3.ZERO
var yaw := 0.65
var pitch := 0.8
var distance := 22.0
var dragging := false
var sun: DirectionalLight3D
var environment: Environment
var rainy := false
var drops: GPUParticles3D

func point(p: Array) -> Vector3:
	return Vector3(float(p[0]), float(p[2]), -float(p[1]))

func add_surface(data: Dictionary, color: Color) -> void:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for tri in data["triangles"]:
		# Axis conversion preserves handedness.
		for index in tri:
			tool.add_vertex(point(data["vertices"][int(index)]))
	tool.generate_normals()
	var mesh := MeshInstance3D.new()
	mesh.mesh = tool.commit()
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.9
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mesh.material_override = mat
	add_child(mesh)

func bounds_of(node: Node3D, parent_transform: Transform3D = Transform3D.IDENTITY) -> AABB:
	var t := parent_transform * node.transform
	var result := AABB()
	var found := false
	if node is MeshInstance3D and node.mesh:
		result = t * node.mesh.get_aabb()
		found = true
	for child in node.get_children():
		if child is Node3D:
			var b := bounds_of(child, t)
			if b.size.length_squared() > 0:
				result = result.merge(b) if found else b
				found = true
	return result

func add_asset(key: String, p: Array, size_hint: float) -> void:
	var path := "res://generated/" + key + ".glb"
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(path, state) != OK:
		push_warning("Unable to load " + path)
		return
	var model := doc.generate_scene(state)
	if not model:
		return
	var box := bounds_of(model)
	var factor := size_hint / maxf(0.001, maxf(box.size.x, maxf(box.size.y, box.size.z)))
	var holder := Node3D.new()
	holder.scale = Vector3.ONE * factor
	holder.position = point(p)
	add_child(holder)
	model.position -= Vector3(box.get_center().x, box.position.y, box.get_center().z)
	holder.add_child(model)

func _ready() -> void:
	var file := FileAccess.open("res://generated/scene.json", FileAccess.READ)
	if not file:
		push_error("Run node experiments/engine-evaluation/prepare.mjs first")
		return
	var data: Dictionary = JSON.parse_string(file.get_as_text())
	var palette := {"mountain":"#75818a","clay":"#bf7950","forest":"#487245","farmland":"#bd9a43","pasture":"#94b75e","lake":"#438ea4","desert":"#d3b47b"}
	var tiles := {}
	for tile in data["tiles"]:
		tiles[tile["id"]] = tile
	for mesh in data["meshes"]:
		add_surface(mesh, Color(palette[tiles[mesh["tileId"]]["terrain"]]))
	for river in data["rivers"]:
		add_surface(river, Color("#397f91"))
	var water := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(80, 80)
	var water_mat := StandardMaterial3D.new()
	water_mat.albedo_color = Color("#438ea4")
	water_mat.roughness = 0.35
	plane.material = water_mat
	water.mesh = plane
	water.position.y = -0.07
	add_child(water)
	for road in data["roads"]:
		var a := point(road["from"])
		var b := point(road["to"])
		var segment := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(a.distance_to(b), 0.12 if road.get("bridge", false) else 0.035, 0.24 if road.get("bridge", false) else 0.12)
		var road_mat := StandardMaterial3D.new()
		road_mat.albedo_color = Color("#a9987b")
		box.material = road_mat
		segment.mesh = box
		add_child(segment)
		segment.position = (a + b) * 0.5 + Vector3.UP * 0.06
		segment.quaternion = Quaternion(Vector3.RIGHT, (b-a).normalized())
	for s in data["structures"]:
		add_asset(s["asset"], [s["x"], s["y"], s["z"]], 1.05 if s["asset"] == "city" else 0.72)
	for s in data["instances"]:
		add_asset(s["asset"], [s["x"], s["y"], s["z"]], float(s["size"]))
	var tree_mesh := CylinderMesh.new()
	tree_mesh.top_radius = 0
	tree_mesh.bottom_radius = 0.14
	tree_mesh.height = 0.48
	var tree_mat := StandardMaterial3D.new()
	tree_mat.albedo_color = Color("#37633e")
	tree_mesh.material = tree_mat
	var trees := MultiMesh.new()
	trees.transform_format = MultiMesh.TRANSFORM_3D
	trees.mesh = tree_mesh
	var forest := []
	for tile in data["tiles"]:
		if tile["terrain"] == "forest":
			forest.append(tile)
	trees.instance_count = forest.size() * 13
	var i := 0
	for tile in forest:
		for j in range(13):
			var a := j * 2.399 + float(tile["q"]) * 0.7
			var r := 0.68 * sqrt((j + 0.5) / 13.0)
			var c: Dictionary = tile["center"]
			var pos := Vector3(float(c["x"]) + cos(a) * r, 0.28, -float(c["y"]) - sin(a) * r)
			trees.set_instance_transform(i, Transform3D(Basis.IDENTITY, pos))
			i += 1
	var forest_node := MultiMeshInstance3D.new()
	forest_node.multimesh = trees
	add_child(forest_node)
	var env_node := WorldEnvironment.new()
	environment = Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("#88b9c9")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#fff3dd")
	environment.ambient_light_energy = 1.0
	env_node.environment = environment
	add_child(env_node)
	sun = DirectionalLight3D.new()
	sun.light_energy = 2.1
	sun.shadow_enabled = true
	add_child(sun)
	sun.look_at(Vector3(0,0,0) + Vector3(4,-10,-6), Vector3.UP)
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 16
	add_child(camera)
	update_camera()
	var label := Label.new()
	label.text = "HexLand engine lab | Drag to orbit · wheel zoom · 1/2/3 scale · N night"
	label.position = Vector2(12, 12)
	add_child(label)

func update_camera() -> void:
	if not camera:
		return
	camera.size = distance * 16.0 / 22.0
	camera.position = target + Vector3(sin(yaw)*cos(pitch), sin(pitch), cos(yaw)*cos(pitch)) * distance
	camera.look_at(target, Vector3.UP)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			dragging = event.pressed
		if event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_UP:
			distance = maxf(2, distance * 0.9)
		if event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			distance = minf(80, distance * 1.1)
	elif event is InputEventMouseMotion and dragging:
		yaw -= event.relative.x * 0.005
		pitch = clampf(pitch + event.relative.y * 0.005, 0.12, 1.5)
	elif event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_1: distance = 22; pitch = 0.8
			KEY_2: distance = 10; pitch = 0.65
			KEY_3: distance = 5; pitch = 0.3
			KEY_N:
				sun.light_energy = 0.35 if sun.light_energy > 1 else 2.1
				environment.background_color = Color("#24364d") if sun.light_energy < 1 else Color("#88b9c9")
	update_camera()
