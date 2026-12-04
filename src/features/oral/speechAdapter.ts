/**
 * Adaptador de voz del Simulador Oral sobre la Web Speech API.
 *
 * Detecta de forma segura `SpeechRecognition` / `webkitSpeechRecognition` y `speechSynthesis`; si no
 * existen (jsdom, Firefox, navegadores sin permisos) informa "no soportado" y la UI sigue funcionando
 * con el `<textarea>`. Nunca lanza: cualquier fallo del navegador llega por `onError`.
 */

export interface ListenOptions {
  readonly lang: string;
  /** Transcripción acumulada de la sesión actual (interina mientras `isFinal` es `false`). */
  readonly onTranscript: (text: string, isFinal: boolean) => void;
  readonly onError: (message: string) => void;
  readonly onEnd: () => void;
}

export interface OralSpeechAdapter {
  readonly recognitionSupported: boolean;
  readonly synthesisSupported: boolean;
  /** Inicia el dictado y devuelve una función de limpieza idempotente (desengancha y aborta). */
  startListening(options: ListenOptions): () => void;
  stopListening(): void;
  speak(text: string): void;
  stopSpeaking(): void;
}

export const ORAL_SPEECH_LANG = 'es-AR';

// Tipos mínimos: la Web Speech API no forma parte de lib.dom en todos los navegadores.
interface RecognitionAlternative {
  readonly transcript: string;
}
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: RecognitionAlternative | undefined;
}
interface RecognitionResultList {
  readonly length: number;
  readonly [index: number]: RecognitionResult | undefined;
}
interface RecognitionEvent {
  readonly results: RecognitionResultList;
}
interface RecognitionErrorEvent {
  readonly error?: string;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface SynthesisLike {
  speak(utterance: unknown): void;
  cancel(): void;
}
interface UtteranceLike {
  lang: string;
}
type UtteranceCtor = new (text: string) => UtteranceLike;

/** Subconjunto de `window` que usa el adaptador (inyectable en tests). */
export interface SpeechHost {
  readonly SpeechRecognition?: unknown;
  readonly webkitSpeechRecognition?: unknown;
  readonly speechSynthesis?: unknown;
  readonly SpeechSynthesisUtterance?: unknown;
}

const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  'not-allowed': 'Permiso de micrófono denegado. Podés escribir tu respuesta en el cuadro de texto.',
  'service-not-allowed': 'El navegador no permite el reconocimiento de voz. Escribí tu respuesta.',
  'no-speech': 'No se detectó voz. Probá de nuevo o escribí tu respuesta.',
  'audio-capture': 'No se encontró un micrófono disponible.',
  network: 'El reconocimiento de voz requiere conexión. Escribí tu respuesta.',
};
const GENERIC_ERROR = 'No se pudo usar el dictado por voz. Escribí tu respuesta en el cuadro de texto.';

const isCtor = (value: unknown): value is new (...args: never[]) => unknown => typeof value === 'function';

function isSynthesis(value: unknown): value is SynthesisLike {
  return typeof value === 'object' && value !== null && typeof (value as SynthesisLike).speak === 'function' && typeof (value as SynthesisLike).cancel === 'function';
}

function transcriptOf(results: RecognitionResultList): { text: string; isFinal: boolean } {
  const parts: string[] = [];
  let isFinal = results.length > 0;
  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    if (!result) continue;
    parts.push(result[0]?.transcript ?? '');
    isFinal = isFinal && result.isFinal;
  }
  return { text: parts.join(' ').replace(/\s+/g, ' ').trim(), isFinal };
}

const defaultHost = (): SpeechHost | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as SpeechHost));

export function createBrowserSpeechAdapter(host: SpeechHost | undefined = defaultHost()): OralSpeechAdapter {
  const recognitionCtorCandidate = host?.SpeechRecognition ?? host?.webkitSpeechRecognition;
  const RecognitionCtor = isCtor(recognitionCtorCandidate) ? (recognitionCtorCandidate as unknown as SpeechRecognitionCtor) : null;
  const synthesis = isSynthesis(host?.speechSynthesis) ? host.speechSynthesis : null;
  const Utterance = isCtor(host?.SpeechSynthesisUtterance) ? (host.SpeechSynthesisUtterance as unknown as UtteranceCtor) : null;

  let active: { recognition: SpeechRecognitionLike; release: () => void } | null = null;

  const detach = (recognition: SpeechRecognitionLike) => {
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
  };

  return {
    recognitionSupported: RecognitionCtor !== null,
    synthesisSupported: synthesis !== null && Utterance !== null,

    startListening(options) {
      active?.release();
      if (!RecognitionCtor) {
        options.onError(GENERIC_ERROR);
        options.onEnd();
        return () => undefined;
      }
      let recognition: SpeechRecognitionLike;
      try {
        recognition = new RecognitionCtor();
      } catch {
        options.onError(GENERIC_ERROR);
        options.onEnd();
        return () => undefined;
      }
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        detach(recognition);
        if (active?.recognition === recognition) active = null;
        try {
          recognition.abort();
        } catch {
          // El reconocedor ya estaba detenido.
        }
      };
      recognition.lang = options.lang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const { text, isFinal } = transcriptOf(event.results);
        options.onTranscript(text, isFinal);
      };
      recognition.onerror = (event) => options.onError(ERROR_MESSAGES[event.error ?? ''] ?? GENERIC_ERROR);
      recognition.onend = () => {
        detach(recognition);
        released = true;
        if (active?.recognition === recognition) active = null;
        options.onEnd();
      };
      active = { recognition, release };
      try {
        recognition.start();
      } catch {
        release();
        options.onError(GENERIC_ERROR);
        options.onEnd();
      }
      return release;
    },

    stopListening() {
      try {
        active?.recognition.stop();
      } catch {
        active?.release();
      }
    },

    speak(text) {
      if (!synthesis || !Utterance) return;
      try {
        synthesis.cancel();
        const utterance = new Utterance(text);
        utterance.lang = ORAL_SPEECH_LANG;
        synthesis.speak(utterance);
      } catch {
        // La lectura en voz alta es opcional: sin síntesis la pregunta sigue en pantalla.
      }
    },

    stopSpeaking() {
      try {
        synthesis?.cancel();
      } catch {
        // Nada que detener.
      }
    },
  };
}

/** Adaptador sin voz (fallback explícito y útil en tests). */
export const NO_SPEECH_ADAPTER: OralSpeechAdapter = createBrowserSpeechAdapter({});
