export interface VesselConfig {
  maxSpeed:number;
  acceleration:number;
  mass:number;
  forwardDrag:number;
  lateralResistance:number;
  rudderEffectiveness:number;
  maxTurnRate:number;
  angularDamping:number;
  windSpeed:number;
  upwindNoGoAngle:number;
  sailingPolar:readonly (readonly [angleDegrees:number,speedScale:number])[];
  buoyancyDamping:number;
  maximumPitch:number;
  maximumRoll:number;
  wakeWidth:number;
  wakeLifetime:number;
  collisionClearance:number;
}

export interface VesselState {
  x:number;y:number;heading:number;
  velocityX:number;velocityY:number;
  angularVelocity:number;
  desiredHeading:number;
  propulsion:number;
}

export interface WakePoint {x:number;y:number;time:number;speed:number}

export type NavigationState='Cruising'|'AvoidingCollision'|'ApproachingCoast'|'Recovering';
