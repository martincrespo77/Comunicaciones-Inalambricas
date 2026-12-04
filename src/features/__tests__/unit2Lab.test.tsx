import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PROGRESS_STORAGE_KEY } from '../progress/progressStore';
import { Unit2Lab } from '../unit2/Unit2Lab';
import { MemoryStorage, renderWithProgress } from './testUtils';

/** Solo el panel visible (el oculto queda fuera del árbol accesible). */
const visiblePanel = () => screen.getByRole('tabpanel');

function setSlider(label: RegExp, value: number) {
  fireEvent.change(within(visiblePanel()).getByLabelText(label), { target: { value: String(value) } });
}

/** Lee un número con coma decimal de un testid ("27,38 dB/K" → 27.38). */
function readNumber(testId: string): number {
  const text = within(visiblePanel()).getByTestId(testId).textContent ?? '';
  const match = /-?\d+(?:,\d+)?/.exec(text);
  if (!match) throw new Error(`sin número en ${testId}: ${text}`);
  return Number(match[0].replace(',', '.'));
}

async function openTelepuertoTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('tab', { name: 'Lab U2-B · Telepuerto 602' }));
  return visiblePanel();
}

describe('Módulo 5 — Labs Unidad 2', () => {
  it('cambia entre las pestañas U2-A y U2-B (clic y flechas) conservando el estado', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    const tabA = screen.getByRole('tab', { name: 'Lab U2-A · Apuntamiento y G/T' });
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(within(visiblePanel()).getByRole('heading', { name: 'Lab U2-A — Apuntamiento y G/T' })).toBeInTheDocument();
    setSlider(/Lluvia R₀,₀₁/, 60);
    const rainyGt = readNumber('la-gt');

    const panelB = await openTelepuertoTab(user);
    expect(within(panelB).getByRole('heading', { name: 'Lab U2-B — Telepuerto Batallón 602' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lab U2-A — Apuntamiento y G/T' })).not.toBeInTheDocument();
    expect(tabA).toHaveAttribute('aria-selected', 'false');

    await user.keyboard('{ArrowLeft}');
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(tabA).toHaveFocus();
    expect(readNumber('la-gt')).toBe(rainyGt);
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Lab U2-B · Telepuerto 602' })).toHaveFocus();
  });

  it('Campo de Mayo → ARSAT-1 es visible (θ ≈ 47,5°, cuadrante S-este) y el preset polar queda bajo el horizonte', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    const panel = visiblePanel();
    expect(within(panel).getByLabelText('Preset geográfico')).toHaveValue('campo-mayo-arsat1');
    expect(within(panel).getByTestId('la-elevation')).toHaveTextContent('47,47°');
    expect(within(panel).getByTestId('la-azimuth')).toHaveTextContent('337,60°');
    expect(within(panel).getByTestId('la-quadrant')).toHaveTextContent('Hemisferio S, estación al este del satélite');
    expect(within(panel).getByTestId('la-visibility')).toHaveTextContent('Visible sobre el horizonte');
    expect(within(panel).getByRole('img', { name: /Brújula de azimut: φ = 337,6°.*satélite visible/ })).toBeInTheDocument();

    await user.selectOptions(within(panel).getByLabelText('Preset geográfico'), 'polar-79s');
    expect(readNumber('la-elevation')).toBeLessThan(0);
    expect(within(panel).getByTestId('la-visibility')).toHaveTextContent('Bajo el horizonte');
    expect(within(panel).getByTestId('la-gt')).toHaveTextContent('Sin enlace');
    expect(within(panel).getByRole('img', { name: /el satélite está bajo el horizonte/ })).toBeInTheDocument();
  });

  it('la lluvia y el desapuntamiento degradan G/T en vivo; α queda acotado a θ₋₃dB/2', () => {
    renderWithProgress(<Unit2Lab />);
    const clear = readNumber('la-gt');
    setSlider(/Lluvia R₀,₀₁/, 50);
    const rainy = readNumber('la-gt');
    expect(rainy).toBeLessThan(clear - 2);
    expect(readNumber('la-rain-loss')).toBeGreaterThan(0);
    expect(within(visiblePanel()).getByRole('img', { name: /lluvia con trayecto oblicuo d = / })).toBeInTheDocument();

    setSlider(/Desapuntamiento α/, 5); // fuera de rango: se acota a θ₋₃dB/2 ⇒ L_α = 3 dB
    expect(within(visiblePanel()).getByTestId('la-mispointing-loss')).toHaveTextContent('3,00 dB');
    expect(readNumber('la-gt')).toBeCloseTo(rainy - 3, 1);

    const meters = within(visiblePanel()).getAllByRole('meter');
    const total = meters.reduce((acc, m) => acc + Number(m.getAttribute('aria-valuenow')), 0);
    expect(total).toBeCloseTo(100, 0);
  });

  it('el cambio de antena y frecuencia recalcula G y el caso del parcial muestra su referencia', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    const panel = visiblePanel();
    const offset = readNumber('la-gt');
    await user.click(within(panel).getByRole('radio', { name: 'Prime Focus (η = 0,55)' }));
    expect(readNumber('la-gt')).toBeLessThan(offset);
    await user.click(within(panel).getByRole('radio', { name: '4 GHz' }));
    expect(within(panel).getByRole('radio', { name: '4 GHz' })).toHaveAttribute('aria-checked', 'true');
    await user.selectOptions(within(panel).getByLabelText('Preset geográfico'), 'parcial-2017-gt');
    expect(within(panel).getByTestId('la-parcial-reference')).toHaveTextContent('T_s = 578,6 K · G/T = 8,88 dB/K · C/N₀ = 103,5 dB-Hz');
  });

  it('tormenta Ku: FDMA manual cae y TDMA iDirect (ACM) conmuta a QPSK/BPSK con BER ≤ 10⁻⁷', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    const panel = await openTelepuertoTab(user);
    expect(within(panel).getByTestId('tp-modcod')).toHaveTextContent('8PSK 5/6');
    expect(within(panel).getByTestId('tp-link-status')).toHaveTextContent('Óptimo');

    await user.selectOptions(within(panel).getByLabelText('Escenario del telepuerto'), 'tp-storm');
    expect(within(panel).getByRole('radio', { name: 'FDMA (manual)' })).toHaveAttribute('aria-checked', 'true');
    expect(within(panel).getByTestId('tp-link-status')).toHaveTextContent(/Caído|Degradado/);
    expect(within(panel).getByLabelText('ModCod manual')).toBeEnabled();

    await user.click(within(panel).getByRole('radio', { name: 'TDMA iDirect (ACM)' }));
    expect(within(panel).getByTestId('tp-modcod')).toHaveTextContent(/QPSK 1\/2|BPSK 1\/2/);
    expect(within(panel).getByTestId('tp-link-status')).toHaveTextContent('Óptimo (BER ≤ 10⁻⁷)');
    expect(within(panel).getByLabelText('ModCod manual')).toBeDisabled();
    expect(within(panel).getByText(/ACM automático activo/)).toBeInTheDocument();
    expect(within(panel).getByLabelText(/Portadoras FDMA/)).toBeDisabled();
    expect(within(panel).getByTestId('tp-cno-im')).toHaveTextContent('sin IM');
  });

  it('saturación FDMA multiportadora se rescata subiendo el back-off; la portadora DVB 2025 da 3,20 MHz', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    const panel = await openTelepuertoTab(user);
    await user.selectOptions(within(panel).getByLabelText('Escenario del telepuerto'), 'tp-fdma-saturation');
    expect(within(panel).getByTestId('tp-hpa-regime')).toHaveTextContent('Cerca de saturación');
    expect(within(panel).getByTestId('tp-link-status')).toHaveTextContent('Caído');
    const imSaturated = readNumber('tp-cno-im');
    expect(within(panel).getByRole('img', { name: /8 portadoras y productos de 3\.er orden/ })).toBeInTheDocument();

    setSlider(/Output Back-Off/, 6);
    expect(readNumber('tp-cno-im')).toBeGreaterThan(imSaturated + 10);
    expect(within(panel).getByTestId('tp-hpa-regime')).toHaveTextContent('Back-off equilibrado');
    expect(within(panel).getByTestId('tp-link-status')).toHaveTextContent('Óptimo');

    await user.selectOptions(within(panel).getByLabelText('Escenario del telepuerto'), 'dvb-2022');
    expect(within(panel).getByTestId('tp-bandwidth')).toHaveTextContent('2,70 MHz');
    await user.selectOptions(within(panel).getByLabelText('ModCod manual'), '8psk-3-4');
    setSlider(/Roll-off/, 0.2);
    expect(within(panel).getByTestId('tp-bandwidth')).toHaveTextContent('3,20 MHz');
    expect(within(panel).getByTestId('tp-throughput')).toHaveTextContent('6,00 Mbps');
  });

  it('completar una misión U2 persiste en localStorage sin doble puntaje', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    renderWithProgress(<Unit2Lab />, storage);
    const panel = await openTelepuertoTab(user);
    const mission = within(panel).getByRole('listitem', { name: 'Misión: Tormenta Ku con ACM' });
    await user.click(within(mission).getByRole('button', { name: 'Cargar escenario de la misión Tormenta Ku con ACM' }));
    expect(within(panel).getByLabelText('Escenario del telepuerto')).toHaveValue('tp-storm');

    await user.click(within(mission).getByRole('button', { name: 'Validar misión Tormenta Ku con ACM' }));
    expect(within(mission).getByRole('status')).toHaveTextContent(/Todavía no/);
    expect(storage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();

    await user.click(within(panel).getByRole('radio', { name: 'TDMA iDirect (ACM)' }));
    await user.click(within(mission).getByRole('button', { name: 'Validar misión Tormenta Ku con ACM' }));
    expect(within(mission).getByRole('status')).toHaveTextContent('¡Misión cumplida! +25 pts');
    const saved = () => JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as { score: number; completedMissionIds: string[] };
    expect(saved()).toMatchObject({ score: 25, completedMissionIds: ['u2-tp602-acm-storm'] });

    await user.click(within(mission).getByRole('button', { name: 'Validar misión Tormenta Ku con ACM' }));
    expect(within(mission).getByRole('status')).toHaveTextContent(/ya completada/);
    expect(saved().score).toBe(25);
    expect(within(panel).getByText('Completadas: 1/3')).toBeInTheDocument();
  });

  it('una misión U2-A se carga y se valida tras mejorar la antena', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    const panel = visiblePanel();
    const mission = within(panel).getByRole('listitem', { name: 'Misión: G/T de Campo de Mayo' });
    await user.click(within(mission).getByRole('button', { name: 'Cargar escenario de la misión G/T de Campo de Mayo' }));
    expect(within(panel).getByRole('radio', { name: 'Prime Focus (η = 0,55)' })).toHaveAttribute('aria-checked', 'true');
    await user.click(within(panel).getByRole('radio', { name: 'Gregoriana (η = 0,75)' }));
    setSlider(/Diámetro D/, 3.8);
    setSlider(/Desapuntamiento α/, 0.05);
    setSlider(/Figura de ruido del LNA/, 1);
    setSlider(/Pérdida de guía/, 0.5);
    expect(readNumber('la-gt')).toBeGreaterThanOrEqual(20);
    await user.click(within(mission).getByRole('button', { name: 'Validar misión G/T de Campo de Mayo' }));
    expect(within(mission).getByRole('status')).toHaveTextContent('¡Misión cumplida!');
  });

  it('sin preferencia de movimiento no hay autoplay y Play/Pausa alterna', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    const panel = await openTelepuertoTab(user);
    const play = within(panel).getByRole('button', { name: 'Reproducir animación del telepuerto' });
    expect(play).toHaveAttribute('aria-pressed', 'false');
    await user.click(play);
    expect(within(panel).getByRole('button', { name: 'Pausar animación del telepuerto' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('las figuras reales U2 abren en Lightbox', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit2Lab />);
    for (const title of ['Pérdidas por desapuntamiento αT y αR', 'Atenuación por lluvia en trayecto oblicuo', 'Temperatura de ruido de antena vs elevación (CCIR Rep. 868)']) {
      expect(within(visiblePanel()).getByRole('button', { name: `Ampliar figura: ${title}` })).toBeInTheDocument();
    }
    const panel = await openTelepuertoTab(user);
    for (const title of ['Enlace ascendente y descendente', 'Intermodulación y back-off del HPA/TWT', 'BER vs Eb/N0 para BPSK/QPSK, 8-PSK y 16-PSK', 'Enlace cruzado inter-satelital']) {
      expect(within(panel).getByRole('button', { name: `Ampliar figura: ${title}` })).toBeInTheDocument();
    }
    await user.click(within(panel).getByRole('button', { name: 'Ampliar figura: Intermodulación y back-off del HPA/TWT' }));
    expect(screen.getByRole('dialog', { name: 'Intermodulación y back-off del HPA/TWT' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
