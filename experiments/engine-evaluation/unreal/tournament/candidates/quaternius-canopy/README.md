# Woodland canopy intake: Quaternius Stylized Nature MegaKit (Standard)

Acquired from the [author's free itch.io download](https://quaternius.itch.io/stylized-nature-megakit), upload dated July 30, 2024. The Standard archive has 68 glTF models. Its included license dedicates the assets under CC0 1.0; the original notice is preserved. This is not Ultimate Stylized Nature, the original KayKit canopy, or the paid Unreal project. No purchases.

Download the Standard ZIP from the author's listing and run:

```sh
python3 prepare.py 'Stylized Nature MegaKit[Standard].zip' /tmp/hex-canopy-candidate
```

The extractor pins the reviewed ZIP and copies the unmodified glTF sources and referenced materials. Blender 4.3.2 opened all three individually; see the measured bounds and material inventory in [inspection.json](inspection.json). No scene or default was changed.

| Candidate | Role | Triangles | Material slots |
| --- | --- | ---: | ---: |
| CommonTree_3 | Tall broadleaf canopy, test first | 3,505 | 2 |
| CommonTree_1 | Broader lower companion | 6,265 | 2 |
| Fern_1 | Ground-level understory | 288 | 1 |

Both trees share bark, normal map and leaf atlas. The glTF foliage materials use alpha masks. In Unreal, confirm the leaf clip thresholds and two-sided foliage and verify terrain contact (source roots extend about 24 cm below the origin on both trees). Test a small opt-in patch at existing canopy locations; keep the established PCG placement and currently approved presentation untouched. First compare the existing Woodland v7 and external v5 on the same machine; try an asset swap only if the comparison finds a canopy deficit. Require matched scenic and strategic views and frame-time data before adoption. Blender import is not Unreal integration.
