import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { U1_MISSION_IDS } from '../../data/unit1Scenarios';
import { U2_MISSION_IDS } from '../../data/unit2Scenarios';
import { U3_MISSION_IDS } from '../../data/unit3Scenarios';
import { U4_MISSION_IDS } from '../../data/unit4Scenarios';
import { TRACKED_VIEWS } from '../navigation';
import { ALL_MISSION_IDS } from '../progress/missionCatalog';
import { PROGRESS_STORAGE_KEY } from '../progress/progressStore';
import { MemoryStorage } from './testUtils';

describe('Navegación de la aplicación', () => {
  it('arranca en el Mapa de campaña con el título del proyecto', () => {
    render(<App storage={new MemoryStorage()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Operación Espectro — FIE' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mapa de campaña' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Progreso de la campaña' })).toHaveAttribute('aria-valuenow', '0');
  });

  it('navega por todas las vistas desde la barra principal', async () => {
    const user = userEvent.setup();
    render(<App storage={new MemoryStorage()} />);
    const nav = screen.getByRole('navigation', { name: 'Navegación principal' });

    await user.click(within(nav).getByRole('button', { name: 'Satélites' }));
    expect(screen.getByRole('heading', { name: 'Explorador Visual de Satélites' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Satélites' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(nav).getByRole('button', { name: 'Antenas' }));
    expect(screen.getByRole('heading', { name: 'Catálogo y Comparador Visual de Antenas' })).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Desafío' }));
    expect(screen.getByRole('heading', { name: 'Desafío de Reconocimiento y Criterio Oral' })).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Labs U1' }));
    expect(screen.getByRole('heading', { name: 'Laboratorios de la Unidad 1 — Propagación' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Labs U1' })).toHaveAttribute('title', 'Módulo 4 — Labs Unidad 1 (Propagación)');

    await user.click(within(nav).getByRole('button', { name: 'Labs U2' }));
    expect(screen.getByRole('heading', { name: 'Laboratorios de la Unidad 2 — Satélites y Telepuerto' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Labs U2' })).toHaveAttribute('title', 'Módulo 5 — Labs Unidad 2 (Satélites y Telepuerto)');

    await user.click(within(nav).getByRole('button', { name: 'Labs U3' }));
    expect(screen.getByRole('heading', { name: 'Laboratorios de la Unidad 3 — Celular y Campo Cercano' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Labs U3' })).toHaveAttribute('title', 'Módulo 6 — Labs Unidad 3 (Celular y Campo Cercano)');
    expect(within(nav).getByRole('button', { name: 'Labs U3' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(nav).getByRole('button', { name: 'Regulación U4' }));
    expect(screen.getByRole('heading', { name: 'Unidad 4 — Regulación, UIT, ENACOM y CABFRA' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Regulación U4' })).toHaveAttribute('title', 'Módulo 7 — Regulación y CABFRA (Unidad 4)');
    expect(within(nav).getByRole('button', { name: 'Regulación U4' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(nav).getByRole('button', { name: 'Galería' }));
    expect(screen.getByRole('heading', { name: 'Galería Visual del Curso' })).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Campaña' }));
    expect(screen.getByRole('heading', { name: 'Mapa de campaña' })).toBeInTheDocument();
  });

  it('las tarjetas de módulos navegan y marcan el progreso de visita persistido', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    render(<App storage={storage} />);

    await user.click(screen.getByRole('button', { name: /Módulo 2 — Catálogo de Antenas/ }));
    expect(screen.getByRole('heading', { name: 'Catálogo y Comparador Visual de Antenas' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Campaña' }));

    // Tercios iguales: módulos visitados, casos dominados y misiones U1 a U4 (estas dos en 0).
    const expected = Math.round(((1 / TRACKED_VIEWS.length) / 3) * 100);
    expect(TRACKED_VIEWS).toHaveLength(8);
    expect(TRACKED_VIEWS).toContain('unit4');
    expect(ALL_MISSION_IDS).toHaveLength(26);
    expect(screen.getByRole('progressbar', { name: 'Progreso de la campaña' })).toHaveAttribute('aria-valuenow', String(expected));
    expect(screen.getByText(new RegExp(`Módulos visitados: 1/${TRACKED_VIEWS.length} · .* · Misiones U1: 0/${U1_MISSION_IDS.length} · Misiones U2: 0/${U2_MISSION_IDS.length} · Misiones U3: 0/${U3_MISSION_IDS.length} · Misiones U4: 0/${U4_MISSION_IDS.length} · Total: 0/${ALL_MISSION_IDS.length}`))).toBeInTheDocument();
    const saved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as { visitedViews: string[] };
    expect(saved.visitedViews).toEqual(['antennas']);
  });

  it('la hoja de ruta solo deja pendiente el Paquete 6, sin botones rotos, y U1–U4 ya están disponibles', () => {
    render(<App storage={new MemoryStorage()} />);
    const roadmap = screen.getByRole('heading', { name: /Hoja de ruta/ }).closest('section') as HTMLElement;
    const items = within(roadmap).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items.some((li) => /^Paquete [2345]/.test(li.getAttribute('aria-label') ?? ''))).toBe(false);
    expect(screen.getByRole('button', { name: /Módulo 4 — Labs Unidad 1/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Módulo 5 — Labs Unidad 2/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Módulo 6 — Labs Unidad 3/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Módulo 7 — Regulación y CABFRA/ })).toBeInTheDocument();
    expect(within(roadmap).queryAllByRole('button')).toHaveLength(0);
    expect(within(roadmap).queryAllByRole('link')).toHaveLength(0);
    expect(items[0]?.getAttribute('aria-label')).toMatch(/^Paquete 6: Simulador de Examen Oral Final/);
  });

  it('funciona aunque no haya almacenamiento disponible', async () => {
    const user = userEvent.setup();
    render(<App storage={null} />);
    await user.click(screen.getByRole('button', { name: 'Galería' }));
    expect(screen.getByRole('heading', { name: 'Galería Visual del Curso' })).toBeInTheDocument();
  });
});
