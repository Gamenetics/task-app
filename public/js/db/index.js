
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
            };

            request.onsuccess = () => resolve(request.result);
          } catch (error) {
            reject(`Database error: ${error}`);
          }
    });


export async function storeData(token, userDetails) {
    try {
        const db = await openDatabase();
        const transaction = db.transaction(['userData'], 'readwrite');
        const store = transaction.objectStore('userData');
        await store.put({ id: 'userData', token, userDetails });
    } catch (error) {
        return Promise.reject('Database error: ' + error);
    }
}

export async function getStoredData() {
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
        const userData = await getStoredData();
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
