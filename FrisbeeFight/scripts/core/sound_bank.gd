class_name SoundBank
extends RefCounted

# All audio is synthesised at runtime, so there are no asset files or licences
# to manage. Streams are cached after first generation.

const RATE := 22050

static var _cache := {}


static func _make(samples: PackedFloat32Array, loop := false) -> AudioStreamWAV:
	var data := PackedByteArray()
	data.resize(samples.size() * 2)
	for index in samples.size():
		data.encode_s16(index * 2, int(clampf(samples[index], -1.0, 1.0) * 30000.0))
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = RATE
	wav.stereo = false
	wav.data = data
	if loop:
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_begin = 0
		wav.loop_end = samples.size()
	return wav


static func _noise(count: int, seed_value: int) -> PackedFloat32Array:
	var random := RandomNumberGenerator.new()
	random.seed = seed_value
	var out := PackedFloat32Array()
	out.resize(count)
	for index in count:
		out[index] = random.randf_range(-1.0, 1.0)
	return out


static func _lowpass_circular(samples: PackedFloat32Array, amount: float) -> PackedFloat32Array:
	var out := samples.duplicate()
	var state := 0.0
	for pass_index in 2:
		for index in out.size():
			state += (out[index] - state) * amount
			out[index] = state
	return out


static func wind_loop() -> AudioStreamWAV:
	if _cache.has("wind"):
		return _cache["wind"]
	var count := RATE * 2
	var base := _lowpass_circular(_noise(count, 11), 0.12)
	var peak := 0.001
	for value in base:
		peak = maxf(peak, absf(value))
	var out := PackedFloat32Array()
	out.resize(count)
	for index in count:
		var t := float(index) / float(RATE)
		out[index] = base[index] / peak * (0.75 + 0.25 * sin(TAU * 1.5 * t))
	_cache["wind"] = _make(out, true)
	return _cache["wind"]


static func grind_loop() -> AudioStreamWAV:
	if _cache.has("grind"):
		return _cache["grind"]
	var period := 100
	var cycles := 24
	var count := period * cycles
	var grit := _noise(count, 5)
	var out := PackedFloat32Array()
	out.resize(count)
	for index in count:
		var phase := float(index % period) / float(period)
		var saw := phase * 2.0 - 1.0
		var square := 1.0 if phase < 0.5 else -1.0
		var sine := sin(TAU * phase)
		out[index] = saw * 0.42 + square * 0.18 + sine * 0.25 + grit[index] * 0.3
	_cache["grind"] = _make(out, true)
	return _cache["grind"]


static func hit(heavy := false) -> AudioStreamWAV:
	var key := "hit_heavy" if heavy else "hit_light"
	if _cache.has(key):
		return _cache[key]
	var seconds := 0.5 if heavy else 0.28
	var count := int(RATE * seconds)
	var grit := _lowpass_circular(_noise(count, 21), 0.45 if heavy else 0.8)
	var out := PackedFloat32Array()
	out.resize(count)
	var phase := 0.0
	for index in count:
		var t := float(index) / float(RATE)
		var frequency := (110.0 if heavy else 190.0) * exp(-t * 9.0) + 40.0
		phase += TAU * frequency / float(RATE)
		var envelope := exp(-t * (7.0 if heavy else 14.0))
		out[index] = (sin(phase) * 0.9 + grit[index] * 1.6 * exp(-t * 22.0)) * envelope
	_cache[key] = _make(out)
	return _cache[key]


static func boost() -> AudioStreamWAV:
	if _cache.has("boost"):
		return _cache["boost"]
	var count := int(RATE * 0.7)
	var grit := _lowpass_circular(_noise(count, 33), 0.3)
	var out := PackedFloat32Array()
	out.resize(count)
	var phase := 0.0
	for index in count:
		var t := float(index) / float(RATE)
		var frequency := 160.0 + 1500.0 * pow(t / 0.7, 2.0)
		phase += TAU * frequency / float(RATE)
		var envelope := sin(PI * minf(t / 0.7, 1.0)) * 0.9
		out[index] = (sin(phase) * 0.5 + grit[index] * 0.9) * envelope
	_cache["boost"] = _make(out)
	return _cache["boost"]


static func shot(low := false) -> AudioStreamWAV:
	var key := "shot_low" if low else "shot"
	if _cache.has(key):
		return _cache[key]
	var count := int(RATE * 0.22)
	var grit := _lowpass_circular(_noise(count, 44), 0.6)
	var out := PackedFloat32Array()
	out.resize(count)
	var phase := 0.0
	for index in count:
		var t := float(index) / float(RATE)
		var frequency := (500.0 if not low else 260.0) * exp(-t * 14.0) + 90.0
		phase += TAU * frequency / float(RATE)
		out[index] = (sin(phase) * 0.7 + grit[index] * 0.7) * exp(-t * 16.0)
	_cache[key] = _make(out)
	return _cache[key]


static func chime() -> AudioStreamWAV:
	if _cache.has("chime"):
		return _cache["chime"]
	var count := int(RATE * 0.8)
	var out := PackedFloat32Array()
	out.resize(count)
	var notes := [660.0, 880.0, 1320.0]
	for index in count:
		var t := float(index) / float(RATE)
		var value := 0.0
		for note_index in notes.size():
			var start: float = 0.09 * float(note_index)
			if t >= start:
				value += sin(TAU * float(notes[note_index]) * (t - start)) * exp(-(t - start) * 5.0)
		out[index] = value * 0.4
	_cache["chime"] = _make(out)
	return _cache["chime"]


static func play(parent: Node, stream: AudioStream, volume_db := 0.0, pitch := 1.0) -> AudioStreamPlayer:
	if parent == null or not parent.is_inside_tree():
		return null
	var player := AudioStreamPlayer.new()
	player.stream = stream
	player.volume_db = volume_db
	player.pitch_scale = pitch
	parent.add_child(player)
	player.finished.connect(player.queue_free)
	player.play()
	return player
