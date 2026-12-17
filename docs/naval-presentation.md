# Naval presentation

The renderer consumes the engine's resolved fortress encounters. It animates
removed ships through submersion, with localized fire, sail wear and temporary
floating debris. Surviving ships on the connected route regroup briefly.
Fortress scorch marks, rubble and wind-driven smoke reflect remaining defenses.
Presentation clocks and effects are independent of authoritative state and
are released after the aftermath. Reduced motion and paused animation skip
these sequences.

The current pirate scenario resolves encounters immediately. It does not
provide an unresolved battle that persists between turns. Presentation does not
add combat rounds or alter outcomes.

## Separate backlog item — fictional naval visual effects

Add a cosmetic event-driven sequence for scripted cannon discharge, brief
muzzle flash and smoke, decorative cannonball meshes on authored paths, and
scripted water and hull impacts. Synchronize these visuals with authoritative
events, keep effects bounded and respect reduced motion. This remains
unimplemented. Any future persistent encounter phases also require an
authoritative unresolved encounter from a supported ruleset.
