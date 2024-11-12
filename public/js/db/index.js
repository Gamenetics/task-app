
/**
 * Opens the IndexedDB database.
 * object.
 */
export const openDatabase = () =>
    new Promise((resolve, reject) => {
        try {
            const request = indexedDB.open('appDB', 1);

            /**
             * Handle database upgrades. This function is called if the database needs
             * to be upgraded.
             */
            request.onupgradeneeded = event => {
                const db = event.target.result;
                db.createObjectStore('userData', { keyPath: 'id' });
                db.createObjectStore('settings', { keyPath: 'id' });
                db.createObjectStore('tasksData', { keyPath: 'id' }); // Create a new object store for the exported data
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

    export async function getTaskData(taskId) {//FIX THIS
        try {
          const db = await openDatabase();
          console.log('Database opened');
          const transaction = db.transaction('tasksData', 'readonly');
          const store = transaction.objectStore('tasksData');
          return new Promise((resolve, reject) => {
            const request = store.get(taskId);
            request.onsuccess = () => {
              console.log('Request successful:', request.result);
              resolve(request.result);
            };
            request.onerror = (event) => {
              console.log('Request error:', event.target.error);
              reject(event.target.error);
            };
          });
        } catch (error) {
          console.log('Error:', error);
          throw error;
        }
      }

export async function getUserData() {
    try {
        const db = await openDatabase();
        const transaction = db.transaction('userData');
        const store = transaction.objectStore('userData');
        return await store.get('auth');
    } catch (error) {
        throw new Error('Database error: ' + error);
    }
}

/**
 * Retrieve the stored data 
 */
export async function init() {
    try {
        const userData = await getUserData();
        if (userData) {
            const { token, userDetails } = userData;
            console.log('Retrieved token:', token);
            console.log('User details:', userDetails);
            // Use the token and user details as needed
        }
    } catch (error) {
        console.error('Error initializing the application:', error);
    }
}
