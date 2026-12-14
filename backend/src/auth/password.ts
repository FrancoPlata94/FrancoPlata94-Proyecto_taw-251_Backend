export type Nivel = 'débil' | 'intermedio' | 'fuerte';

/**
 * Punto 9: clasifica la contraseña.
 * - débil:      no cumple lo mínimo (menos de 8 caracteres o falta variedad)
 * - intermedio: 8+ caracteres y al menos 4 de las 5 reglas
 * - fuerte:     10+ caracteres y las 5 reglas
 */
export function evaluarPassword(p: string) {
  const reglas: Record<string, boolean> = {
    'al menos 8 caracteres': p.length >= 8,
    'una minúscula': /[a-z]/.test(p),
    'una mayúscula': /[A-Z]/.test(p),
    'un número': /\d/.test(p),
    'un símbolo': /[^A-Za-z0-9]/.test(p),
  };
  const faltantes = Object.entries(reglas).filter(([, cumple]) => !cumple).map(([regla]) => regla);
  const puntos = 5 - faltantes.length;

  let nivel: Nivel = 'débil';
  if (puntos >= 4 && p.length >= 8) nivel = 'intermedio';
  if (puntos === 5 && p.length >= 10) nivel = 'fuerte';
  return { nivel, puntos, faltantes };
}
