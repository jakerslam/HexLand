import * as THREE from 'three';

/**
 * A ground-plane ring pulse attached to a world entity or an arbitrary world
 * coordinate. Coordinates use HexLand's board plane: X/Y on the terrain, Z up.
 */
export type WorldHintAnchor =
  | { type: 'position'; x: number; y: number; z?: number }
  | { type: 'robber' }
  | { type: 'port'; portId:string }
  | { type: 'tile'; tileId: string }
  | { type: 'node' | 'structure'; nodeId: string }
  | { type: 'connection'; connectionId: string };

export interface WorldHintPulse {
  /** Stable key so the renderer can reuse the pulse mesh between updates. */
  id: string;
  anchor: WorldHintAnchor;
  /** Outer radius of the ring in world units. */
  radius?: number;
  color?: string;
  /** Duration of one expanding and fading wave. */
  periodMs?: number;
  /** Keep the indicator fixed instead of animating it. */
  pulse?: boolean;
}

type PulseEntry = { mesh: THREE.Mesh; signature: string; startedAt: number; periodMs: number; pulse:boolean; radius:number; anchor: WorldHintAnchor };
type ResolveAnchor = (anchor: WorldHintAnchor) => THREE.Vector3 | null;

/** Manages reusable, camera-independent hint pulses rendered on the board. */
export class WorldHintPulseLayer {
  private readonly entries = new Map<string, PulseEntry>();

  constructor(private readonly scene: THREE.Scene) {}

  sync(hints: readonly WorldHintPulse[], resolve: ResolveAnchor, now = performance.now()) {
    const wanted = new Set(hints.map(hint => hint.id));
    for (const [id, entry] of this.entries) {
      if (wanted.has(id)) continue;
      this.scene.remove(entry.mesh);
      entry.mesh.geometry.dispose();
      (entry.mesh.material as THREE.Material).dispose();
      this.entries.delete(id);
    }

    for (const hint of hints) {
      const radius = Math.max(.04, hint.radius ?? .34), color = hint.color ?? '#ffe36c', periodMs = Math.max(250, hint.periodMs ?? 3000),pulse=hint.pulse!==false;
      const signature = `${radius}:${color}:${periodMs}:${pulse}`;
      let entry = this.entries.get(hint.id);
      if (!entry || entry.signature !== signature) {
        if (entry) {
          this.scene.remove(entry.mesh);
          entry.mesh.geometry.dispose();
          (entry.mesh.material as THREE.Material).dispose();
        }
        const geometry = new THREE.RingGeometry(radius * .82, radius, 48), material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = `WorldHintPulse:${hint.id}`;
        mesh.renderOrder = 8;
        this.scene.add(mesh);
        entry = { mesh, signature, startedAt: now, periodMs, pulse, radius, anchor: hint.anchor };
        this.entries.set(hint.id, entry);
      }
      entry.anchor = hint.anchor;
      const position = resolve(hint.anchor);
      entry.mesh.visible = !!position;
      if (position) entry.mesh.position.copy(position);
    }
  }

  update(now: number, resolve: ResolveAnchor) {
    for (const entry of this.entries.values()) {
      if(!entry.pulse){entry.mesh.scale.set(1,1,1);(entry.mesh.material as THREE.MeshBasicMaterial).opacity=.95;const position=resolve(entry.anchor);entry.mesh.visible=!!position;if(position)entry.mesh.position.copy(position);continue;}
      const cycle = ((now - entry.startedAt) % entry.periodMs) / entry.periodMs;
      const scale = .82 + cycle * .72;
      entry.mesh.scale.set(scale, scale, 1);
      (entry.mesh.material as THREE.MeshBasicMaterial).opacity = .92 * (1 - cycle);
      const position = resolve(entry.anchor);
      entry.mesh.visible = !!position;
      if (position) entry.mesh.position.copy(position);
    }
  }

  forEachIndicator(callback:(id:string,position:THREE.Vector3,radius:number)=>void){
    for(const [id,entry] of this.entries)if(entry.mesh.visible)
      callback(id,entry.mesh.position,entry.radius*(entry.pulse?1.54:1));
  }

  dispose() {
    for (const entry of this.entries.values()) {
      this.scene.remove(entry.mesh);
      entry.mesh.geometry.dispose();
      (entry.mesh.material as THREE.Material).dispose();
    }
    this.entries.clear();
  }
}
