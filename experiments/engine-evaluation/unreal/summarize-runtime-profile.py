"""Summarize the final 300 frames of a native Unreal CSV capture."""
import csv, json, math, statistics, sys

csv.field_size_limit(10_000_000)
with open(sys.argv[1], newline='') as f:
    rows = []
    for row in csv.DictReader(f):
        try:
            frame = float(row['FrameTime'])
            if math.isfinite(frame) and frame > 0:
                rows.append(row)
        except (KeyError, ValueError, TypeError):
            pass
sample = rows[-300:]
result = {'sampleFrames': len(sample), 'capturedFrames': len(rows), 'units': 'milliseconds except draw calls'}
for key in ('FrameTime', 'GameThreadTime', 'RenderThreadTime', 'GPUTime', 'RHI/DrawCalls'):
    values = []
    for row in sample:
        try:
            value = float(row[key])
            if math.isfinite(value):
                values.append(value)
        except (KeyError, ValueError, TypeError):
            pass
    if not values or (key == 'RHI/DrawCalls' and not any(values)):
        result[key] = {'status': 'unavailable'}
        continue
    values.sort()
    result[key] = {'mean': statistics.mean(values), **{
        label: values[int((len(values)-1)*p)] for label,p in (('p50',.5),('p95',.95),('p99',.99))}}
print(json.dumps(result, indent=2))
