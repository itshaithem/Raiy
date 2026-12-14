import { esp32ConfigFromEnv, Esp32Source } from './esp32';
import { MockSource, type DataSource } from './source';

const cfg = esp32ConfigFromEnv();

/** The app's single data source: ESP32 when VITE_ESP32_URL is set, otherwise demo data. */
export const source: DataSource = cfg ? new Esp32Source(cfg) : new MockSource();
export const DATA = source.farm;

export { STC, ZCOL, SATELLITE, PLACES } from './mock';
export type * from './types';
