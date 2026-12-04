import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { BLIND_BOARDS } from '../../data/oralExamBank';
import { OralExamSimulator } from '../oral/OralExamSimulator';
import { NO_SPEECH_ADAPTER, createBrowserSpeechAdapter, type ListenOptions, type OralSpeechAdapter } from '../oral/speechAdapter';
import { PROGRESS_STORAGE_KEY, type KeyValueStorage } from '../progress/progressStore';
import { MemoryStorage, renderWithProgress } from './testUtils';

type User = ReturnType<typeof userEvent.setup>;

const visiblePanel = () => screen.getByRole('tabpanel');
const saved = (storage: KeyValueStorage) => JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as { score?: number; completedMissionIds?: string[] };
const completed = (storage: KeyValueStorage) => saved(storage).completedMissionIds ?? [];

/** Adaptador de voz simulado: guarda las opciones del dictado para disparar transcripciones a mano. */
function fakeSpeech() {
  let listen: ListenOptions | null = null;
  const release = vi.fn();
  const adapter: OralSpeechAdapter = {
    recognitionSupported: true,
    synthesisSupported: true,
    startListening: vi.fn((options: ListenOptions) => {
      listen = options;
      return release;
    }),
    stopListening: vi.fn(() => listen?.onEnd()),
    speak: vi.fn(),
    stopSpeaking: vi.fn(),
  };
  const say = (text: string) =>
    act(() => {
      listen?.onTranscript(text, true);
      listen?.onEnd();
    });
  return { adapter, release, say };
}

async function answer(user: User, text: string) {
  const box = within(visiblePanel()).getByLabelText('Tu respuesta oral');
  await user.clear(box);
  await user.click(box);
  if (text) await user.paste(text);
  await user.click(within(visiblePanel()).getByRole('button', { name: 'Evaluar respuesta' }));
}

describe('Módulo 8 — Simulador de Examen Oral Final', () => {
  it('cambia entre las 3 pestañas por clic y con flechas', async () => {
    const user = userEvent.setup();
    renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={NO_SPEECH_ADAPTER} />);
    expect(screen.getByRole('heading', { name: 'Simulador de Examen Oral Final' })).toBeInTheDocument();
    const tribunal = screen.getByRole('tab', { name: 'Mesa Oral (2 bolillas)' });
    const board = screen.getByRole('tab', { name: 'Pizarrón Mudo' });
    const bank = screen.getByRole('tab', { name: 'Banco Real 2017–2025' });
    expect(tribunal).toHaveAttribute('aria-selected', 'true');
    expect(within(visiblePanel()).getByRole('button', { name: 'Sortear 2 bolillas' })).toBeInTheDocument();

    await user.click(bank);
    expect(bank).toHaveAttribute('aria-selected', 'true');
    expect(within(visiblePanel()).getByLabelText('Buscar en el banco')).toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(tribunal).toHaveFocus();
    expect(tribunal).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(board).toHaveFocus();
    expect(within(visiblePanel()).getByTestId('blind-board-svg')).toBeInTheDocument();
    await user.keyboard('{ArrowLeft}');
    expect(tribunal).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(3);
  });

  it('sortea 2 bolillas de unidades distintas, recorre las 4 preguntas con dictado y emite el Acta', async () => {
    const user = userEvent.setup();
    const { adapter, say } = fakeSpeech();
    const { storage } = renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={adapter} />);
    await user.click(screen.getByRole('button', { name: 'Sortear 2 bolillas' }));
    const drawn = within(visiblePanel()).getByRole('list', { name: 'Bolillas sorteadas' });
    const items = within(drawn).getAllByRole('listitem', { name: /^Bolilla \d/ });
    expect(items.map((li) => li.getAttribute('aria-label'))).toEqual([
      'Bolilla 1: Ionosfera, HF y Modos de Propagación',
      'Bolilla 3: Órbitas, Look Angles, Antenas y G/T Satelital',
    ]);
    expect(within(drawn).getByText('Capas D, E, F1 y F2')).toBeInTheDocument();

    // Pregunta 1 (Guía 2021): lectura en voz alta y dictado simulado.
    expect(within(visiblePanel()).getByRole('heading', { name: 'Pregunta 1 de 4' })).toBeInTheDocument();
    expect(within(visiblePanel()).getByText('Fuente: Guía 2021')).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Leer pregunta' }));
    expect(adapter.speak).toHaveBeenCalledWith(expect.stringMatching(/mecanismo típico de propagación en la banda de HF/));
    expect(within(visiblePanel()).getByRole('button', { name: 'Siguiente pregunta' })).toBeDisabled();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Dictar por voz' }));
    expect(adapter.startListening).toHaveBeenCalledWith(expect.objectContaining({ lang: 'es-AR' }));
    expect(within(visiblePanel()).getByRole('button', { name: 'Detener micrófono' })).toBeInTheDocument();
    say('Se refleja en la ionosfera entre 3 y 30 MHz; debajo hay onda de superficie y arriba la atraviesa.');
    expect(within(visiblePanel()).getByLabelText('Tu respuesta oral')).toHaveValue('Se refleja en la ionosfera entre 3 y 30 MHz; debajo hay onda de superficie y arriba la atraviesa.');
    expect(within(visiblePanel()).getByRole('button', { name: 'Dictar por voz' })).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Evaluar respuesta' }));
    expect(within(visiblePanel()).getByText('Veredicto: PROMOCIONADO')).toBeInTheDocument();
    expect(within(visiblePanel()).getByText('100 %')).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Siguiente pregunta' }));

    await answer(user, 'La capa D a 50 a 90 km absorbe; la E de 90 a 140 km; la F1 de 140 a 210 km solo de día; la F2 tiene la mayor densidad.');
    expect(within(visiblePanel()).getByText('Veredicto: PROMOCIONADO')).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Siguiente pregunta' }));

    await answer(user, 'LEO como Starlink, MEO como GPS, GEO como ARSAT y HEO como Molniya.');
    expect(within(visiblePanel()).getByText('Veredicto: PROMOCIONADO')).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Siguiente pregunta' }));

    // Pregunta 4: respuesta flojita, rescatada por la autoevaluación de matices orales.
    await answer(user, 'Está fijo en el cielo y no requiere seguimiento.');
    expect(within(visiblePanel()).getByText('Veredicto: A REFORZAR')).toBeInTheDocument();
    expect(within(visiblePanel()).getByRole('checkbox', { name: /No requiere seguimiento/ })).toBeDisabled();
    await user.click(within(visiblePanel()).getByRole('checkbox', { name: /Órbita ecuatorial/ }));
    await user.click(within(visiblePanel()).getByRole('checkbox', { name: /Baja cobertura de los polos/ }));
    expect(within(visiblePanel()).getByText('Veredicto: APROBADO')).toBeInTheDocument();
    expect(within(visiblePanel()).getByRole('heading', { name: 'Respuesta modelo' })).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Cerrar mesa y ver acta' }));

    const acta = within(visiblePanel()).getByRole('region', { name: 'Acta del Tribunal' });
    expect(within(acta).getByText('93,8 %')).toBeInTheDocument();
    expect(within(acta).getAllByText('PROMOCIONADO')).toHaveLength(3);
    expect(within(acta).getByRole('rowheader', { name: 'Bolilla 1: Ionosfera, HF y Modos de Propagación' })).toBeInTheDocument();
    expect(within(acta).getByRole('row', { name: /Bolilla 1:/ })).toHaveTextContent('100 %');
    expect(within(acta).getByRole('row', { name: /Bolilla 3:/ })).toHaveTextContent('87,5 %');
    expect(screen.getByText('4 de 4 respuestas aprobadas')).toBeInTheDocument();
    expect(completed(storage)).toEqual(expect.arrayContaining(['oral-tribunal-pass', 'oral-voice-or-defense']));

    await user.click(within(acta).getByRole('button', { name: 'Sortear nueva mesa' }));
    expect(within(visiblePanel()).getByRole('heading', { name: 'Pregunta 1 de 4' })).toBeInTheDocument();
  });

  it('sin API de voz ofrece un fallback limpio por texto', async () => {
    const user = userEvent.setup();
    renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={NO_SPEECH_ADAPTER} />);
    await user.click(screen.getByRole('button', { name: 'Sortear 2 bolillas' }));
    expect(within(visiblePanel()).queryByRole('button', { name: 'Dictar por voz' })).not.toBeInTheDocument();
    expect(within(visiblePanel()).queryByRole('button', { name: 'Leer pregunta' })).not.toBeInTheDocument();
    expect(within(visiblePanel()).getByRole('note')).toHaveTextContent(/no ofrece dictado por voz/);
    expect(within(visiblePanel()).getByLabelText('Tu respuesta oral')).toBeEnabled();
    await answer(user, 'Onda ionosférica en HF.');
    expect(within(visiblePanel()).getByText(/Cobertura de puntos clave/)).toBeInTheDocument();
  });

  it('libera el micrófono y corta la lectura al desmontar', async () => {
    const user = userEvent.setup();
    const { adapter, release } = fakeSpeech();
    const { unmount } = renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={adapter} />);
    await user.click(screen.getByRole('button', { name: 'Sortear 2 bolillas' }));
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Dictar por voz' }));
    unmount();
    expect(release).toHaveBeenCalled();
    expect(adapter.stopSpeaking).toHaveBeenCalled();
  });

  it('pizarrón mudo: sin rótulos, asigna todos los marcadores, corrige al 100 % y muestra qué decir', async () => {
    const user = userEvent.setup();
    const { storage } = renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={NO_SPEECH_ADAPTER} />);
    await user.click(screen.getByRole('tab', { name: 'Pizarrón Mudo' }));

    for (const board of [BLIND_BOARDS[3], BLIND_BOARDS[4]]) {
      if (!board) throw new Error('pizarrón faltante');
      await user.click(within(visiblePanel()).getByRole('radio', { name: board.title }));
      const svg = within(visiblePanel()).getByTestId('blind-board-svg');
      // El SVG solo contiene los números de los marcadores: ningún rótulo revela las partes.
      expect([...svg.querySelectorAll('text')].map((t) => t.textContent)).toEqual(board.hotspots.map((h) => String(h.markerNumber)));
      for (const h of board.hotspots) expect(svg.textContent).not.toContain(h.label);

      await user.click(within(visiblePanel()).getByRole('button', { name: 'Marcador 2' }));
      expect(within(visiblePanel()).getByLabelText('Concepto del marcador 2')).toHaveFocus();
      for (const h of board.hotspots) {
        await user.selectOptions(within(visiblePanel()).getByLabelText(`Concepto del marcador ${h.markerNumber}`), h.label);
      }
      await user.click(within(visiblePanel()).getByRole('button', { name: 'Corregir pizarrón' }));
      const feedback = within(visiblePanel()).getByRole('region', { name: 'Devolución del pizarrón' });
      expect(within(feedback).getByText(/Puntaje del pizarrón/)).toHaveTextContent('100 %');
      expect(within(feedback).getByText(/Pizarrón completo sin errores/)).toBeInTheDocument();
      expect(within(feedback).getByText(board.hotspots[0]?.examCue ?? '')).toBeInTheDocument();
      expect(within(visiblePanel()).getByRole('button', { name: 'Marcador 1, correcto' })).toBeInTheDocument();
    }
    expect(completed(storage)).toContain('oral-blind-board-clear');
  });

  it('pizarrón mudo: marca errores y el modo ensayo oculta las ayudas', async () => {
    const user = userEvent.setup();
    renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={NO_SPEECH_ADAPTER} />);
    await user.click(screen.getByRole('tab', { name: 'Pizarrón Mudo' }));
    const board = BLIND_BOARDS[0];
    if (!board) throw new Error('pizarrón faltante');
    await user.selectOptions(within(visiblePanel()).getByLabelText('Concepto del marcador 1'), board.hotspots[1]?.label ?? '');
    expect(within(visiblePanel()).getByText(/^Ayuda:/)).toBeInTheDocument();
    await user.click(within(visiblePanel()).getByLabelText('Modo ensayo oral (ocultar ayudas)'));
    expect(within(visiblePanel()).queryByText(/^Ayuda:/)).not.toBeInTheDocument();
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Corregir pizarrón' }));
    expect(within(visiblePanel()).getByRole('button', { name: 'Marcador 1, incorrecto' })).toBeInTheDocument();
    expect(within(visiblePanel()).getByText(/6 marcador\(es\) para revisar/)).toBeInTheDocument();
  });

  it('banco real: filtra por unidad y tipo, busca sin tildes y practica con fórmula y respuesta modelo', async () => {
    const user = userEvent.setup();
    const { storage } = renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={NO_SPEECH_ADAPTER} />);
    await user.click(screen.getByRole('tab', { name: 'Banco Real 2017–2025' }));
    const list = () => within(visiblePanel()).getByRole('list', { name: 'Preguntas del banco' });

    await user.click(within(visiblePanel()).getByRole('radio', { name: 'U4' }));
    await user.click(within(visiblePanel()).getByRole('radio', { name: 'Regulación' }));
    const u4 = within(list()).getAllByRole('listitem');
    expect(u4.length).toBeGreaterThanOrEqual(12);
    expect(u4.every((li) => within(li).queryByText('U4') !== null)).toBe(true);

    await user.type(within(visiblePanel()).getByLabelText('Buscar en el banco'), 'telefonica');
    expect(within(list()).getAllByRole('listitem')).toHaveLength(1);
    await user.click(within(list()).getByRole('button', { name: /Practicar: Resumí la evolución regulatoria/ }));
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Revelar respuesta modelo' }));
    expect(within(visiblePanel()).getByRole('region', { name: 'Respuesta modelo' })).toHaveTextContent(/Decreto 764\/2000/);
    await answer(user, 'Ley 19.798 con ENTel, privatización con Telecom y Telefónica, Decreto 264/98 de liberalización y apertura con el 764.');

    await user.click(within(visiblePanel()).getByRole('radio', { name: 'U1' }));
    await user.click(within(visiblePanel()).getByRole('radio', { name: 'Cálculo' }));
    await user.clear(within(visiblePanel()).getByLabelText('Buscar en el banco'));
    await user.type(within(visiblePanel()).getByLabelText('Buscar en el banco'), 'FACTIBLE');
    await user.click(within(list()).getByRole('button', { name: /Practicar: Radioenlace de 2,5 GHz y 25 km/ }));
    await answer(user, 'A0 = 128,37 dB, Pr = -92,37 dBm: no es factible, falta ganancia.');
    const model = within(visiblePanel()).getByRole('region', { name: 'Respuesta modelo' });
    expect(within(model).getByTestId('math-formula')).toBeInTheDocument();
    expect(model).toHaveTextContent(/128,37 dB/);
    expect(within(visiblePanel()).getByText('Veredicto: PROMOCIONADO')).toBeInTheDocument();

    await user.click(within(visiblePanel()).getByRole('radio', { name: 'Todos' }));
    await user.clear(within(visiblePanel()).getByLabelText('Buscar en el banco'));
    await user.click(within(list()).getByRole('button', { name: /Practicar: Describí las capas de la ionosfera/ }));
    await answer(user, '');
    expect(completed(storage)).not.toContain('oral-bank-drill');
    await user.click(within(list()).getByRole('button', { name: /Practicar: Definí el factor K/ }));
    await answer(user, 'K = 4/3 en atmósfera estándar.');
    expect(completed(storage)).toContain('oral-bank-drill');
  });

  it('acredita y persiste las misiones oral-* sin doble puntaje', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    const first = renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={NO_SPEECH_ADAPTER} />, storage);
    await user.click(screen.getByRole('tab', { name: 'Banco Real 2017–2025' }));
    await user.click(within(visiblePanel()).getAllByRole('button', { name: /^Practicar:/ })[0] as HTMLElement);
    await answer(user, 'Se refleja en la ionosfera entre 3 y 30 MHz, debajo onda de superficie y arriba la atraviesa.');
    expect(completed(storage)).toEqual(['oral-voice-or-defense']);
    expect(saved(storage).score).toBe(25);

    await user.click(screen.getByRole('button', { name: 'Validar misión Defensa oral completa' }));
    expect(screen.getByText(/Misión ya completada: no suma puntos extra/)).toBeInTheDocument();
    await answer(user, 'Ionosfera 3 y 30 MHz superficie atraviesa');
    expect(saved(storage).score).toBe(25);
    first.unmount();

    renderWithProgress(<OralExamSimulator random={() => 0} speechAdapter={NO_SPEECH_ADAPTER} />, storage);
    expect(screen.getByRole('listitem', { name: 'Misión: Defensa oral completa' })).toHaveTextContent('Completada');
    expect(screen.getByText('Completadas: 1/4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cargar escenario de la misión Pizarrón mudo sin errores' }));
    expect(screen.getByRole('tab', { name: 'Pizarrón Mudo' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('createBrowserSpeechAdapter', () => {
  it('sin API de voz informa no soportado y no lanza', () => {
    const adapter = createBrowserSpeechAdapter({});
    expect(adapter.recognitionSupported).toBe(false);
    expect(adapter.synthesisSupported).toBe(false);
    const onError = vi.fn();
    const onEnd = vi.fn();
    const release = adapter.startListening({ lang: 'es-AR', onTranscript: vi.fn(), onError, onEnd });
    expect(onError).toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalled();
    expect(() => {
      release();
      adapter.stopListening();
      adapter.speak('hola');
      adapter.stopSpeaking();
    }).not.toThrow();
    expect(createBrowserSpeechAdapter(undefined).recognitionSupported).toBe(false);
  });

  it('configura es-AR, resultados interinos y limpia los manejadores al liberar', () => {
    const instances: FakeRecognition[] = [];
    class FakeRecognition {
      lang = '';
      interimResults = false;
      continuous = true;
      maxAlternatives = 0;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn();
      abort = vi.fn();
      constructor() {
        instances.push(this);
      }
    }
    const synth = { speak: vi.fn(), cancel: vi.fn() };
    class Utterance {
      lang = '';
      readonly text: string;
      constructor(text: string) {
        this.text = text;
      }
    }
    const adapter = createBrowserSpeechAdapter({ webkitSpeechRecognition: FakeRecognition, speechSynthesis: synth, SpeechSynthesisUtterance: Utterance });
    expect(adapter.recognitionSupported).toBe(true);
    expect(adapter.synthesisSupported).toBe(true);

    const onTranscript = vi.fn();
    const onError = vi.fn();
    const release = adapter.startListening({ lang: 'es-AR', onTranscript, onError, onEnd: vi.fn() });
    const rec = instances[0] as FakeRecognition;
    expect(rec).toMatchObject({ lang: 'es-AR', interimResults: true, continuous: false });
    expect(rec.start).toHaveBeenCalled();
    rec.onresult?.({ results: { length: 2, 0: { isFinal: true, length: 1, 0: { transcript: 'capa ' } }, 1: { isFinal: false, length: 1, 0: { transcript: ' F2' } } } });
    expect(onTranscript).toHaveBeenCalledWith('capa F2', false);
    rec.onerror?.({ error: 'not-allowed' });
    expect(onError).toHaveBeenCalledWith(expect.stringMatching(/Permiso de micrófono denegado/));
    release();
    expect(rec.abort).toHaveBeenCalled();
    expect(rec.onresult).toBeNull();
    expect(rec.onend).toBeNull();

    adapter.speak('¿Qué es la MUF?');
    expect(synth.cancel).toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledWith(expect.objectContaining({ text: '¿Qué es la MUF?', lang: 'es-AR' }));
  });
});
