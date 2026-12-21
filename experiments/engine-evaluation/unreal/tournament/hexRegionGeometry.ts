/** Geometry helpers for the flat-top axial grid used by standard maps. */
export const HEX_REGION_SIDE_SAMPLES = 6;

export function flatTopHexRadialEdge(angle: number): number {
  const sector = Math.PI / 3;
  return Math.cos(Math.PI / 6) / Math.cos((angle % sector) - Math.PI / 6);
}

export function flatTopHexPoint(
  center: readonly [number, number],
  angle: number,
  ring: number,
  radius = 1,
): readonly [number, number] {
  const distance = radius * ring * flatTopHexRadialEdge(angle);
  return [center[0] + Math.cos(angle) * distance, center[1] + Math.sin(angle) * distance];
}
