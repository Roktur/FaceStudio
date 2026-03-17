
const DB_NAME = 'NanoBananaDB';
const DB_VERSION = 2; // Incremented for history support
const STORE_PRESETS = 'presets';
const STORE_HISTORY = 'history';

interface BaseItem {
  id: string;
  timestamp: number;
}

export const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains(STORE_PRESETS)) {
        const store = db.createObjectStore(STORE_PRESETS, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        const store = db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const getStore = async (storeName: string, mode: IDBTransactionMode) => {
  const db = await openDB();
  const tx = db.transaction(storeName, mode);
  return tx.objectStore(storeName);
};

// Generic Helpers
export const addItem = async <T extends BaseItem>(storeName: string, item: T): Promise<void> => {
  const store = await getStore(storeName, 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.put(item);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const getAllItems = async <T extends BaseItem>(storeName: string): Promise<T[]> => {
  const store = await getStore(storeName, 'readonly');
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => {
      const results = request.result as T[];
      // Sort desc by timestamp
      results.sort((a, b) => b.timestamp - a.timestamp);
      resolve(results);
    };
    request.onerror = () => reject(request.error);
  });
};

export const deleteItem = async (storeName: string, id: string): Promise<void> => {
  const store = await getStore(storeName, 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const clearStore = async (storeName: string): Promise<void> => {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
};

// Typed Wrappers
export const db = {
    presets: {
        add: (item: any) => addItem(STORE_PRESETS, item),
        getAll: () => getAllItems<any>(STORE_PRESETS),
        delete: (id: string) => deleteItem(STORE_PRESETS, id),
        clear: () => clearStore(STORE_PRESETS)
    },
    history: {
        add: (item: any) => addItem(STORE_HISTORY, item),
        getAll: () => getAllItems<any>(STORE_HISTORY),
        delete: (id: string) => deleteItem(STORE_HISTORY, id),
        clear: () => clearStore(STORE_HISTORY)
    }
};
