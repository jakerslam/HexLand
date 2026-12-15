import type { Object3D } from 'three';

export interface EntityRegistryStats {
  created: number;
  replaced: number;
  removed: number;
  retained: number;
}

interface Entry<T extends Object3D> {
  signature: string;
  object: T;
}

/**
 * Owns scene objects by stable simulation identity. Reconciliation is proportional
 * to the entity set and never touches an object whose signature is unchanged.
 * Resource disposal stays with the caller so shared geometry/materials are safe.
 */
export class EntityRegistry<T extends Object3D> {
  private readonly entries = new Map<string, Entry<T>>();
  private stats: EntityRegistryStats = { created: 0, replaced: 0, removed: 0, retained: 0 };

  constructor(
    private readonly attach: (object: T) => void,
    private readonly detach: (object: T) => void,
    private readonly dispose?: (object: T) => void,
  ) {}

  reconcile<E>(
    entities: Iterable<E>,
    getId: (entity: E) => string,
    getSignature: (entity: E) => string,
    create: (entity: E) => T,
  ): EntityRegistryStats {
    this.stats = { created: 0, replaced: 0, removed: 0, retained: 0 };
    const seen = new Set<string>();

    for (const entity of entities) {
      const id = getId(entity);
      seen.add(id);
      const signature = getSignature(entity);
      const current = this.entries.get(id);
      if (current?.signature === signature) {
        this.stats.retained++;
        continue;
      }

      const object = create(entity);
      this.attach(object);
      if (current) {
        this.detach(current.object);
        this.dispose?.(current.object);
        this.stats.replaced++;
      } else {
        this.stats.created++;
      }
      this.entries.set(id, { signature, object });
    }

    for (const [id, entry] of this.entries) {
      if (seen.has(id)) continue;
      this.detach(entry.object);
      this.dispose?.(entry.object);
      this.entries.delete(id);
      this.stats.removed++;
    }
    return this.getStats();
  }

  get(id: string): T | undefined {
    return this.entries.get(id)?.object;
  }

  get size(): number {
    return this.entries.size;
  }

  getStats(): EntityRegistryStats {
    return { ...this.stats };
  }

  clear(): void {
    for (const { object } of this.entries.values()) {
      this.detach(object);
      this.dispose?.(object);
    }
    this.stats.removed += this.entries.size;
    this.entries.clear();
  }
}
