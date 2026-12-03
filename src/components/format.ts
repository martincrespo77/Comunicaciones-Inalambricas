/** Número con coma decimal para textos en es-AR. */
export function fmt(value: number, digits = 2): string {
  return value.toFixed(digits).replace('.', ',');
}

/** Número con coma decimal para LaTeX (`{,}` evita el espacio de puntuación). */
export function texNum(value: number, digits = 2): string {
  return value.toFixed(digits).replace('.', '{,}');
}
