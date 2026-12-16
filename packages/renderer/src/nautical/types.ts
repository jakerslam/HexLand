export interface VesselConfig {
  maxSpeed:number;
  acceleration:number;
  mass:number;
  forwardDrag:number;
  lateralResistance:number;
  rudderEffectiveness:number;
  maxTurnRate:number;
  hullLength:number;
  hullWidth:number;
  safetyMargin:number;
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

export interface WakePoint {x:number;y:number;time:number;speed:number;heading?:number}

export type NavigationState='Cruising'|'AvoidingCollision'|'ApproachingCoast'|'Recovering';

export interface NavigationWaypoint {x:number;y:number}
export interface NavigationRoute {waypoints:NavigationWaypoint[];direction:1|-1;radius:number}
export interface NavigationRecovery {startedAt:number;startX:number;startY:number;lastProgressAt:number;lastProgressDistance:number;lastX:number;lastY:number;recoveryUntil:number;stuckEvents:number;successfulRecoveries:number;failedRecoveries:number}
