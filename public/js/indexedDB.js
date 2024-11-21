const dbName = 'TaskSyncOfflineDB';
const dbVersion = 1;

const openDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName, dbVersion);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            
            // Create stores for different types of offline data
            if (!db.objectStoreNames.contains('pendingTasks')) {
                db.createObjectStore('pendingTasks', { keyPath: 'id', autoIncrement: true });
            }
            if (!db.objectStoreNames.contains('pendingUpdates')) {
                db.createObjectStore('pendingUpdates', { keyPath: 'id', autoIncrement: true });
            }
            // Store tasks with modification flags
            if (!db.objectStoreNames.contains('localTasks')) {
                const store = db.createObjectStore('localTasks', { keyPath: 'id' });
                store.createIndex('modified', 'modified');
            }
        };
    });
};

// Track local changes instead of pending actions
export const storeLocalVersion = async (taskId, data) => {
    const db = await openDB();
    const tx = db.transaction('localTasks', 'readwrite');
    const store = tx.objectStore('localTasks');
    await store.put({
        id: taskId,
        data: data,
        modified: Date.now(),
        serverVersion: null // Will be filled when we fetch from server
    });
};

// Get tasks that might have conflicts
export const getModifiedTasks = async () => {
    const db = await openDB();
    const tx = db.transaction('localTasks', 'readonly');
    const store = tx.objectStore('localTasks');
    const index = store.index('modified');
    return index.getAll();
};

export const storeOfflineAction = async (storeName, data) => {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    await store.add({
        timestamp: Date.now(),
        data: data,
        synced: false
    });
};

export const getPendingActions = async (storeName) => {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    return store.getAll();
};