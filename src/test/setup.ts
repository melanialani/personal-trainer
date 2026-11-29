// Node test environment: give the storage code a browser-like localStorage and IndexedDB.
import 'fake-indexeddb/auto';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  /** Bytes allowed before setItem throws, like a full browser quota. */
  quota = Infinity;
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    const used = Array.from(this.map.entries()).reduce((total, [k, v]) => (k === key ? total : total + k.length + v.length), 0);
    if (used + key.length + value.length > this.quota) throw new DOMException('Quota exceeded', 'QuotaExceededError');
    this.map.set(key, String(value));
  }
}

Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true });
