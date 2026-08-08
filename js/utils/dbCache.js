import { SCHEMA_VERSION, CACHE_EXPIRY_DAYS } from '../config.js';

const DB_NAME = 'StatsKelantanGIS_DB';
const STORE_NAME = 'geojson_cache';

class DBCacheManager {
  constructor() {
    this.db = null;
  }

  async openDB() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };
      request.onerror = (e) => {
        console.error('Gagal membuka IndexedDB:', e);
        reject(e);
      };
    });
  }

  async setCache(key, geojsonData, datasetType = 'districts', sourceUrl = 'local') {
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record = {
        key,
        geojsonData,
        datasetType,
        sourceUrl,
        timestamp: Date.now(),
        schemaVersion: SCHEMA_VERSION
      };
      store.put(record);
      return new Promise((resolve) => {
        tx.oncomplete = () => resolve(true);
      });
    } catch (e) {
      console.warn('Gagal menyimpan cache IndexedDB:', e);
      return false;
    }
  }

  async getCache(key) {
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(key);

      return new Promise((resolve) => {
        request.onsuccess = () => {
          const record = request.result;
          if (!record) return resolve(null);

          // Validate schema version
          if (record.schemaVersion !== SCHEMA_VERSION) {
            console.warn('IndexedDB cache luput kerana versi skema berbeza.');
            return resolve(null);
          }

          // Validate 7 days staleness
          const ageInMs = Date.now() - record.timestamp;
          const maxAgeInMs = CACHE_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
          if (ageInMs > maxAgeInMs) {
            console.warn('IndexedDB cache luput (lebih 7 hari).');
            return resolve(null);
          }

          resolve(record);
        };
        request.onerror = () => resolve(null);
      });
    } catch (e) {
      return null;
    }
  }

  async clearCache() {
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
    } catch (e) {
      console.warn('Gagal mengosongkan IndexedDB cache:', e);
    }
  }
}

export const dbCache = new DBCacheManager();
