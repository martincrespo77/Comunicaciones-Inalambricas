import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { COURSE_ASSETS } from '../../data/courseAssets';
import { Gallery } from '../gallery/Gallery';
import { filterAssets } from '../gallery/galleryFilter';

describe('Galería Visual del Curso', () => {
  it('muestra las 27 figuras curadas', () => {
    render(<Gallery />);
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('27 figuras');
    expect(within(screen.getByRole('list', { name: 'Figuras del curso' })).getAllByRole('listitem')).toHaveLength(27);
  });

  it('filtra por unidad', async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    const filters = screen.getByRole('radiogroup', { name: 'Filtrar por unidad' });
    await user.click(within(filters).getByRole('radio', { name: 'U2' }));
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('8 figuras');
    await user.click(within(filters).getByRole('radio', { name: 'Telepuerto / TP' }));
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('5 figuras');
    await user.click(within(filters).getByRole('radio', { name: 'U3' }));
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('7 figuras');
  });

  it('busca por tag sin distinguir acentos ni #, y combina con el filtro de unidad', async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    const search = screen.getByRole('combobox', { name: 'Buscar por tag o título' });
    await user.type(search, '#fresnel');
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('4 figuras');
    await user.click(screen.getByRole('radio', { name: 'U1' }));
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('2 figuras');
    await user.clear(search);
    await user.type(search, 'órbita');
    await user.click(screen.getByRole('radio', { name: 'Todas' }));
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('1 figura');
  });

  it('sin coincidencias muestra un mensaje y limita la longitud de la búsqueda', () => {
    render(<Gallery />);
    const search = screen.getByRole('combobox', { name: 'Buscar por tag o título' });
    fireEvent.change(search, { target: { value: 'x'.repeat(200) } });
    expect((search as HTMLInputElement).value).toHaveLength(60);
    expect(screen.getByText('Ninguna figura coincide con el filtro.')).toBeInTheDocument();
  });

  it('el lightbox muestra caption, examTip y fuente, y se cierra con Escape o con el botón', async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    await user.click(screen.getByRole('button', { name: 'Ampliar figura: Clúster hexagonal de 7 celdas' }));
    const dialog = screen.getByRole('dialog', { name: 'Clúster hexagonal de 7 celdas' });
    expect(within(dialog).getByRole('img', { name: 'Clúster hexagonal de 7 celdas' })).toHaveAttribute('src', '/course-assets/u3-cluster-celdas.png');
    expect(within(dialog).getByText(/Q = D\/R = √\(3N\)/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Fuente: .*Sistemas celulares conceptos basicos\.pdf \(pág\. 5\)/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Cerrar figura ampliada' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ampliar figura: Clúster hexagonal de 7 celdas' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar figura ampliada' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('filterAssets es puro y no muta el catálogo', () => {
    const before = COURSE_ASSETS.map((a) => a.id);
    // 'zigbee' aparece en el mapa de corto alcance y en las topologías 802.15.4
    expect(filterAssets(COURSE_ASSETS, 'all', '  ZIGBEE ').map((a) => a.id)).toEqual(['u3-mapa-corto-alcance', 'u3-zigbee-topologias']);
    expect(COURSE_ASSETS.map((a) => a.id)).toEqual(before);
  });
});
