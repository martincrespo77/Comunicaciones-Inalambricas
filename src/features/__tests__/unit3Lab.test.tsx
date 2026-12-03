import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DISTANCE_STEPS_M } from '../../data/unit3Scenarios';
import { PROGRESS_STORAGE_KEY } from '../progress/progressStore';
import { Unit3Lab } from '../unit3/Unit3Lab';
import { MemoryStorage, renderWithProgress } from './testUtils';

/** Solo el panel visible (el oculto queda fuera del árbol accesible). */
const visiblePanel = () => screen.getByRole('tabpanel');

function setSlider(label: RegExp, value: number) {
  fireEvent.change(within(visiblePanel()).getByLabelText(label), { target: { value: String(value) } });
}

/** Lee un número con coma decimal de un testid ("18,66 dB" → 18.66). */
function readNumber(testId: string): number {
  const text = within(visiblePanel()).getByTestId(testId).textContent ?? '';
  const match = /-?\d+(?:,\d+)?/.exec(text);
  if (!match) throw new Error(`sin número en ${testId}: ${text}`);
  return Number(match[0].replace(',', '.'));
}

const distanceIndex = (m: number) => DISTANCE_STEPS_M.findIndex((d) => d === m);

async function openNearFieldTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('tab', { name: 'Lab U3-B · Campo cercano y corto alcance' }));
  return visiblePanel();
}

const saved = (storage: MemoryStorage) => JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as { score: number; completedMissionIds: string[] };

describe('Módulo 6 — Labs Unidad 3', () => {
  it('cambia entre las pestañas U3-A y U3-B (clic y flechas) conservando el estado', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    const tabA = screen.getByRole('tab', { name: 'Lab U3-A · Redes celulares' });
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(within(visiblePanel()).getByRole('heading', { name: 'Lab U3-A — Redes celulares' })).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('radio', { name: 'N = 4' }));
    const ci = readNumber('cel-ci');

    const panelB = await openNearFieldTab(user);
    expect(within(panelB).getByRole('heading', { name: 'Lab U3-B — Campo cercano y corto alcance' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lab U3-A — Redes celulares' })).not.toBeInTheDocument();
    setSlider(/Distancia al receptor/, distanceIndex(1));

    await user.keyboard('{ArrowLeft}');
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(tabA).toHaveFocus();
    expect(readNumber('cel-ci')).toBe(ci);
    expect(within(visiblePanel()).getByRole('radio', { name: 'N = 4' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Lab U3-B · Campo cercano y corto alcance' })).toHaveFocus();
    expect(within(visiblePanel()).getByTestId('nf-distance')).toHaveTextContent('1 m');
  });

  it('AMPS N = 7 cumple 18 dB; N = 3 omni falla y la sectorización reduce interferentes 6 → 2 → 1 hasta superar 18 dB', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    const panel = visiblePanel();
    expect(within(panel).getByTestId('cel-ci')).toHaveTextContent('18,66 dB');
    expect(within(panel).getByTestId('cel-channels')).toHaveTextContent('59');
    expect(within(panel).getByTestId('cel-category')).toHaveTextContent('Macro celda');
    expect(within(panel).getByTestId('cel-d')).toHaveTextContent('22,91 km');

    await user.selectOptions(within(panel).getByLabelText('Preset celular'), 'alta-capacidad-n3');
    expect(readNumber('cel-ci')).toBeLessThan(18);
    expect(within(panel).getByTestId('cel-interferers')).toHaveTextContent('6 de 6');
    expect(within(panel).getByTestId('cel-ci-status')).toHaveTextContent('No cumple');
    expect(within(panel).getByRole('img', { name: /Clúster N = 3 .* 6 interferentes activos de 6/ })).toBeInTheDocument();

    await user.click(within(panel).getByRole('radio', { name: '3 sectores 120°' }));
    expect(within(panel).getByTestId('cel-interferers')).toHaveTextContent('2 de 6');
    expect(within(panel).getByTestId('cel-ci')).toHaveTextContent('17,52 dB');
    expect(within(panel).getByRole('img', { name: /2 interferentes activos de 6/ })).toBeInTheDocument();

    await user.click(within(panel).getByRole('radio', { name: '6 sectores 60°' }));
    expect(within(panel).getByTestId('cel-interferers')).toHaveTextContent('1 de 6');
    expect(readNumber('cel-ci')).toBeGreaterThanOrEqual(18);
    expect(within(panel).getByTestId('cel-ci-status')).toHaveTextContent('Cumple el requisito');

    setSlider(/Radio de celda R/, 0.2);
    expect(within(panel).getByTestId('cel-category')).toHaveTextContent('Pico celda');
  });

  it('handover: Δ = 1 riesgo de corte, Δ = 6 óptimo, Δ = 15 ping-pong; soft muestra la zona de doble enlace', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    const panel = visiblePanel();
    expect(within(panel).getByLabelText(/Umbral RX/)).toHaveValue('-95');
    setSlider(/Umbral HO/, -94);
    expect(within(panel).getByTestId('ho-verdict')).toHaveTextContent('Riesgo de corte · Δ = 1 dB');
    expect(within(panel).getByTestId('ho-dual-zone')).toHaveTextContent(/la llamada puede cortarse/);
    setSlider(/Umbral HO/, -89);
    expect(within(panel).getByTestId('ho-verdict')).toHaveTextContent('Óptimo · Δ = 6 dB');
    setSlider(/Umbral HO/, -80);
    expect(within(panel).getByTestId('ho-verdict')).toHaveTextContent('Ping-pong · Δ = 15 dB');
    expect(within(panel).getByRole('img', { name: 'Semáforo de handover: Ping-pong' })).toBeInTheDocument();
    expect(within(panel).queryByTestId('handover-dual-zone')).not.toBeInTheDocument();

    // Cruzar los umbrales arrastra el otro: HO nunca queda por debajo de RX.
    setSlider(/Umbral RX/, -82);
    expect(within(panel).getByLabelText(/Umbral HO/)).toHaveValue('-80');
    setSlider(/Umbral RX/, -95);

    await user.selectOptions(within(panel).getByLabelText('Preset celular'), 'cdma-is95');
    expect(within(panel).getByRole('radio', { name: 'Soft handover (CDMA)' })).toHaveAttribute('aria-checked', 'true');
    expect(within(panel).getByTestId('ho-dual-zone')).toHaveTextContent(/Zona de doble enlace/);
    expect(within(panel).getByTestId('handover-dual-zone')).toBeInTheDocument();
    expect(within(panel).getByRole('img', { name: /Handover soft: .*zona de doble enlace/ })).toBeInTheDocument();
    expect(within(panel).getByTestId('cel-gp')).toHaveTextContent('31,15 dB');
    expect(within(panel).getByTestId('cel-channels')).toHaveTextContent('1326');
    expect(within(panel).queryByRole('radiogroup', { name: 'Tamaño de clúster N' })).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('radio', { name: 'Inter-BSC, intra-MSC' }));
    expect(within(panel).getByTestId('ho-class')).toHaveTextContent('Controla: MSC');
  });

  it('el inspector GSM muestra el rol de HLR, VLR, EIR y AUC', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    const panel = visiblePanel();
    const nodes = within(panel).getByRole('group', { name: 'Nodos de la red GSM' });
    const expectations: readonly [string, RegExp][] = [
      ['HLR', /abonados locales/],
      ['VLR', /visitantes/],
      ['EIR', /IMEI/],
      ['AUC', /Verifica la identidad del abonado/],
      ['BSC', /handover intra-BSC/],
    ];
    for (const [name, role] of expectations) {
      await user.click(within(nodes).getByRole('button', { name }));
      expect(within(nodes).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
      expect(within(panel).getByTestId('gsm-node-detail')).toHaveTextContent(role);
    }
    const table = within(panel).getByRole('table', { name: /Generaciones de telefonía móvil/ });
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    expect(within(table).getByRole('rowheader', { name: '4G' })).toBeInTheDocument();
  });

  it('campo cercano a 13,56 MHz y 0,10 m con lazo; en campo lejano Z ≈ 377 Ω; el dipolo da Z > 377 Ω', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    const panel = await openNearFieldTab(user);
    expect(within(panel).getByRole('radio', { name: '13,56 MHz (HF · NFC)' })).toHaveAttribute('aria-checked', 'true');
    expect(within(panel).getByTestId('nf-distance')).toHaveTextContent('10 cm');
    expect(within(panel).getByTestId('nf-boundary')).toHaveTextContent('3,52 m');
    expect(within(panel).getByTestId('nf-region')).toHaveTextContent('Campo cercano');
    expect(readNumber('nf-impedance')).toBeLessThan(377);
    expect(within(panel).getByTestId('nf-impedance')).toHaveTextContent('< 377 Ω');
    expect(within(panel).getByTestId('nf-coupling')).toHaveTextContent('Acoplamiento inductivo viable');
    expect(within(panel).getByTestId('nf-e-decay')).toHaveTextContent('1/r³');
    expect(within(panel).getByLabelText(/Distancia al receptor/)).toHaveAttribute('aria-valuetext', '10 cm');

    await user.click(within(panel).getByRole('radio', { name: 'Dipolo eléctrico (alta V)' }));
    expect(within(panel).getByTestId('nf-impedance')).toHaveTextContent('> 377 Ω');
    expect(within(panel).getByTestId('nf-coupling')).toHaveTextContent('Sin acoplamiento inductivo');

    await user.click(within(panel).getByRole('radio', { name: '915 MHz (UHF · RFID)' }));
    setSlider(/Distancia al receptor/, distanceIndex(10));
    expect(within(panel).getByTestId('nf-region')).toHaveTextContent('Campo lejano');
    expect(Math.abs(readNumber('nf-impedance') - 377)).toBeLessThan(0.5);
    expect(within(panel).getByTestId('nf-e-decay')).toHaveTextContent('1/r');
    expect(within(panel).getByRole('img', { name: /receptor a 10 m en campo lejano/ })).toBeInTheDocument();
    expect(within(panel).getByRole('img', { name: /Impedancia de onda Z = E\/H = 377,0 Ω/ })).toBeInTheDocument();
  });

  it('comparador de tecnologías y misión de selección tecnológica persistida sin doble puntaje', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    renderWithProgress(<Unit3Lab />, storage);
    const panel = await openNearFieldTab(user);
    await user.click(within(within(panel).getByRole('radiogroup', { name: 'Tecnología a comparar' })).getByRole('radio', { name: 'ZigBee' }));
    expect(within(panel).getByTestId('tech-sheet')).toHaveTextContent('IEEE 802.15.4');

    const mission = within(panel).getByRole('listitem', { name: 'Misión: Selección tecnológica' });
    await user.click(within(mission).getByRole('button', { name: 'Validar misión Selección tecnológica' }));
    expect(within(mission).getByRole('status')).toHaveTextContent(/Todavía no/);

    const answer = async (caseTitle: string, tech: string) => {
      const group = within(panel).getByRole('radiogroup', { name: `Tecnología para el caso ${caseTitle}` });
      await user.click(within(group).getByRole('radio', { name: tech }));
    };
    await answer('Pago en el molinete', 'Bluetooth');
    expect(within(within(panel).getByRole('listitem', { name: 'Caso: Pago en el molinete' })).getByRole('status')).toHaveTextContent('No encaja');
    await answer('Pago en el molinete', 'NFC');
    await answer('Inventario de pallets', 'RFID');
    await answer('Sensores de humedad en el campo', 'ZigBee');
    expect(within(panel).getByText('Casos resueltos: 3/3')).toBeInTheDocument();

    await user.click(within(mission).getByRole('button', { name: 'Validar misión Selección tecnológica' }));
    expect(within(mission).getByRole('status')).toHaveTextContent('¡Misión cumplida! +25 pts');
    expect(saved(storage)).toMatchObject({ score: 25, completedMissionIds: ['u3-nf-tech-match'] });
    await user.click(within(mission).getByRole('button', { name: 'Validar misión Selección tecnológica' }));
    expect(within(mission).getByRole('status')).toHaveTextContent(/ya completada/);
    expect(saved(storage).score).toBe(25);
  });

  it('misión de rescate por sectorización: 120° no alcanza, 60° sí; se persiste una sola vez', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    renderWithProgress(<Unit3Lab />, storage);
    const panel = visiblePanel();
    const mission = within(panel).getByRole('listitem', { name: 'Misión: Rescate por sectorización' });
    await user.click(within(mission).getByRole('button', { name: 'Cargar escenario de la misión Rescate por sectorización' }));
    expect(within(panel).getByLabelText('Preset celular')).toHaveValue('alta-capacidad-n3');

    await user.click(within(panel).getByRole('radio', { name: '3 sectores 120°' }));
    await user.click(within(mission).getByRole('button', { name: 'Validar misión Rescate por sectorización' }));
    expect(within(mission).getByRole('status')).toHaveTextContent(/Todavía no/);
    expect(storage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();

    await user.click(within(panel).getByRole('radio', { name: '6 sectores 60°' }));
    await user.click(within(mission).getByRole('button', { name: 'Validar misión Rescate por sectorización' }));
    expect(within(mission).getByRole('status')).toHaveTextContent('¡Misión cumplida! +25 pts');
    await user.click(within(mission).getByRole('button', { name: 'Validar misión Rescate por sectorización' }));
    expect(saved(storage)).toMatchObject({ score: 25, completedMissionIds: ['u3-cel-sector-rescue'] });
    expect(within(panel).getByText('Completadas: 1/3')).toBeInTheDocument();
  });

  it('misiones CDMA soft y NFC inductiva se cargan y se validan', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    let panel = visiblePanel();
    const cdma = within(panel).getByRole('listitem', { name: 'Misión: CDMA con soft handover' });
    await user.click(within(cdma).getByRole('button', { name: 'Cargar escenario de la misión CDMA con soft handover' }));
    expect(readNumber('cel-gp')).toBeLessThan(30);
    setSlider(/Ancho de banda expandido/, 12.5);
    await user.click(within(panel).getByRole('radio', { name: 'Soft handover (CDMA)' }));
    await user.click(within(cdma).getByRole('button', { name: 'Validar misión CDMA con soft handover' }));
    expect(within(cdma).getByRole('status')).toHaveTextContent('¡Misión cumplida!');

    panel = await openNearFieldTab(user);
    const nfc = within(panel).getByRole('listitem', { name: 'Misión: Lectura NFC inductiva' });
    await user.click(within(nfc).getByRole('button', { name: 'Cargar escenario de la misión Lectura NFC inductiva' }));
    expect(within(panel).getByTestId('nf-region')).not.toHaveTextContent('Campo cercano');
    await user.click(within(panel).getByRole('radio', { name: 'Lazo magnético (alta I)' }));
    setSlider(/Distancia al receptor/, distanceIndex(0.15));
    await user.click(within(nfc).getByRole('button', { name: 'Validar misión Lectura NFC inductiva' }));
    expect(within(nfc).getByRole('status')).toHaveTextContent('¡Misión cumplida!');
  });

  it('sin preferencia de movimiento no hay autoplay y Play/Pausa alterna en ambos labs', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    const play = within(visiblePanel()).getByRole('button', { name: 'Reproducir animación del handover' });
    expect(play).toHaveAttribute('aria-pressed', 'false');
    await user.click(play);
    expect(within(visiblePanel()).getByRole('button', { name: 'Pausar animación del handover' })).toHaveAttribute('aria-pressed', 'true');
    const panel = await openNearFieldTab(user);
    await user.click(within(panel).getByRole('button', { name: 'Reproducir animación de campo cercano' }));
    expect(within(panel).getByRole('button', { name: 'Pausar animación de campo cercano' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('las figuras reales U3 abren en Lightbox', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit3Lab />);
    for (const title of ['Clúster hexagonal de 7 celdas', 'Sectorización de celdas 120° / 60°', 'Handover y margen Δ', 'Arquitectura de red GSM']) {
      expect(within(visiblePanel()).getByRole('button', { name: `Ampliar figura: ${title}` })).toBeInTheDocument();
    }
    const panel = await openNearFieldTab(user);
    for (const title of ['Alcance vs tasa de datos de tecnologías inalámbricas', 'Esquema RFID pasivo half-duplex', 'Topologías IEEE 802.15.4 / ZigBee: FFD y RFD']) {
      expect(within(panel).getByRole('button', { name: `Ampliar figura: ${title}` })).toBeInTheDocument();
    }
    await user.click(within(panel).getByRole('button', { name: 'Ampliar figura: Esquema RFID pasivo half-duplex' }));
    expect(screen.getByRole('dialog', { name: 'Esquema RFID pasivo half-duplex' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
