# Cavalry asset development

The first milestone provides an original editable horse, a deforming armature,
five looping gait clips, named attachment points, a separate armored rider rig with synchronized clips, and a Three.js inspection
studio. The studio is available under Studio & tools on the main menu.

## Source and export

The editable source is `assets/blender/cavalry/hexland-horse.blend`.
Run Blender 5.3 in background mode with
`--python scripts/blender/build-cavalry-horse.py` to regenerate the source and
`apps/web/public/assets/cavalry/horse.glb`. The model and animation are
original procedural artwork authored for HexLand. No third-party models or
animation clips are included.

Blender uses Z up and negative Y forward. The GLB export uses glTF Y up.
The rig includes Body, Neck, Head, Tail and paired upper, lower and hoof bones.
Named Attach empties mark the saddle, stirrups and rein positions. Animation
clips are exported as Horse_Idle, Horse_Walk, Horse_Trot, Horse_Canter and
Horse_Gallop.

## Validation and limitations

Run `pnpm --filter @hexlands/web typecheck` and
`node scripts/cavalry-browser-check.mjs` with the web dev server running on
port 4179. Set HEXLAND_URL and CHROMIUM_PATH to use another server or browser.
The browser check loads the GLB, changes gait and coat, pauses playback and
returns to the menu.

The rider source is `assets/blender/cavalry/hexland-rider.blend`. Regenerate it with `--python scripts/blender/build-cavalry-rider.py`. The rider GLB shares the horse's coordinate system and uses matching Rider_ gait clips. The studio can hide the rider for horse inspection.

The gaits are initial authored cycles. Foot locking, slope adaptation, turning,
mounting, a saddle and additional equipment, gameplay deployment and terrain movement
remain future milestones. The studio currently supports horse inspection and
coat selection. Further anatomy and animation polish is needed before
production character approval.
