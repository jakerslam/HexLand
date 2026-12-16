import type {VesselConfig} from './types';

/** Tunable decorative sailboat values, in renderer world units and seconds. */
export const CLASSIC_SAILBOAT:VesselConfig={
  maxSpeed:.2,acceleration:.12,mass:1.1,forwardDrag:.13,lateralResistance:3.8,
  rudderEffectiveness:1.25,maxTurnRate:.62,angularDamping:2.4,windSpeed:.75,
  upwindNoGoAngle:Math.PI/4,
  sailingPolar:[[0,.04],[30,.12],[45,.4],[60,.72],[90,1],[120,1],[150,.82],[180,.68]],
  buoyancyDamping:4.5,maximumPitch:.055,maximumRoll:.07,wakeWidth:.055,wakeLifetime:16,collisionClearance:.82,
};

export function vesselConfig(overrides:Partial<VesselConfig>={}):VesselConfig{return{...CLASSIC_SAILBOAT,...overrides};}
