/**
 * Geometría de dibujo de la grilla hexagonal (coordenadas axiales, hexágonos "pointy-top").
 * No es física: solo ubica celdas y colorea el patrón de reuso N = i² + ij + j² para el SVG.
 */
import type { Sectorization } from '../../domain/physics';

export interface HexCell {
  readonly q: number;
  readonly r: number;
  readonly x: number;
  readonly y: number;
  /** Paquete de frecuencias (0 = el de la celda central). */
  readonly colorIndex: number;
  readonly isCenter: boolean;
  /** Celda co-canal del primer anillo (a distancia D). */
  readonly isFirstRingCoChannel: boolean;
  /** Interfiere con el sector activo de la celda central. */
  readonly interferes: boolean;
}

export interface HexGrid {
  readonly cells: readonly HexCell[];
  readonly shift: { readonly i: number; readonly j: number };
  /** Distancia de reuso en unidades de radio R (= √(3N)). */
  readonly reuseDistanceR: number;
  /** Lóbulo del sector activo [rad] (null en omni). */
  readonly sector: { readonly centerRad: number; readonly halfWidthRad: number } | null;
  readonly extent: number;
}

/** (i, j) con i ≥ 1, j ≥ 0 y N = i² + ij + j² (primer par encontrado con i ≥ j). */
export function clusterShift(n: number): { i: number; j: number } {
  for (let i = 1; i * i <= n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      if (i * i + i * j + j * j === n) return { i, j };
    }
  }
  throw new RangeError(`N = ${n} no es un tamaño de clúster hexagonal`);
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Centro en píxeles de una celda de radio `size` (centro a vértice). */
export function axialToPixel(q: number, r: number, size: number): { x: number; y: number } {
  return { x: size * Math.sqrt(3) * (q + r / 2), y: size * 1.5 * r };
}

export function hexPolygonPoints(cx: number, cy: number, size: number): string {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 30);
    return `${(cx + size * Math.cos(a)).toFixed(2)},${(cy + size * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

/** Lóbulo por sectorización: 120° entre los dos primeros interferentes; 60° centrado en el primero. */
const SECTOR_LOBE: Readonly<Record<Sectorization, { readonly halfWidthRad: number; readonly offsetRad: number } | null>> = {
  omni: null,
  '120deg': { halfWidthRad: Math.PI / 3, offsetRad: Math.PI / 6 },
  '60deg': { halfWidthRad: Math.PI / 6, offsetRad: 0 },
};

/**
 * Grilla con el patrón de reuso: la clase de cada celda módulo la red co-canal generada por
 * u = (i, j) y su rotación de 60° v = (−j, i + j) (determinante N) define su paquete de frecuencias.
 */
export function buildHexGrid(n: number, sectorization: Sectorization, size = 1): HexGrid {
  const { i, j } = clusterShift(n);
  const rings = i + j + 1;
  const firstRing = [
    [i, j],
    [-j, i + j],
    [-(i + j), i],
    [-i, -j],
    [j, -(i + j)],
    [i + j, -i],
  ] as const;
  const angleOf = (q: number, r: number) => {
    const p = axialToPixel(q, r, 1);
    return Math.atan2(p.y, p.x);
  };
  const ringAngles = firstRing.map(([q, r]) => angleOf(q, r)).sort((a, b) => a - b);
  const lobe = SECTOR_LOBE[sectorization];
  const a0 = ringAngles[0] ?? 0;
  const sector = lobe && { centerRad: a0 + lobe.offsetRad, halfWidthRad: lobe.halfWidthRad };
  const inSector = (angle: number) => {
    if (!sector) return true;
    const diff = Math.atan2(Math.sin(angle - sector.centerRad), Math.cos(angle - sector.centerRad));
    return Math.abs(diff) < sector.halfWidthRad - 1e-9;
  };

  const classIndex = new Map<string, number>();
  const cells: HexCell[] = [];
  for (let ring = 0; ring <= rings; ring += 1) {
    for (let q = -ring; q <= ring; q += 1) {
      for (let r = Math.max(-ring, -q - ring); r <= Math.min(ring, -q + ring); r += 1) {
        if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) !== ring) continue;
        const key = `${mod((i + j) * q + j * r, n)},${mod(-j * q + i * r, n)}`;
        if (!classIndex.has(key)) classIndex.set(key, classIndex.size);
        const isFirstRingCoChannel = firstRing.some(([fq, fr]) => fq === q && fr === r);
        const { x, y } = axialToPixel(q, r, size);
        cells.push({
          q,
          r,
          x,
          y,
          colorIndex: classIndex.get(key) ?? 0,
          isCenter: ring === 0,
          isFirstRingCoChannel,
          interferes: isFirstRingCoChannel && inSector(angleOf(q, r)),
        });
      }
    }
  }
  const extent = Math.max(...cells.map((c) => Math.hypot(c.x, c.y))) + size;
  return { cells, shift: { i, j }, reuseDistanceR: Math.sqrt(3 * n), sector, extent };
}
