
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
      store.add(task,task.id);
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
    const request = store.getAll();
request.onsuccess = () => {
  const records = request.result;
  console.log(records.map(record => record.id));
};
    return new Promise((resolve, reject) => {
      const request = store.get(taskId.toString());
      request.onsuccess = () => {
        console.log('Task data fetched successfully:', request.result);
        if (request.result === undefined) {
          console.log('No record found with taskId:', taskId);
          resolve(null); // or reject with an error
        } else {
          resolve(request.result);
        }
      };
      request.onerror = () => {
        console.log('Error fetching task data:', request.error);
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('Error fetching task data:', error);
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
