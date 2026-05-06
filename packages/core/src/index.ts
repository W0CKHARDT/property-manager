/**
 * Pacchetto core di Property Manager
 * @version 1.0.0
 */

// Esportiamo tutto dalle altre cartelle
export * from './types';
export * from './utils';
export * from './services';

// Versione del pacchetto
export const VERSION = '1.0.0';

// Configurazione di default
export const DEFAULT_CONFIG = {
  appName: 'Property Manager',
  version: VERSION
};