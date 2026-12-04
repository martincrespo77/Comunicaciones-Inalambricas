import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SatelliteExplorer } from '../satellites/SatelliteExplorer';

function orbitRadio(name: string) {
  return within(screen.getByRole('radiogroup', { name: 'Tipo de órbita' })).getByRole('radio', { name });
}

describe('Módulo 1 — Explorador de Satélites', () => {
  it('arranca en GEO con ARSAT-1, ARSAT-2 en el Cinturón de Clarke y la cobertura polar', () => {
    render(<SatelliteExplorer />);
    expect(orbitRadio('GEO')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('geo-sat-arsat-1')).toHaveTextContent('ARSAT-1');
    expect(screen.getByTestId('geo-sat-arsat-2')).toHaveTextContent('ARSAT-2');
    expect(screen.getByTestId('geo-coverage')).toHaveTextContent(/81,3°|81\.3°/);
    expect(screen.getByTestId('orbit-calculator')).toHaveTextContent(/23 h 5\d min/);
  });

  it('sin preferencia de movimiento conocida no anima solo; play/pausa alterna', async () => {
    const user = userEvent.setup();
    render(<SatelliteExplorer />);
    const toggle = screen.getByRole('button', { name: 'Reproducir animación' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Pausar animación' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Pausar animación' }));
    expect(screen.getByRole('button', { name: 'Reproducir animación' })).toBeInTheDocument();
  });

  it('el selector LEO cambia la órbita, el slider y la lista de satélites reales', async () => {
    const user = userEvent.setup();
    render(<SatelliteExplorer />);
    await user.click(orbitRadio('LEO'));
    expect(screen.getByRole('heading', { name: 'Órbita baja (LEO)' })).toBeInTheDocument();
    const slider = screen.getByLabelText(/Altitud orbital/);
    expect(slider).toHaveAttribute('min', '400');
    expect(slider).toHaveAttribute('max', '1400');
    const list = screen.getByRole('list', { name: 'Satélites reales de esta órbita' });
    expect(within(list).getByText('Iridium')).toBeInTheDocument();
    expect(within(list).getByText('Starlink')).toBeInTheDocument();
    expect(screen.getByTestId('moving-satellite')).toBeInTheDocument();
  });

  it('el slider de altitud recalcula T, v y RTT con el motor físico', () => {
    render(<SatelliteExplorer />);
    fireEvent.click(orbitRadio('LEO'));
    fireEvent.change(screen.getByLabelText(/Altitud orbital/), { target: { value: '550' } });
    const calc = screen.getByTestId('orbit-calculator');
    // Starlink 550 km (r = 6928 km): T ≈ 95,6 min, v ≈ 7,585 km/s, RTT ≈ 7,3 ms
    expect(calc).toHaveTextContent('1 h 36 min');
    expect(calc).toHaveTextContent('7.585 km/s');
    expect(calc).toHaveTextContent('7.3 ms');
    expect(within(calc).getAllByTestId('math-formula').length).toBeGreaterThanOrEqual(3);
  });

  it('un GEO fuera de 35 786 km deriva respecto de la Tierra', () => {
    render(<SatelliteExplorer />);
    expect(screen.queryByTestId('geo-drift')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Altitud orbital/), { target: { value: '34000' } });
    expect(screen.getByTestId('geo-drift')).toHaveTextContent(/se adelanta hacia el Este/);
  });

  it('HEO (Molniya) muestra apogeo/perigeo, excentricidad y velocidad variable', () => {
    render(<SatelliteExplorer />);
    fireEvent.click(orbitRadio('HEO'));
    expect(screen.getByText('Perigeo')).toBeInTheDocument();
    expect(screen.getByText('Apogeo')).toBeInTheDocument();
    expect(screen.getByLabelText(/Excentricidad/)).toHaveValue('0.728');
    expect(screen.getByTestId('live-speed')).toHaveTextContent(/km\/s/);
    expect(screen.getByText('Molniya')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Excentricidad/), { target: { value: '0.5' } });
    expect(screen.getByText(/Apogeo resultante/)).toHaveTextContent('14.556 km');
  });

  it('compara servicios FSS/MSS/BSS y bandas, y abre figuras reales de la U2', async () => {
    const user = userEvent.setup();
    render(<SatelliteExplorer />);
    expect(screen.getByTestId('service-FSS')).toHaveTextContent('ARSAT-1');
    expect(screen.getByTestId('service-MSS')).toHaveTextContent('Iridium');
    expect(screen.getByTestId('service-BSS')).toHaveTextContent('SkyTV');
    expect(within(screen.getByTestId('bands-table')).getAllByRole('row')).toHaveLength(9);
    await user.click(screen.getByRole('button', { name: /Ampliar figura: BER vs Eb\/N0/ }));
    const dialog = screen.getByRole('dialog', { name: /BER vs Eb\/N0/ });
    expect(within(dialog).getByText('Qué te preguntan en el oral sobre esta figura')).toBeInTheDocument();
  });
});
