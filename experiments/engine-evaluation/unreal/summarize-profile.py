"""Summarize the latter half of a native Unreal CSV capture."""
import csv
import json
import math
import statistics
import sys

csv.field_size_limit(10_000_000)
with open(sys.argv[1], newline='') as f:
    reader=csv.reader(f)
    headers=next(reader)
    rows=list(reader)
# Unreal appends metadata after the captured frames.
rows=rows[:300]
rows=rows[len(rows)//2:]
result={'sample_frames':len(rows),'method':'last half of 300-frame capture, including frame cap'}
for name in ('FrameTime','GameThreadTime','RenderThreadTime','GPUTime','RHI/DrawCalls'):
    if name not in headers:
        continue
    index=headers.index(name)
    values=[]
    for row in rows:
        try:
            value=float(row[index])
            if math.isfinite(value): values.append(value)
        except (ValueError,IndexError):
            pass
    if name == 'RHI/DrawCalls' and not any(values):
        result[name]={'status':'unavailable in capture'}
        continue
    if values:
        values.sort()
        result[name]={'mean':statistics.mean(values),
                      'p50':values[int((len(values)-1)*.5)],
                      'p95':values[int((len(values)-1)*.95)],
                      'p99':values[int((len(values)-1)*.99)]}
print(json.dumps(result,indent=2))
