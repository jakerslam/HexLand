import type {VesselConfig} from './types';

/** Tunable decorative sailboat values, in renderer world units and seconds. */
export const CLASSIC_SAILBOAT:VesselConfig={
  maxSpeed:.17,acceleration:.105,mass:1.1,forwardDrag:.11,lateralResistance:3.8,
  rudderEffectiveness:.48,maxTurnRate:.18,angularDamping:1.15,windSpeed:.75,
  upwindNoGoAngle:Math.PI/4,
  sailingPolar:[[0,.04],[30,.12],[45,.4],[60,.72],[90,1],[120,1],[150,.82],[180,.68]],
  hullLength:.88,hullWidth:.36,safetyMargin:.2,
  buoyancyDamping:4.5,maximumPitch:.055,maximumRoll:.07,wakeWidth:.055,wakeLifetime:16,collisionClearance:.82,
};

export function vesselConfig(overrides:Partial<VesselConfig>={}):VesselConfig{return{...CLASSIC_SAILBOAT,...overrides};}
