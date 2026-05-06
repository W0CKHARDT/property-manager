// Funzioni di utilità

/**
 * Formatta una data in formato ISO
 */
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Genera un ID casuale (semplice, solo per sviluppo)
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

/**
 * Valida un indirizzo email
 */
export function isValidEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}