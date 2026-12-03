import { CLUSTER_SIZES } from '../../data/unit3Scenarios';
import { buildHexGrid, clusterShift, hexPolygonPoints } from '../unit3/hexGeometry';

describe('hexGeometry — patrón de reuso del mapa hexagonal', () => {
  it('(i, j) de cada N del selector', () => {
    expect(CLUSTER_SIZES.map(clusterShift)).toEqual([
      { i: 1, j: 1 },
      { i: 2, j: 0 },
      { i: 2, j: 1 },
      { i: 2, j: 2 },
      { i: 3, j: 2 },
      { i: 4, j: 1 },
    ]);
    expect(() => clusterShift(5)).toThrow(RangeError);
  });

  it.each([...CLUSTER_SIZES, 1])('N = %i: N paquetes de frecuencia y 6 co-canal del primer anillo a D = √(3N)·R', (n) => {
    const grid = buildHexGrid(n, 'omni');
    expect(new Set(grid.cells.map((c) => c.colorIndex)).size).toBe(n);
    const ring = grid.cells.filter((c) => c.isFirstRingCoChannel);
    expect(ring).toHaveLength(6);
    for (const c of ring) {
      expect(c.colorIndex).toBe(0); // mismo paquete que la celda central
      expect(Math.hypot(c.x, c.y)).toBeCloseTo(Math.sqrt(3 * n), 9);
    }
    // Ninguna otra celda del paquete 0 está más cerca que D.
    const others = grid.cells.filter((c) => c.colorIndex === 0 && !c.isCenter && !c.isFirstRingCoChannel);
    for (const c of others) expect(Math.hypot(c.x, c.y)).toBeGreaterThan(Math.sqrt(3 * n) - 1e-9);
  });

  it.each(CLUSTER_SIZES)('N = %i: interferentes activos 6 (omni) / 2 (120°) / 1 (60°)', (n) => {
    const count = (s: 'omni' | '120deg' | '60deg') => buildHexGrid(n, s).cells.filter((c) => c.interferes).length;
    expect([count('omni'), count('120deg'), count('60deg')]).toEqual([6, 2, 1]);
    expect(buildHexGrid(n, 'omni').sector).toBeNull();
  });

  it('polígono de 6 vértices', () => {
    expect(hexPolygonPoints(0, 0, 1).split(' ')).toHaveLength(6);
  });
});
