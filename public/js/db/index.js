
/**
 * Opens the IndexedDB database.
 * object.
 */
export const openDatabase = () =>
  new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open('appDB', 2);

      /**
       * Handle database upgrades. This function is called if the database needs
       * to be upgraded.
       */
      request.onupgradeneeded = event => {
        const db = event.target.result;
        db.createObjectStore('userData', { keyPath: 'id' });
        db.createObjectStore('settings', { keyPath: 'id' });
        const taskStore = db.createObjectStore('tasksData', { keyPath: 'id' });
         //id index
        taskStore.createIndex('id', 'id', { unique: true });
      };

      request.onsuccess = () => resolve(request.result);
    } catch (error) {
      reject(`Database error: ${error}`);
    }
  });


export async function syncTasksWithDB(tasks) {
  try {
    const db = await openDatabase();
    const transaction = db.transaction('tasksData', 'readwrite');
    const store = transaction.objectStore('tasksData');

    // Clear the existing tasks in the database
    await store.clear();

    // Add the new tasks to the database
    tasks.forEach((task) => {
      store.add(task);
      console.log('Task added to database:', task); // Add this line to verify that the data is being stored correctly
    });

    console.log('Tasks synced with database successfully!');
  } catch (error) {
    console.error('Error syncing tasks with database:', error);
  }
}

/**export async function getTaskData(taskId) {
    try {
      const db = await openDatabase();
      const transaction = db.transaction('tasksData', 'readonly');
      const store = transaction.objectStore('tasksData');
      return await store.get(taskId);
    } catch (error) {
      console.error('Error fetching task data:', error);
    }
  } */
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
        console.log(`Task ID: ${taskId}, Result: ${result}`);
        return result;
      } catch (error) {
        console.error('Error fetching task data:', error);
        throw error;
      }
    }