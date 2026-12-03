import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { COURSE_ASSETS, findCourseAsset } from '../courseAssets';

const PUBLIC_DIR = resolve(__dirname, '../../../public');

describe('courseAssets (integración con public/course-assets)', () => {
  it('incluye los 27 activos curados con ids únicos', () => {
    expect(COURSE_ASSETS).toHaveLength(27);
    expect(new Set(COURSE_ASSETS.map((a) => a.id)).size).toBe(27);
  });

  it.each(COURSE_ASSETS.map((a) => [a.id, a] as const))('%s existe en disco y pesa > 0 bytes', (_id, asset) => {
    expect(asset.publicPath).toMatch(/^\/course-assets\/[a-z0-9-]+\.png$/);
    const file = resolve(PUBLIC_DIR, `.${asset.publicPath}`);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeGreaterThan(0);
    expect(asset.width).toBeGreaterThan(0);
    expect(asset.height).toBeGreaterThan(0);
  });

  it('cada activo tiene metadatos completos para la galería', () => {
    for (const asset of COURSE_ASSETS) {
      expect(asset.title.length).toBeGreaterThan(5);
      expect(asset.caption.length).toBeGreaterThan(20);
      expect(asset.examTip.length).toBeGreaterThan(20);
      expect(asset.tags.length).toBeGreaterThan(0);
      expect(['U1', 'U2', 'U3', 'TP']).toContain(asset.unit);
    }
  });

  it('las figuras renderizadas citan la página del PDF de origen', () => {
    expect(findCourseAsset('u2-ber-ebno')?.sourceDoc).toMatch(/balance de potencias 2\.pdf \(pág\. 6\)$/);
    expect(findCourseAsset('u1-zonas-fresnel')?.sourceDoc).toMatch(/\(pág\. 17\)$/);
    expect(findCourseAsset('no-existe')).toBeUndefined();
  });
});
