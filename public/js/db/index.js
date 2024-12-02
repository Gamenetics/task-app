/**
 * Opens and initialises the IndexedDB database
 * Creates required object stores and indexes if needed
 * @returns {Promise<IDBDatabase>} Database instance 
 */
export const openDatabase = () =>
  new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open('appDB', 3);//Version number

      /**
       * Handle database upgrades
       */
      request.onupgradeneeded = event => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('userData')) {
          db.createObjectStore('userData', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
        let taskStore;
        if (!db.objectStoreNames.contains('tasksData')) {
          taskStore = db.createObjectStore('tasksData', { keyPath: 'id' });
        } else {
          try {
            taskStore = event.target.transaction.objectStore('tasksData');
          } catch {
            taskStore.createIndex('id', 'id', { unique: true });
          }
        }
        //id index for tasksData as they may not be in order
      };

      request.onsuccess = () => resolve(request.result);
    } catch (error) {
      reject(`Database error: ${error}`);
    }
  });

/**
 * Synchronizes tasks with IndexedDB
 * Clears existing tasks and adds new ones
 * @param {Array} tasks - Array of task objects to sync
 */
export async function syncTasksWithDB(tasks) {
  return new Promise((resolve, reject) => {
    let db;
    try {
      openDatabase()
        .then(database => {
          db = database;
          const transaction = db.transaction('tasksData', 'readwrite');
          const store = transaction.objectStore('tasksData');

          // Handle transaction errors
          transaction.onerror = () => {
            reject(transaction.error || new Error('Transaction failed'));
          };

          // Handle successful completion
          transaction.oncomplete = () => {
            resolve();
          };

          // Operations are performed in order
          const clearRequest = store.clear();
          clearRequest.onsuccess = () => {
            // Only add items after clear is successful
            tasks.forEach(task => {
              store.add(task);
            });
          };
        })
        .catch(error => {
          reject(error);
        });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Retrieves all tasks from IndexedDB
 * @returns {Promise<Array>} Array of stored tasks
 */
export async function getAllTasks() {
  const db = await openDatabase();
  const transaction = db.transaction('tasksData', 'readonly');
  const store = transaction.objectStore('tasksData');
  const request = await store.getAll();
  const result = await new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = (event) => reject(event.target.error);
  });
  return result; // Return the data array directly
}

/**
 * Retrieves a specific task by ID
 * @param {number} taskId - ID of task to retrieve
 * @returns {Promise<Object>} Task data
 */
export async function getTaskData(taskId) {
  try {
    const db = await openDatabase();
    const transaction = db.transaction('tasksData', 'readonly');
    const store = transaction.objectStore('tasksData');
    const request = store.get(parseInt(taskId), { index: 'id' });
    const result = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = (event) => reject(event.target.error);
    });
    return result;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

/**
 * Updates specific fields of a task
 * @param {number} taskId - ID of task to update
 * @param {Object} updates - Fields to update
 */
export async function updateTaskFields(taskId, updates) {
  try {
    const task = await getTaskData(taskId);
    if (task) {
      const updatedTask = { ...task, ...updates };
      const db = await openDatabase();
      const transaction = db.transaction('tasksData', 'readwrite');
      const store = transaction.objectStore('tasksData');
      await store.put(updatedTask);
    } else {
      console.error('Task not found in database:', taskId);
    }
  } catch (error) {
    console.error('Error updating task in database:', error);
  }
}

export async function updateTask(newtask) {
  try {
      const db = await openDatabase();
      const transaction = db.transaction('tasksData', 'readwrite');
      const store = transaction.objectStore('tasksData');
      await store.put(newtask);
  } catch (error) {
    console.error('Error updating task in database:', error);
  }
}

export async function deleteTaskFromDB(taskId) {
  try {
    const db = await openDatabase();
    const transaction = db.transaction('tasksData', 'readwrite');
    const store = transaction.objectStore('tasksData');
    await store.delete(parseInt(taskId));
  } catch (error) {
    console.error('Error deleting task from database:', error);
    throw error;
  }
}