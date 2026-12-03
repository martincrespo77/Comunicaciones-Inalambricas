import katex from 'katex';
import { useMemo } from 'react';

interface MathFormulaProps {
  /** Expresión LaTeX (siempre proveniente de datos internos del repo). */
  readonly tex: string;
  readonly display?: boolean;
  readonly className?: string;
  /** Texto alternativo para lectores de pantalla. */
  readonly label?: string;
}

/**
 * Renderiza LaTeX con KaTeX. `trust: false` impide comandos como \href o \includegraphics,
 * y los errores de sintaxis se muestran en rojo en vez de romper la vista.
 */
export function MathFormula({ tex, display = false, className = '', label }: MathFormulaProps) {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        trust: false,
        strict: 'ignore',
        output: 'htmlAndMathml',
      }),
    [tex, display],
  );
  const Tag = display ? 'div' : 'span';
  return (
    <Tag
      className={`${display ? 'my-2 overflow-x-auto' : ''} ${className}`.trim()}
      data-testid="math-formula"
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
