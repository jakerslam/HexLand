# Technical reuse review

## Three.js

HexLand uses the installed Three.js 0.172 renderer and its [MIT license](https://github.com/mrdoob/three.js/blob/r172/LICENSE). The package retains its license in the dependency distribution. No additional rendering framework is introduced.

- [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) is used for repeated vegetation and crops. Shared geometry and instance transforms preserve placement identities. Update bounds when transforms change.
- [Material](https://threejs.org/docs/pages/Material.html) supplies the shader compilation hook used for terrain blending and wind. Shader changes are version-sensitive and require browser compilation checks when upgrading Three.js.
- [LOD](https://threejs.org/docs/pages/LOD.html) provides distance and hysteresis switching. HexLand's orthographic strategy camera changes zoom, so the crop layer selects shared geometry by zoom with hysteresis instead of using camera distance or creating an LOD object per stalk.
- The existing graph traversal and bounded actor pools use project-specific rules and coordinates. A general navigation framework would add integration and licensing overhead without replacing authoritative connectivity checks.

## Blender and glTF

The [glTF exporter](https://github.com/KhronosGroup/glTF-Blender-IO) is supplied with Blender. The [glTF coordinate convention](https://registry.khronos.org/3DCommerce/AssetCreation/specs/1.0/AssetCreationGuidelines.pdf) uses Y-up. The timber stack source uses Blender Z-up and the runtime rotates its exported scene into the board plane. The editable source and regeneration script are retained. Original project art requires no third-party attribution.

Existing third-party asset licenses remain recorded in the [Art Bible](art-bible.md) and [audio source ledger](../apps/web/public/audio/ASSET-SOURCES.md). Review licenses and provenance before introducing new external assets. Recheck shader hooks, asset orientation and benchmark results when updating Three.js or Blender.

## Mesh optimization

[meshoptimizer](https://github.com/zeux/meshoptimizer) 0.18.1 is MIT licensed. Its WebAssembly simplifier runs during asset preparation in `scripts/generate-asset-lods.mjs`. Generated index subsets preserve original vertices, materials and animation tracks. The runtime switches village and city indices with zoom hysteresis. The original source assets remain unchanged. Ship simplification saved less than two percent of triangles, so it was rejected for runtime use. The dependency and its license remain in the development dependency distribution.
