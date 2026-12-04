import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ARBITER_CASES,
  DEC764_AUDIT_CASES,
  DEC764_REGULATIONS,
  ENACOM_QUESTION,
  ORG_ANSWER_OPTIONS,
  ORG_MATCH_CHALLENGES,
  VERDICT_LABELS,
} from '../../data/unit4Scenarios';
import { PROGRESS_STORAGE_KEY } from '../progress/progressStore';
import { Unit4Lab } from '../unit4/Unit4Lab';
import { MemoryStorage, renderWithProgress } from './testUtils';

type User = ReturnType<typeof userEvent.setup>;

const visiblePanel = () => screen.getByRole('tabpanel');
const saved = (storage: MemoryStorage) => JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as { score?: number; completedMissionIds?: string[] };
const completed = (storage: MemoryStorage) => saved(storage).completedMissionIds ?? [];

async function search(user: User, text: string, unit = 'MHz') {
  const input = within(visiblePanel()).getByLabelText('Frecuencia a buscar');
  await user.clear(input);
  if (text) await user.type(input, text);
  await user.selectOptions(within(visiblePanel()).getByLabelText('Unidad'), unit);
  await user.click(within(visiblePanel()).getByRole('button', { name: 'Buscar' }));
}

async function answer(user: User, card: string, option: string) {
  const item = within(visiblePanel()).getByRole('listitem', { name: card });
  await user.click(within(item).getByRole('button', { name: option }));
  return item;
}

const connectorButton = (name: string) => within(within(visiblePanel()).getByRole('group', { name: 'Conectores de hoja' })).getByRole('button', { name });

describe('Módulo 7 — Unidad 4', () => {
  it('cambia de pestaña por clic y con flechas, conservando el estado', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit4Lab />);
    const tabCabfra = screen.getByRole('tab', { name: 'CABFRA y arbitraje' });
    const tabArg = screen.getByRole('tab', { name: 'Marco argentino y Dec. 764/2000' });
    const tabOrgs = screen.getByRole('tab', { name: 'Organismos internacionales' });
    expect(tabCabfra).toHaveAttribute('aria-selected', 'true');
    await search(user, '2450');

    await user.click(tabOrgs);
    expect(tabOrgs).toHaveAttribute('aria-selected', 'true');
    expect(within(visiblePanel()).getByRole('heading', { name: 'Organismos internacionales' })).toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(tabCabfra).toHaveFocus();
    expect(within(visiblePanel()).getByTestId('band-c32-2400')).toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(tabArg).toHaveFocus();
    expect(tabArg).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(tabCabfra).toHaveAttribute('aria-selected', 'true');
  });

  it('busca 2450 MHz con tipografía CABFRA en H1 y detalle H2, y el selector de conector C32', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit4Lab />);
    await search(user, '2450');
    const sheet = within(visiblePanel()).getByTestId('band-c32-2400');
    const argentina = within(sheet).getByRole('list', { name: 'República Argentina' });
    expect(within(argentina).getByText('FIJO')).toBeInTheDocument();
    expect(within(argentina).getByText('aficionados por satélite')).toBeInTheDocument();
    expect(within(argentina).getByText('Primaria')).toBeInTheDocument();
    expect(within(argentina).getByText('Secundaria')).toBeInTheDocument();
    expect(within(sheet).getByText(/Sistemas de Baja Potencia/)).toBeInTheDocument();
    expect(within(visiblePanel()).getByTestId('band-c32-2450')).toBeInTheDocument();

    await user.click(connectorButton('C32'));
    expect(connectorButton('C32')).toHaveAttribute('aria-pressed', 'true');
    expect(within(visiblePanel()).getAllByTestId(/^band-c32/)).toHaveLength(2);
  });

  it('convierte kHz y GHz y admite coma decimal', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit4Lab />);
    await search(user, '1000', 'kHz');
    expect(within(visiblePanel()).getByTestId('band-c5-am')).toBeInTheDocument();
    await search(user, '14,2', 'GHz');
    expect(within(visiblePanel()).getByTestId('band-c46-kuup')).toBeInTheDocument();
    await search(user, '1575.42');
    expect(within(visiblePanel()).getByTestId('band-c28-gnss')).toBeInTheDocument();
  });

  it('rechaza entradas inválidas y avisa cuando la frecuencia no está curada', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit4Lab />);
    await search(user, '1575.42');
    for (const bad of ['', '0', '-5', '<script>']) {
      await search(user, bad);
      expect(within(visiblePanel()).getByText('Ingresá una frecuencia numérica mayor que 0.')).toBeInTheDocument();
      expect(within(visiblePanel()).queryByTestId(/^band-/)).not.toBeInTheDocument();
    }
    await search(user, '5');
    expect(within(visiblePanel()).getByText(/no está entre las bandas clave/)).toBeInTheDocument();
  });

  it('la misión de lectura se completa al explorar una banda secundaria y una NO ATRIBUIDA', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    renderWithProgress(<Unit4Lab />, storage);
    await search(user, '2450');
    expect(completed(storage)).toEqual([]);
    await user.click(connectorButton('C57'));
    const unattributed = within(visiblePanel()).getByTestId('band-c57-alto');
    expect(within(unattributed).getByText('NO ATRIBUIDA')).toBeInTheDocument();
    expect(completed(storage)).toEqual(['u4-cabfra-lookup']);
  });

  it('el simulador arbitra en vivo según categorías, interferencia, reclamo y banda', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit4Lab />);
    const result = () => within(visiblePanel()).getByTestId('arbitration-result');
    expect(result()).toHaveTextContent('Autorizado sin derecho a protección');
    await user.click(within(visiblePanel()).getByLabelText('El solicitante reclama protección'));
    expect(result()).toHaveTextContent('Reclamo de protección rechazado');
    await user.click(within(visiblePanel()).getByLabelText('El solicitante causa interferencia perjudicial'));
    expect(result()).toHaveTextContent('Cese o mitigación inmediata');
    expect(result()).toHaveTextContent('No puede operar');
    const challenger = within(visiblePanel()).getByRole('radiogroup', { name: 'Categoría del solicitante' });
    await user.click(within(challenger).getByRole('radio', { name: 'Primaria' }));
    expect(result()).toHaveTextContent('Coordinación entre coprimarios');
    await user.selectOptions(within(visiblePanel()).getByLabelText('Sub-banda en disputa'), 'c57-alto');
    expect(result()).toHaveTextContent('Operación prohibida');
  });

  it('la primera respuesta queda fija; 4 casos correctos completan el arbitraje una sola vez', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    renderWithProgress(<Unit4Lab />, storage);
    const [first] = ARBITER_CASES;
    if (!first) throw new Error('sin casos');
    const wrong = first.options.find((v) => v !== first.expectedVerdict);
    if (!wrong) throw new Error('sin distractor');
    const card = await answer(user, first.title, VERDICT_LABELS[wrong]);
    expect(card).toHaveTextContent('Incorrecto');
    await user.click(within(card).getByRole('button', { name: VERDICT_LABELS[first.expectedVerdict] }));
    expect(card).toHaveTextContent('Incorrecto');

    for (const c of ARBITER_CASES.slice(1, 4)) await answer(user, c.title, VERDICT_LABELS[c.expectedVerdict]);
    expect(completed(storage)).toEqual([]);
    await user.click(within(visiblePanel()).getByRole('button', { name: 'Reiniciar casos de arbitraje' }));
    for (const c of ARBITER_CASES.slice(0, 4)) await answer(user, c.title, VERDICT_LABELS[c.expectedVerdict]);
    expect(completed(storage)).toEqual(['u4-spectrum-arbiter']);
    for (const c of ARBITER_CASES.slice(4)) await answer(user, c.title, VERDICT_LABELS[c.expectedVerdict]);
    expect(saved(storage).score).toBe(25);
  });

  it('línea de tiempo, 4 reglamentos y auditoría completa del Dec. 764/2000 + ENACOM', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    renderWithProgress(<Unit4Lab />, storage);
    await user.click(screen.getByRole('tab', { name: 'Marco argentino y Dec. 764/2000' }));
    await user.click(within(visiblePanel()).getByRole('button', { name: /^Diciembre 2015 · Decreto 267\/2015$/ }));
    expect(within(visiblePanel()).getByTestId('milestone-detail')).toHaveTextContent(/Creación de ENACOM/);
    const regulations = within(visiblePanel()).getByRole('group', { name: 'Reglamentos del Decreto 764/2000' });
    expect(within(regulations).getAllByRole('button')).toHaveLength(4);
    await user.click(within(regulations).getByRole('button', { name: 'Anexo II: Interconexión' }));
    expect(within(visiblePanel()).getByTestId('regulation-detail')).toHaveTextContent(/Art\. 18\.2/);

    for (const [i, c] of DEC764_AUDIT_CASES.entries()) {
      await answer(user, `Expediente ${i + 1}`, DEC764_REGULATIONS.find((r) => r.id === c.answer)?.shortName ?? '');
    }
    expect(completed(storage)).toEqual([]);
    await answer(user, 'Rol de ENACOM', ENACOM_QUESTION.options.find((o) => o.id === ENACOM_QUESTION.correctOptionId)?.label ?? '');
    expect(completed(storage)).toEqual(['u4-dec764-audit']);
  });

  it('el emparejamiento UIT / ISO / IEC / IEEE completa su misión', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    renderWithProgress(<Unit4Lab />, storage);
    await user.click(screen.getByRole('tab', { name: 'Organismos internacionales' }));
    for (const name of ['UIT / ITU', 'ISO', 'IEC / CEI', 'IEEE']) expect(within(visiblePanel()).getByRole('article', { name })).toBeInTheDocument();
    for (const [i, c] of ORG_MATCH_CHALLENGES.entries()) {
      expect(completed(storage)).toEqual([]);
      await answer(user, `Competencia ${i + 1}`, ORG_ANSWER_OPTIONS.find((o) => o.id === c.answer)?.label ?? '');
    }
    expect(completed(storage)).toEqual(['u4-orgs-match']);
  });

  it('cargar el escenario de una misión abre su pestaña y reinicia solo esa sección', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit4Lab />);
    await user.click(screen.getByRole('tab', { name: 'Organismos internacionales' }));
    await answer(user, 'Competencia 1', 'UIT-R');
    await user.click(screen.getByRole('button', { name: 'Cargar escenario de la misión Auditoría del Decreto 764/2000' }));
    expect(screen.getByRole('tab', { name: 'Marco argentino y Dec. 764/2000' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Organismos internacionales' }));
    expect(within(visiblePanel()).getByRole('listitem', { name: 'Competencia 1' })).toHaveTextContent('Correcto');
    await user.click(screen.getByRole('button', { name: 'Cargar escenario de la misión Competencias de UIT, ISO, IEC e IEEE' }));
    expect(within(visiblePanel()).getByRole('listitem', { name: 'Competencia 1' })).not.toHaveTextContent('Correcto');
  });

  it('muestra las figuras del curso y las abre en Lightbox', async () => {
    const user = userEvent.setup();
    renderWithProgress(<Unit4Lab />);
    await user.click(screen.getByRole('button', { name: /Bandas de radioenlace/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
