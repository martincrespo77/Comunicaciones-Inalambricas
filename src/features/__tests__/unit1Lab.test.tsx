import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SPECTRUM_DRILL_QUESTIONS } from '../../data/spectrumTableData';
import { PROGRESS_STORAGE_KEY } from '../progress/progressStore';
import { Unit1Lab } from '../unit1/Unit1Lab';
import { renderWithProgress } from './testUtils';

/** Solo el panel visible (el oculto queda fuera del árbol accesible). */
const visiblePanel = () => screen.getByRole('tabpanel');

function setSlider(label: RegExp, value: number) {
  fireEvent.change(within(visiblePanel()).getByLabelText(label), { target: { value: String(value) } });
}

async function openRadioLinkTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('tab', { name: 'Lab U1-B · Radioenlace LOS' }));
  return visiblePanel();
}

describe('Módulo 4 — Labs Unidad 1', () => {
  it('cambia entre las pestañas Ionosfera y Radioenlace (clic y flechas) conservando el estado', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const ionoTab = screen.getByRole('tab', { name: 'Lab U1-A · Ionosfera HF' });
    expect(ionoTab).toHaveAttribute('aria-selected', 'true');
    expect(within(visiblePanel()).getByRole('heading', { name: 'Lab U1-A — Ionosfera HF' })).toBeInTheDocument();
    setSlider(/^Frecuencia \(/, 2);

    const panel = await openRadioLinkTab(user);
    expect(within(panel).getByRole('heading', { name: 'Lab U1-B — Radioenlace LOS' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lab U1-A — Ionosfera HF' })).not.toBeInTheDocument();
    expect(ionoTab).toHaveAttribute('aria-selected', 'false');

    // Con tres pestañas: B → C → vuelve a A.
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Lab U1-C · Cuadro Espectro y Antenas' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(ionoTab).toHaveAttribute('aria-selected', 'true');
    expect(ionoTab).toHaveFocus();
    expect(within(visiblePanel()).getByTestId('ionosphere-regime')).toHaveTextContent('Onda de superficie');
  });

  it('los sliders de θᵢ y f modifican MUF, FOT, banda y régimen en vivo', () => {
    renderWithProgress(<Unit1Lab />);
    const panel = visiblePanel();
    // Mediodía de verano: f_c = 9 MHz, θᵢ = 45°, f = 10 MHz.
    expect(within(panel).getByTestId('muf-value')).toHaveTextContent('12,73 MHz');
    expect(within(panel).getByTestId('fot-value')).toHaveTextContent('10,82 MHz');
    expect(within(panel).getByTestId('ionosphere-regime')).toHaveTextContent('Reflexión óptima');
    expect(within(panel).getByTestId('skip-distance')).toHaveTextContent('600 km');
    expect(within(panel).getByRole('img', { name: /Zona de silencio de 28 a 600 km/ })).toBeInTheDocument();

    setSlider(/Ángulo de incidencia/, 0);
    expect(within(panel).getByTestId('muf-value')).toHaveTextContent('9,00 MHz');
    expect(within(panel).getByTestId('fot-value')).toHaveTextContent('7,65 MHz');
    expect(within(panel).getByTestId('ionosphere-regime')).toHaveTextContent('Atraviesa la ionosfera');

    setSlider(/^Frecuencia \(/, 5);
    expect(within(panel).getByTestId('ionosphere-regime')).toHaveTextContent('Absorbida en la capa D');

    setSlider(/^Frecuencia \(/, 50);
    expect(within(panel).getByLabelText(/^Frecuencia \(VHF\)/)).toBeInTheDocument();
    expect(within(panel).getByTestId('ionosphere-regime')).toHaveTextContent('Onda espacial LOS');

    setSlider(/Frecuencia crítica/, 12);
    expect(within(panel).getByTestId('muf-value')).toHaveTextContent('12,00 MHz');
    expect(within(panel).getAllByTestId('math-formula').length).toBeGreaterThanOrEqual(3);
  });

  it('el preset nocturno quita la capa D y carga f_c = 5 MHz', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const panel = visiblePanel();
    await user.click(within(panel).getByRole('radio', { name: 'Noche de invierno' }));
    expect(within(panel).getByText('☾ Noche')).toBeInTheDocument();
    expect(within(panel).getByLabelText(/Frecuencia crítica/)).toHaveValue('5');
    setSlider(/^Frecuencia \(/, 4);
    // De noche la capa D no absorbe: 4 MHz por debajo de la FOT refleja.
    expect(within(panel).getByTestId('ionosphere-regime')).toHaveTextContent('Reflexión óptima');
  });

  it('Parcial 2017 Ej. 2: pasa de obstruido a despejado al elevar la torre A', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const panel = await openRadioLinkTab(user);
    expect(within(panel).getByLabelText('Escenario')).toHaveValue('parcial-2017');
    expect(within(panel).getByTestId('clearance-status')).toHaveTextContent('Obstruido');
    const semaforo = within(panel).getByRole('list', { name: 'Semáforo UIT' });
    expect(within(semaforo).getAllByText('no cumple')).toHaveLength(2);

    setSlider(/Altura torre A/, 277);
    expect(within(panel).getByTestId('clearance-status')).toHaveTextContent('Despejado');
    expect(within(semaforo).getAllByText('cumple')).toHaveLength(2);
    expect(within(panel).getByRole('img', { name: /despejado según UIT/ })).toBeInTheDocument();
  });

  it('el gradiente ΔN cambia K: desierto subestándar vs ducting con Tierra plana', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const panel = await openRadioLinkTab(user);
    await user.selectOptions(within(panel).getByLabelText('Escenario'), 'desert');
    expect(within(panel).getByText(/Atmósfera Subestándar/)).toBeInTheDocument();
    expect(within(panel).getByTestId('current-clearance')).toHaveTextContent(/^-?\d+ % R₁$/);
    setSlider(/Gradiente ΔN/, -170);
    expect(within(panel).getByText(/Atmósfera Ducting/)).toBeInTheDocument();
    expect(within(panel).getByText(/ducting: plana/)).toBeInTheDocument();
  });

  it('reflexión en agua + botón Vigants óptimo rescatan la señal por encima del umbral', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const panel = await openRadioLinkTab(user);
    await user.selectOptions(within(panel).getByLabelText('Escenario'), 'water-2022');
    expect(within(panel).getByRole('checkbox', { name: 'Superficie reflectante (agua)' })).toBeChecked();
    expect(within(panel).getByTestId('received-power')).toHaveTextContent('bajo umbral');
    // h_B = 73,5 m ⇒ Δr ≈ 4,998·λ: casi el nulo de Γ = −0,95 (−26,02 dB).
    expect(Number(within(panel).getByRole('meter', { name: 'Señal directa + reflejada (antena principal)' }).getAttribute('aria-valuenow'))).toBeCloseTo(-25.77, 2);

    await user.click(within(panel).getByRole('button', { name: /Aplicar Δh óptima Vigants \(7,35 m\)/ }));
    expect(within(panel).getByRole('checkbox', { name: 'Diversidad vertical (antena secundaria)' })).toBeChecked();
    expect(within(panel).getByLabelText(/Separación Δh/)).toHaveAccessibleName(/7,35 m/);
    expect(within(panel).getByTestId('received-power')).toHaveTextContent('OK');
    expect(Number(within(panel).getByRole('meter', { name: 'Combinada (selección)' }).getAttribute('aria-valuenow'))).toBeGreaterThan(5);

    await user.click(within(panel).getByRole('checkbox', { name: 'Superficie reflectante (agua)' }));
    expect(within(panel).getByRole('button', { name: /Aplicar Δh óptima Vigants/ })).toBeDisabled();
    expect(within(panel).getByRole('checkbox', { name: 'Diversidad vertical (antena secundaria)' })).toBeDisabled();
  });

  it('completar una misión suma puntos persistidos una sola vez', async () => {
    const user = userEvent.setup();
    const { storage } = renderWithProgress(<Unit1Lab />);
    const panel = await openRadioLinkTab(user);
    const mission = within(panel).getByRole('listitem', { name: 'Misión: Despejar el Parcial 2017' });

    await user.click(within(mission).getByRole('button', { name: 'Validar misión Despejar el Parcial 2017' }));
    expect(within(mission).getByRole('status')).toHaveTextContent(/Todavía no/);
    expect(storage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();

    setSlider(/Altura torre A/, 277);
    await user.click(within(mission).getByRole('button', { name: 'Validar misión Despejar el Parcial 2017' }));
    expect(within(mission).getByRole('status')).toHaveTextContent('¡Misión cumplida! +25 pts');
    expect(within(mission).getByText('Completada')).toBeInTheDocument();
    const saved = () => JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as { score: number; completedMissionIds: string[] };
    expect(saved()).toMatchObject({ score: 25, completedMissionIds: ['u1-los-parcial-2017'] });

    await user.click(within(mission).getByRole('button', { name: 'Validar misión Despejar el Parcial 2017' }));
    expect(within(mission).getByRole('status')).toHaveTextContent(/ya completada/);
    expect(saved().score).toBe(25);
    expect(within(panel).getByText('Completadas: 1/3')).toBeInTheDocument();
  });

  it('una misión HF se carga desde su botón y se valida tras ajustar la frecuencia', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const panel = visiblePanel();
    const mission = within(panel).getByRole('listitem', { name: 'Misión: NVIS nocturno' });
    await user.click(within(mission).getByRole('button', { name: 'Cargar escenario de la misión NVIS nocturno' }));
    expect(within(panel).getByRole('radio', { name: 'Noche de invierno' })).toHaveAttribute('aria-checked', 'true');
    setSlider(/^Frecuencia \(/, 3.5);
    await user.click(within(mission).getByRole('button', { name: 'Validar misión NVIS nocturno' }));
    expect(within(mission).getByRole('status')).toHaveTextContent('¡Misión cumplida!');
  });

  it('sin preferencia de movimiento disponible no hay autoplay y Play/Pausa alterna', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const play = within(visiblePanel()).getByRole('button', { name: 'Reproducir animación de la ionosfera' });
    expect(play).toHaveAttribute('aria-pressed', 'false');
    await user.click(play);
    expect(within(visiblePanel()).getByRole('button', { name: 'Pausar animación de la ionosfera' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('las figuras reales del radioenlace abren en Lightbox', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    const panel = await openRadioLinkTab(user);
    for (const title of ['Zonas de Fresnel: vista frontal y lateral', 'Atenuación por gases atmosféricos', 'Perfil del enlace en Radio Mobile']) {
      expect(within(panel).getByRole('button', { name: `Ampliar figura: ${title}` })).toBeInTheDocument();
    }
    await user.click(within(panel).getByRole('button', { name: 'Ampliar figura: Geometría del radio de Fresnel R1' }));
    expect(screen.getByRole('dialog', { name: 'Geometría del radio de Fresnel R1' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Módulo 4 — Lab U1-C · Cuadro Espectro y Antenas', () => {
  async function openSpectrumTab() {
    const user = userEvent.setup();
    const { storage } = renderWithProgress(<Unit1Lab />);
    await user.click(screen.getByRole('tab', { name: 'Lab U1-C · Cuadro Espectro y Antenas' }));
    return { user, storage, panel: visiblePanel() };
  }

  it('es la 3.ª pestaña y se alcanza también con ArrowLeft desde la primera', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit1Lab />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Lab U1-A · Ionosfera HF',
      'Lab U1-B · Radioenlace LOS',
      'Lab U1-C · Cuadro Espectro y Antenas',
    ]);
    screen.getByRole('tab', { name: 'Lab U1-A · Ionosfera HF' }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Lab U1-C · Cuadro Espectro y Antenas' })).toHaveFocus();
    expect(within(visiblePanel()).getByRole('heading', { name: 'Lab U1-C — Cuadro del Espectro y Antenas' })).toBeInTheDocument();
  });

  it.each([
    ['15 kHz VLF', 'VLF · Muy baja frecuencia', '20 km', '10 km', /SONAR/],
    ['1 MHz MF/AM', 'MF · Frecuencia media', '300 m', '150 m', /Mástil radiador vertical λ\/4/],
    ['7 MHz HF', 'HF · Alta frecuencia', '42,86 m', '21,43 m', /NVIS/],
    ['100 MHz VHF/FM', 'VHF · Muy alta frecuencia', '3 m', '1,5 m', /Yagi-Uda/],
    ['900 MHz UHF', 'UHF · Ultra alta frecuencia', '33,33 cm', '16,67 cm', /sectoriales/],
    ['6 GHz SHF', 'SHF · Super alta frecuencia', '5 cm', '2,5 cm', /Parabólica offset/],
    ['60 GHz EHF', 'EHF · Extremadamente alta frecuencia', '5 mm', '2,5 mm', /MIMO/],
  ])('la sonda con «%s» detecta la banda, λ, λ/2 y antenas', async (preset, bandText, lambda, dipole, antenna) => {
    const { user, panel } = await openSpectrumTab();
    await user.click(within(panel).getByRole('button', { name: preset }));
    expect(within(panel).getByTestId('probe-band').textContent).toBe(bandText);
    expect(within(panel).getByTestId('probe-wavelength').textContent).toBe(lambda);
    expect(within(panel).getByTestId('probe-dipole').textContent).toBe(dipole);
    expect(within(panel).getByTestId('probe-antennas')).toHaveTextContent(antenna);
  });

  it('la sonda acepta coma decimal, cambia de unidad y rechaza entradas inválidas', async () => {
    const { user, panel } = await openSpectrumTab();
    const input = within(panel).getByLabelText('Frecuencia a sondear');
    await user.clear(input);
    await user.type(input, '2,4');
    await user.selectOptions(within(panel).getByLabelText('Unidad de frecuencia'), 'GHz');
    expect(within(panel).getByTestId('probe-band')).toHaveTextContent('UHF · Ultra alta frecuencia');
    expect(within(panel).getByTestId('probe-wavelength').textContent).toBe('12,5 cm');

    for (const bad of ['-5', '0', 'abc']) {
      await user.clear(input);
      await user.type(input, bad);
      expect(within(panel).getByRole('alert')).toHaveTextContent(/mayor que 0/);
      expect(within(panel).queryByTestId('probe-band')).not.toBeInTheDocument();
    }
    await user.clear(input);
    await user.type(input, '999999999999999');
    expect(within(panel).getByRole('alert')).toHaveTextContent(/fuera del cuadro/);
  });

  it('muestra las 14 filas ELF → Rayos X, marca LF–EHF como ondas de radio y abre la ficha', async () => {
    const { user, panel } = await openSpectrumTab();
    const table = within(panel).getByRole('table', { name: /Cuadro completo de bandas/ });
    const buttons = within(table).getAllByRole('button', { name: /^Ver ficha de / });
    expect(buttons.map((b) => b.getAttribute('aria-label')?.replace('Ver ficha de ', ''))).toEqual([
      'ELF', 'VLF', 'LF', 'MF', 'HF', 'VHF', 'UHF', 'SHF', 'EHF', 'Submm', 'IR', 'V', 'UV', 'Rayos X',
    ]);
    expect(within(table).getAllByText('Onda de radio')).toHaveLength(7);

    const elf = within(table).getByRole('button', { name: 'Ver ficha de ELF' });
    expect(elf).toHaveAttribute('aria-expanded', 'false');
    await user.click(elf);
    expect(elf).toHaveAttribute('aria-expanded', 'true');
    expect(within(table).getByRole('region', { name: 'Ficha de ELF' })).toHaveTextContent(/Fe de erratas/);

    await user.click(within(table).getByText('Ondas decamétricas'));
    const sheet = within(table).getByRole('region', { name: 'Ficha de HF' });
    expect(sheet).toHaveTextContent(/dipolo λ\/2 mide/);
    expect(sheet).toHaveTextContent(/Tip de examen/);
    expect(within(table).queryByRole('region', { name: 'Ficha de ELF' })).not.toBeInTheDocument();

    within(table).getByRole('button', { name: 'Ver ficha de HF' }).focus();
    await user.keyboard('{Enter}');
    expect(within(table).queryByRole('region')).not.toBeInTheDocument();
  });

  it('el quiz del cuadro devuelve veredicto, puntaje y racha locales sin tocar el progreso global', async () => {
    const { user, storage, panel } = await openSpectrumTab();
    const quiz = within(panel).getByRole('region', { name: 'Quiz rápido del cuadro' });

    for (const [i, q] of SPECTRUM_DRILL_QUESTIONS.entries()) {
      expect(quiz).toHaveTextContent(q.prompt);
      // La primera se contesta mal para probar la devolución negativa y la racha.
      const choice = i === 0 ? (q.correctIndex + 1) % q.options.length : q.correctIndex;
      await user.click(within(quiz).getByRole('button', { name: q.options[choice] }));
      expect(within(quiz).getByRole('status')).toHaveTextContent(i === 0 ? /Incorrecto.*La respuesta era/ : /Tribunal: Correcto/);
      expect(within(quiz).getByRole('button', { name: q.options[q.correctIndex] })).toBeDisabled();
      const last = i === SPECTRUM_DRILL_QUESTIONS.length - 1;
      await user.click(within(quiz).getByRole('button', { name: last ? 'Ver resultado' : 'Siguiente pregunta' }));
    }
    const total = SPECTRUM_DRILL_QUESTIONS.length;
    expect(quiz).toHaveTextContent(`Resultado: ${total - 1} de ${total}`);
    expect(quiz).toHaveTextContent(`Mejor racha: ${total - 1}`);
    expect(storage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();

    await user.click(within(quiz).getByRole('button', { name: 'Reiniciar quiz' }));
    expect(quiz).toHaveTextContent(SPECTRUM_DRILL_QUESTIONS[0]!.prompt);
    expect(quiz).toHaveTextContent('Aciertos: 0');
  });
});
