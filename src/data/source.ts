import type { FarmData, LiveSnapshot, SourceStatus } from './types';
import { DATA } from './mock';

/**
 * Where the app gets its farm. The layout, history and insights come from `farm`;
 * live readings arrive through `onSnapshot`. A live source can replace the mock one
 * without touching the UI.
 */
export interface DataSource {
  readonly kind: 'mock' | 'esp32';
  readonly farm: FarmData;
  connect(): void;
  disconnect(): void;
  onStatus(cb: (s: SourceStatus) => void): () => void;
  onSnapshot(cb: (s: LiveSnapshot) => void): () => void;
  /** Ask the field hardware to open or close a valve. The mock source does nothing: the UI simulates it. */
  setValve(id: number, open: boolean): void;
  /** Ask the hardware to open or close one palm's valve (palm number, 1-based). */
  setPalmValve(palm: number, open: boolean): void;
}

/** Demo data only. All readings are simulated in the store. */
export class MockSource implements DataSource {
  readonly kind = 'mock' as const;
  readonly farm = DATA;
  connect() {}
  disconnect() {}
  onStatus(cb: (s: SourceStatus) => void) {
    cb('demo');
    return () => {};
  }
  onSnapshot() {
    return () => {};
  }
  setValve() {}
  setPalmValve() {}
}

/** Tiny typed event emitter shared by sources. */
export class Emitter<T> {
  private subs = new Set<(v: T) => void>();
  on(cb: (v: T) => void) {
    this.subs.add(cb);
    return () => {
      this.subs.delete(cb);
    };
  }
  emit(v: T) {
    this.subs.forEach(cb => cb(v));
  }
}
