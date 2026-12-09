export const TILE = 256;
export type LL = [number, number];

/** lon/lat -> Web-Mercator "world pixel" at zoom z (256px tiles). */
export function toWorld(lon: number, lat: number, z: number): [number, number] {
  const s = TILE * 2 ** z;
  const r = (lat * Math.PI) / 180;
  return [((lon + 180) / 360) * s, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * s];
}
export function fromWorld(x: number, y: number, z: number): LL {
  const s = TILE * 2 ** z;
  const n = Math.PI - (2 * Math.PI * y) / s;
  return [(x / s) * 360 - 180, (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))];
}
/** metres per world pixel at a latitude and zoom */
export const mpp = (lat: number, z: number) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;
