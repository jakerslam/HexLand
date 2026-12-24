"""Verify exact bridge river sections before comparing material-only candidates."""
import json
import math
from pathlib import Path
import sys

data = json.loads(Path(sys.argv[1]).read_text())
assert data['seed'] == 123 and data['rivers'], 'Use the seed-123 rivers fixture'
for index, river in enumerate(data['rivers']):
    vertices = river['vertices']
    assert len(vertices) % 5 == 0 and all(len(v) == 3 and all(math.isfinite(x) for x in v) for v in vertices)
    references = {}
    for section in ('water', 'banks'):
        triangles = river[section]
        assert len(triangles) == 4 * (len(vertices)//5 - 1)
        refs = set()
        for face in triangles:
            assert len(face) == 3 and len(set(face)) == 3 and all(isinstance(i, int) and 0 <= i < len(vertices) for i in face)
            a,b,c = (vertices[i] for i in face)
            # UE Point flips Y; the clockwise face order is preserved.
            assert (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]) > 0, (section, face)
            refs.update(face)
        references[section] = refs
    banks_only = references['banks'] - references['water']
    assert len(banks_only) == 2 * (len(vertices)//5)
    print(f'River {index}: {len(vertices)} vertices, {len(river["banks"])} bank triangles; {len(banks_only)} bank-only vertices absent from water tangent inputs.')
