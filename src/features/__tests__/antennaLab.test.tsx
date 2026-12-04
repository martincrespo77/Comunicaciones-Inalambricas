import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AntennaLab } from '../antennas/AntennaLab';

describe('Módulo 2 — Catálogo y Comparador de Antenas', () => {
  it('arranca en la Offset con su uso real en el Telepuerto 602', () => {
    render(<AntennaLab />);
    expect(screen.getByRole('heading', { name: 'Parabólica offset (foco descentrado)' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /feed queda fuera del haz/ })).toBeInTheDocument();
    expect(screen.getByTestId('telepuerto-usage')).toHaveTextContent(/Faraday/);
  });

  it('seleccionar cada antena cambia el diagrama técnico', async () => {
    const user = userEvent.setup();
    render(<AntennaLab />);
    const catalog = screen.getByRole('navigation', { name: 'Catálogo de antenas' });

    await user.click(within(catalog).getByRole('button', { name: /Prime Focus/ }));
    expect(screen.getByRole('img', { name: /bloquea el centro del haz/ })).toBeInTheDocument();
    expect(screen.getByText(/η = 0.55 \(cátedra\)/)).toBeInTheDocument();

    await user.click(within(catalog).getByRole('button', { name: /Gregoriana/ }));
    expect(screen.getByRole('img', { name: /subreflector elíptico/ })).toBeInTheDocument();

    await user.click(within(catalog).getByRole('button', { name: /Terrestre STD\/HP/ }));
    expect(screen.getByText(/F\/B: STD 36 dB · HP 62 dB/)).toBeInTheDocument();

    await user.click(within(catalog).getByRole('button', { name: /Lazo NFC/ }));
    expect(screen.getByTestId('nfc-boundary')).toHaveTextContent('3.52 m');
  });

  it('el diagrama celular alterna omni / 120° / 60° con C/I del motor físico', async () => {
    const user = userEvent.setup();
    render(<AntennaLab />);
    await user.click(screen.getByRole('button', { name: /Celular sectorial/ }));
    const group = screen.getByRole('radiogroup', { name: 'Sectorización' });
    expect(screen.getByTestId('sector-ci')).toHaveTextContent('interferentes: 2 · C/I ≈ 24.50 dB');
    await user.click(within(group).getByRole('radio', { name: 'Omni' }));
    expect(screen.getByTestId('sector-ci')).toHaveTextContent('interferentes: 6 · C/I ≈ 18.66 dB');
    await user.click(within(group).getByRole('radio', { name: '60°' }));
    expect(screen.getByTestId('sector-ci')).toHaveTextContent('interferentes: 1');
  });

  it('comparador: Prime Focus (η 0,55) vs Offset (η 0,85) al mismo D y f → +1,89 dB', () => {
    render(<AntennaLab />);
    expect(screen.getByLabelText('Antena izquierda')).toHaveValue('prime-focus');
    expect(screen.getByLabelText('Antena derecha')).toHaveValue('offset');
    expect(screen.getByTestId('gain-delta')).toHaveTextContent('+1.89 dB');
    const left = screen.getByTestId('comparator-izquierda');
    const right = screen.getByTestId('comparator-derecha');
    // θ−3dB depende solo de λ/D: igual en ambas
    const beam = (el: HTMLElement) => within(el).getByText(/°$/).textContent;
    expect(beam(left)).toBe(beam(right));
  });

  it('los sliders de D y f recalculan la ganancia en vivo', () => {
    render(<AntennaLab />);
    const left = screen.getByTestId('comparator-izquierda');
    const gainBefore = within(left).getByText(/dBi$/).textContent;
    fireEvent.change(screen.getByLabelText(/Diámetro D/), { target: { value: '4.8' } });
    const gainAfter = within(left).getByText(/dBi$/).textContent;
    const parse = (t: string | null) => Number.parseFloat(t ?? 'NaN');
    // duplicar D suma 6,02 dB
    expect(parse(gainAfter) - parse(gainBefore)).toBeCloseTo(6.02, 1);
  });

  it('cambiar la antena del comparador actualiza la diferencia', () => {
    render(<AntennaLab />);
    fireEvent.change(screen.getByLabelText('Antena derecha'), { target: { value: 'prime-focus' } });
    expect(screen.getByTestId('gain-delta')).toHaveTextContent('+0.00 dB');
  });

  it('ficha del Telepuerto 602 con la tabla ACM del hub iDirect', () => {
    render(<AntennaLab />);
    expect(screen.getByText(/Campo de Mayo/)).toBeInTheDocument();
    const rows = within(screen.getByTestId('acm-table')).getAllByRole('row');
    expect(rows).toHaveLength(4);
    expect(rows[1]).toHaveTextContent('16APSK / 8PSK');
    expect(rows[3]).toHaveTextContent('1/2');
  });
});
