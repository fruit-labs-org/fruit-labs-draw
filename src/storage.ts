// IndexedDB key/value store. localStorage is too small for pasted images.
const open = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open("offline-draw", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("kv");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

export const load = async <T>(key: string): Promise<T | undefined> => {
  const db = await open;
  return new Promise((resolve, reject) => {
    const request = db.transaction("kv").objectStore("kv").get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
};

export const save = async (key: string, value: unknown): Promise<void> => {
  const db = await open;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
};

export const remove = async (key: string): Promise<void> => {
  const db = await open;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").delete(key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
};
