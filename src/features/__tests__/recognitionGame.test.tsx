import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { RECOGNITION_CHALLENGES } from '../../data/recognitionChallenges';
import { RecognitionGame } from '../challenge/RecognitionGame';
import { ROUND_SIZE, identityOrder } from '../challenge/roundBuilder';
import { PROGRESS_STORAGE_KEY, type ProgressState } from '../progress/progressStore';
import { MemoryStorage, renderWithProgress } from './testUtils';

function optionButtons() {
  return within(screen.getByRole('group', { name: 'Opciones de respuesta' })).getAllByRole('button');
}

function correctIndex(caseIndex: number): number {
  const c = RECOGNITION_CHALLENGES[caseIndex];
  if (!c) throw new Error(`caso ${caseIndex} inexistente`);
  return c.options.findIndex((o) => o.isCorrect);
}

describe('Módulo 3 — Desafío de Reconocimiento y Criterio Oral', () => {
  it('muestra el primer caso de una ronda de 16', () => {
    renderWithProgress(<RecognitionGame random={identityOrder} />);
    expect(screen.getByTestId('case-counter')).toHaveTextContent(`Caso 1 de ${ROUND_SIZE}`);
    expect(screen.getByTestId('case-prompt')).toHaveTextContent(RECOGNITION_CHALLENGES[0]?.prompt ?? '');
    expect(optionButtons()).toHaveLength(4);
  });

  it('respuesta correcta: feedback de tribunal, explicación de cada opción, fórmula, figura y racha persistida', async () => {
    const user = userEvent.setup();
    const { storage } = renderWithProgress(<RecognitionGame random={identityOrder} />);
    await user.click(optionButtons()[correctIndex(0)] as HTMLElement);

    const feedback = screen.getByTestId('tribunal-feedback');
    expect(feedback).toHaveTextContent('Tribunal: correcto.');
    expect(within(feedback).getAllByRole('listitem')).toHaveLength(4);
    expect(within(feedback).getByTestId('math-formula')).toBeInTheDocument();
    expect(within(feedback).getByRole('button', { name: /Ampliar figura/ })).toBeInTheDocument();
    optionButtons().forEach((b) => expect(b).toBeDisabled());

    const saved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as ProgressState;
    expect(saved.score).toBe(10);
    expect(saved.streak).toBe(1);
    expect(saved.masteredChallengeIds).toEqual([RECOGNITION_CHALLENGES[0]?.id]);
  });

  it('respuesta incorrecta corta la racha y marca la opción correcta', async () => {
    const user = userEvent.setup();
    const { storage } = renderWithProgress(<RecognitionGame random={identityOrder} />);
    await user.click(optionButtons()[correctIndex(0)] as HTMLElement);
    await user.click(screen.getByRole('button', { name: 'Siguiente caso' }));
    expect(screen.getByTestId('case-counter')).toHaveTextContent('Caso 2 de 16');

    const wrong = RECOGNITION_CHALLENGES[1]?.options.findIndex((o) => !o.isCorrect) ?? -1;
    await user.click(optionButtons()[wrong] as HTMLElement);
    expect(screen.getByTestId('tribunal-feedback')).toHaveTextContent('Tribunal: incorrecto.');
    const saved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as ProgressState;
    expect(saved.streak).toBe(0);
    expect(saved.bestStreak).toBe(1);
    expect(saved.score).toBe(10);
  });

  it('flujo completo dentro de la App: 16 casos, resumen, mejor puntaje persistido y recuperado', async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    const { unmount } = render(<App storage={storage} challengeRandom={identityOrder} />);
    await user.click(screen.getByRole('button', { name: 'Desafío' }));

    for (let i = 0; i < ROUND_SIZE; i += 1) {
      expect(screen.getByTestId('case-counter')).toHaveTextContent(`Caso ${i + 1} de ${ROUND_SIZE}`);
      const answerIdx = i === 3 ? (RECOGNITION_CHALLENGES[i]?.options.findIndex((o) => !o.isCorrect) ?? 0) : correctIndex(i);
      await user.click(optionButtons()[answerIdx] as HTMLElement);
      await user.click(screen.getByRole('button', { name: i === ROUND_SIZE - 1 ? 'Ver resultado' : 'Siguiente caso' }));
    }

    expect(screen.getByTestId('round-summary')).toHaveTextContent('Acertaste 15 de 16 casos (150 puntos).');
    expect(screen.getByLabelText('Puntaje total')).toHaveTextContent('★ 150 pts');
    const saved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}') as ProgressState;
    expect(saved.bestRoundScore).toBe(150);
    expect(saved.bestStreak).toBe(12);
    expect(saved.roundsPlayed).toBe(1);
    expect(saved.masteredChallengeIds).toHaveLength(15);

    unmount();
    render(<App storage={storage} />);
    expect(screen.getByLabelText('Puntaje total')).toHaveTextContent('★ 150 pts');
    await user.click(screen.getByRole('button', { name: 'Desafío' }));
    expect(screen.getByText('Mejor ronda').nextElementSibling).toHaveTextContent('150');
  });

  it('“Nueva ronda” reinicia el contador', async () => {
    const user = userEvent.setup();
    renderWithProgress(<RecognitionGame random={identityOrder} />);
    for (let i = 0; i < ROUND_SIZE; i += 1) {
      await user.click(optionButtons()[0] as HTMLElement);
      await user.click(screen.getByRole('button', { name: /Siguiente caso|Ver resultado/ }));
    }
    await user.click(screen.getByRole('button', { name: /Nueva ronda/ }));
    expect(screen.getByTestId('case-counter')).toHaveTextContent('Caso 1 de 16');
  });
});
