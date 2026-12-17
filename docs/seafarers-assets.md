# Seafarers asset provenance

The merchant, warship, pirate vessel, fortress, village and twenty wonder-stage assets are original procedural Blender artwork. Editable sources live in `assets/blender/seafarers/`; optimized GLB exports live in `apps/web/public/assets/seafarers/`. No third-party or proprietary CATAN artwork is included. Per-asset triangle counts and file paths are recorded in `assets/metadata/seafarers-assets.json`.

Regenerate with Blender in background mode

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b -t 2 -P scripts/blender/build-seafarers-assets.py
```

The script uses Blender's glTF exporter. Blender source coordinates are Z-up, bow toward negative Y, with the named waterline at Z=0. The renderer converts axes and normalizes the model. The cached loader shares immutable geometry and materials across clones. Studio wireframe copies materials before modification. The art is an initial stylized production set; detailed material, LOD and visual polish validation remain pending.
