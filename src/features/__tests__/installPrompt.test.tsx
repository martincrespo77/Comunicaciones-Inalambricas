import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { MemoryStorage } from './testUtils';

/** Simula el evento no estándar de Chromium que habilita la instalación. */
function fireBeforeInstallPrompt() {
  const prompt = vi.fn(() => Promise.resolve());
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome: 'accepted' as const }),
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

describe('PWA — botón "Instalar app"', () => {
  it('no aparece si el navegador no ofrece instalación', () => {
    render(<App storage={new MemoryStorage()} />);
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });

  it('aparece con beforeinstallprompt, dispara el diálogo una sola vez y se oculta', async () => {
    const user = userEvent.setup();
    render(<App storage={new MemoryStorage()} />);
    const { event, prompt } = fireBeforeInstallPrompt();
    expect(event.defaultPrevented).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Instalar app' }));
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });

  it('se oculta cuando la app ya quedó instalada', () => {
    render(<App storage={new MemoryStorage()} />);
    fireBeforeInstallPrompt();
    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });
});
