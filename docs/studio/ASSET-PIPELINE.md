# Asset pipeline

1. Check the [tool registry](TOOL-REGISTRY.md) and existing HexLand assets.
2. Verify the license for each source and record attribution and revision.
3. Refine in Blender when scale, silhouette or materials need adjustment.
4. Preserve editable source, export repeatably and import with the shared palette.
5. Check pivot, orientation, physical scale, material, collision and LOD.
6. Place through the shared PCG graph, keeping resource and topology data intact.
7. Capture the actual scene, inspect it independently and record timing.

The woodland workflow and its limitations are recorded in
[Woodland variants](../../experiments/engine-evaluation/unreal/migration/WOODLAND-VARIANTS.md).
The import script and Blender generator live in the Unreal migration folder.
Source-derived variants need visual review before replacing approved assets.
