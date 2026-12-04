import { useCallback, useEffect, useState } from 'react';

/** Evento no estándar de Chromium (no está en lib.dom). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

function isInstallEvent(event: Event): event is BeforeInstallPromptEvent {
  return typeof (event as Partial<BeforeInstallPromptEvent>).prompt === 'function';
}

export interface InstallPrompt {
  /** `true` sólo cuando el navegador ofrece instalación directa. */
  readonly canInstall: boolean;
  readonly promptInstall: () => Promise<void>;
}

/** Captura `beforeinstallprompt` para ofrecer un botón "Instalar app" propio. */
export function useInstallPrompt(): InstallPrompt {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPrompt = (event: Event) => {
      if (!isInstallEvent(event)) return;
      event.preventDefault();
      setDeferred(event);
    };
    const onInstalled = () => setDeferred(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferred) return;
    // El evento sólo puede usarse una vez.
    setDeferred(null);
    try {
      await deferred.prompt();
      await deferred.userChoice;
    } catch {
      // El usuario canceló o el navegador rechazó el diálogo: no hay nada que hacer.
    }
  }, [deferred]);

  return { canInstall: deferred !== null, promptInstall };
}
