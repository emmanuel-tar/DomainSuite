/**
 * Apex Retail POS - IndexedDB Storage Engine
 * Provides persistent offline storage for POS transactions, catalog caching,
 * and background synchronization during network outages.
 */

import { Transaction, Product, Customer } from '../types';

const DB_NAME = 'ApexRetailPOS_DB';
const DB_VERSION = 1;

export interface SyncAuditLog {
  id: string;
  timestamp: string;
  syncedCount: number;
  status: 'success' | 'partial' | 'failed';
  receiptNumbers: string[];
  totalAmount: number;
  message: string;
}

export interface OfflineTransactionRecord extends Transaction {
  indexedAt: string;
  syncAttempts?: number;
  lastSyncError?: string;
}

/**
 * Opens and initializes the IndexedDB database instance with required stores.
 */
export function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // 1. Offline Transactions Store
      if (!db.objectStoreNames.contains('offline_transactions')) {
        const txStore = db.createObjectStore('offline_transactions', { keyPath: 'id' });
        txStore.createIndex('timestamp', 'timestamp', { unique: false });
        txStore.createIndex('status', 'status', { unique: false });
        txStore.createIndex('branchId', 'branchId', { unique: false });
        txStore.createIndex('receiptNumber', 'receiptNumber', { unique: true });
      }

      // 2. Cached Product Catalog (for offline scanning & lookup)
      if (!db.objectStoreNames.contains('cached_products')) {
        const prodStore = db.createObjectStore('cached_products', { keyPath: 'id' });
        prodStore.createIndex('sku', 'sku', { unique: true });
        prodStore.createIndex('barcode', 'barcode', { unique: false });
        prodStore.createIndex('category', 'category', { unique: false });
      }

      // 3. Cached Customers (for offline loyalty lookups)
      if (!db.objectStoreNames.contains('cached_customers')) {
        const custStore = db.createObjectStore('cached_customers', { keyPath: 'id' });
        custStore.createIndex('phone', 'phone', { unique: false });
        custStore.createIndex('email', 'email', { unique: false });
      }

      // 4. Sync Audit Logs
      if (!db.objectStoreNames.contains('sync_logs')) {
        const logStore = db.createObjectStore('sync_logs', { keyPath: 'id' });
        logStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB.'));
    };
  });
}

/**
 * Stores an offline POS transaction in IndexedDB.
 */
export async function saveOfflineTransactionToDB(tx: Transaction): Promise<void> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['offline_transactions'], 'readwrite');
      const store = transaction.objectStore('offline_transactions');

      const record: OfflineTransactionRecord = {
        ...tx,
        status: 'pending_sync',
        indexedAt: new Date().toISOString(),
        syncAttempts: 0,
      };

      const request = store.put(record);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error || new Error('Failed to put offline transaction.'));
    });
  } catch (err) {
    console.error('[IndexedDB] saveOfflineTransaction error:', err);
    throw err;
  }
}

/**
 * Retrieves all pending offline transactions waiting to be synced.
 */
export async function getPendingOfflineTransactionsFromDB(): Promise<OfflineTransactionRecord[]> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['offline_transactions'], 'readonly');
      const store = transaction.objectStore('offline_transactions');
      const request = store.getAll();

      request.onsuccess = () => {
        const all = (request.result as OfflineTransactionRecord[]) || [];
        // Filter those that are pending sync
        const pending = all.filter((t) => t.status === 'pending_sync');
        // Sort oldest first (FIFO processing)
        pending.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        resolve(pending);
      };

      request.onerror = () => reject(request.error || new Error('Failed to get offline transactions.'));
    });
  } catch (err) {
    console.error('[IndexedDB] getPendingOfflineTransactions error:', err);
    return [];
  }
}

/**
 * Retrieves all offline transactions in DB (both pending and recently synced).
 */
export async function getAllOfflineTransactionsFromDB(): Promise<OfflineTransactionRecord[]> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['offline_transactions'], 'readonly');
      const store = transaction.objectStore('offline_transactions');
      const request = store.getAll();

      request.onsuccess = () => {
        const records = (request.result as OfflineTransactionRecord[]) || [];
        records.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        resolve(records);
      };

      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('[IndexedDB] getAllOfflineTransactions error:', err);
    return [];
  }
}

/**
 * Marks offline transactions as successfully synced in IndexedDB.
 */
export async function markTransactionsAsSyncedInDB(txIds: string[]): Promise<void> {
  if (txIds.length === 0) return;
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['offline_transactions'], 'readwrite');
      const store = transaction.objectStore('offline_transactions');

      let completed = 0;
      let hasError = false;

      txIds.forEach((id) => {
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          if (getReq.result) {
            const updated = {
              ...getReq.result,
              status: 'synced_offline',
              syncedAt: new Date().toISOString(),
            };
            store.put(updated);
          }
          completed++;
          if (completed === txIds.length && !hasError) {
            resolve();
          }
        };
        getReq.onerror = () => {
          hasError = true;
          reject(getReq.error);
        };
      });

      transaction.oncomplete = () => {
        resolve();
      };
      transaction.onerror = () => {
        reject(transaction.error);
      };
    });
  } catch (err) {
    console.error('[IndexedDB] markTransactionsAsSynced error:', err);
  }
}

/**
 * Deletes a synced or cancelled transaction from IndexedDB.
 */
export async function deleteOfflineTransactionFromDB(id: string): Promise<void> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['offline_transactions'], 'readwrite');
      const store = transaction.objectStore('offline_transactions');
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('[IndexedDB] deleteOfflineTransaction error:', err);
  }
}

/**
 * Caches products catalog into IndexedDB for offline access.
 */
export async function cacheProductsToDB(products: Product[]): Promise<void> {
  if (!products || products.length === 0) return;
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['cached_products'], 'readwrite');
      const store = transaction.objectStore('cached_products');

      // Clear existing to avoid stale products
      store.clear();

      products.forEach((prod) => {
        store.put(prod);
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (err) {
    console.error('[IndexedDB] cacheProducts error:', err);
  }
}

/**
 * Retrieves cached products from IndexedDB for offline catalog lookups.
 */
export async function getCachedProductsFromDB(): Promise<Product[]> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['cached_products'], 'readonly');
      const store = transaction.objectStore('cached_products');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('[IndexedDB] getCachedProducts error:', err);
    return [];
  }
}

/**
 * Caches customer list into IndexedDB for offline loyalty and contact lookups.
 */
export async function cacheCustomersToDB(customers: Customer[]): Promise<void> {
  if (!customers || customers.length === 0) return;
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['cached_customers'], 'readwrite');
      const store = transaction.objectStore('cached_customers');

      store.clear();
      customers.forEach((cust) => {
        store.put(cust);
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (err) {
    console.error('[IndexedDB] cacheCustomers error:', err);
  }
}

/**
 * Logs a synchronization event into IndexedDB audit log store.
 */
export async function recordSyncAuditLogInDB(log: Omit<SyncAuditLog, 'id'>): Promise<void> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['sync_logs'], 'readwrite');
      const store = transaction.objectStore('sync_logs');

      const entry: SyncAuditLog = {
        ...log,
        id: 'sync-log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      };

      const req = store.put(entry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[IndexedDB] recordSyncAuditLog error:', err);
  }
}

/**
 * Retrieves the last N sync audit logs.
 */
export async function getSyncAuditLogsFromDB(limit = 20): Promise<SyncAuditLog[]> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['sync_logs'], 'readonly');
      const store = transaction.objectStore('sync_logs');
      const request = store.getAll();

      request.onsuccess = () => {
        const logs = (request.result as SyncAuditLog[]) || [];
        logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        resolve(logs.slice(0, limit));
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('[IndexedDB] getSyncAuditLogs error:', err);
    return [];
  }
}

/**
 * Returns storage estimate if supported by navigator.storage.
 */
export async function getIndexedDBStorageEstimate(): Promise<{
  usageKB: number;
  quotaMB: number;
  percentUsed: number;
} | null> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage || 0;
      const quota = estimate.quota || 1;
      return {
        usageKB: Math.round(usage / 1024),
        quotaMB: Math.round(quota / (1024 * 1024)),
        percentUsed: Math.min(100, Number(((usage / quota) * 100).toFixed(2))),
      };
    } catch {
      return null;
    }
  }
  return null;
}
