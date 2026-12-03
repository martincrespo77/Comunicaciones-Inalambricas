import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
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

    expect(screen.getByRole('progressbar', { name: 'Progreso de la campaña' })).toHaveAttribute('aria-valuenow', '13');
    expect(screen.getByText(/Módulos visitados: 1\/4/)).toBeInTheDocument();
    const saved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as { visitedViews: string[] };
    expect(saved.visitedViews).toEqual(['antennas']);
  });

  it('la hoja de ruta de los Paquetes 2–6 no expone botones rotos', () => {
    render(<App storage={new MemoryStorage()} />);
    const roadmap = screen.getByRole('heading', { name: /Hoja de ruta/ }).closest('section') as HTMLElement;
    const items = within(roadmap).getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(within(roadmap).queryAllByRole('button')).toHaveLength(0);
    expect(within(roadmap).queryAllByRole('link')).toHaveLength(0);
    expect(items.map((li) => li.getAttribute('aria-label'))).toEqual(
      expect.arrayContaining([expect.stringMatching(/^Paquete 6: Simulador de Examen Oral/)]),
    );
  });

  it('funciona aunque no haya almacenamiento disponible', async () => {
    const user = userEvent.setup();
    render(<App storage={null} />);
    await user.click(screen.getByRole('button', { name: 'Galería' }));
    expect(screen.getByRole('heading', { name: 'Galería Visual del Curso' })).toBeInTheDocument();
  });
});
