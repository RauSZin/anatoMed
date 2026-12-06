/**
 * Helper mínimo de IndexedDB (sem dependências externas).
 *
 * Define o schema do banco (object stores + índices) e promisifica as
 * operações usadas pelo repositório web.
 */

export const DB_NAME = 'anatomed';
export const DB_VERSION = 1;

export const STORES = {
  blocks: 'blocks',
  structures: 'structures',
  images: 'images',
  sources: 'sources',
  conditions: 'conditions',
  links: 'structureConditions',
  reviews: 'reviewStates',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

function promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function promisifyTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

let dbPromise: Promise<IDBDatabase> | undefined;

/** Abre (e, se necessário, cria/migra) o banco. Reaproveita a conexão. */
export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não está disponível neste ambiente.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      if (!db.objectStoreNames.contains(STORES.blocks)) {
        db.createObjectStore(STORES.blocks, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.structures)) {
        const store = db.createObjectStore(STORES.structures, {
          keyPath: 'id',
        });
        store.createIndex('byBlock', 'blockId', { unique: false });
        store.createIndex('byParent', 'parentId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.images)) {
        const store = db.createObjectStore(STORES.images, { keyPath: 'id' });
        store.createIndex('byStructure', 'structureId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.sources)) {
        db.createObjectStore(STORES.sources, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.conditions)) {
        db.createObjectStore(STORES.conditions, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.links)) {
        // Chave composta estrutura+síndrome; índices para os dois sentidos.
        const store = db.createObjectStore(STORES.links, {
          keyPath: ['structureId', 'conditionId'],
        });
        store.createIndex('byStructure', 'structureId', { unique: false });
        store.createIndex('byCondition', 'conditionId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.reviews)) {
        const store = db.createObjectStore(STORES.reviews, { keyPath: 'id' });
        store.createIndex('byStructure', 'structureId', { unique: false });
        store.createIndex('byDue', 'due', { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  return dbPromise;
}

/** Executa uma transação e resolve quando ela completa. */
export async function withTx<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  fn: (tx: IDBTransaction) => T | Promise<T>,
): Promise<T> {
  const db = await openDb();
  const tx = db.transaction(stores, mode);
  const result = await fn(tx);
  await promisifyTx(tx);
  return result;
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return promisifyRequest(tx.objectStore(store).getAll() as IDBRequest<T[]>);
}

export async function getByKey<T>(
  store: StoreName,
  key: IDBValidKey,
): Promise<T | undefined> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return promisifyRequest(
    tx.objectStore(store).get(key) as IDBRequest<T | undefined>,
  );
}

export async function getAllByIndex<T>(
  store: StoreName,
  index: string,
  query: IDBValidKey | IDBKeyRange,
): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  const idx = tx.objectStore(store).index(index);
  return promisifyRequest(idx.getAll(query) as IDBRequest<T[]>);
}

/** Útil em testes/dev para zerar o banco. */
export async function deleteDatabase(): Promise<void> {
  dbPromise = undefined;
  await promisifyRequest(indexedDB.deleteDatabase(DB_NAME) as never);
}
