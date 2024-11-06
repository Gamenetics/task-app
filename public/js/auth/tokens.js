// Save token to IndexedDB
import { openDatabase } from '../db/index.js';
export async function storeToken(token) {
    try {
        const db = await openDatabase();
        const transaction = db.transaction('userData', 'readwrite');
        const store = transaction.objectStore('userData');
    
        await store.put({ id: 'jwt', token });
    
        console.log("Token stored successfully");
      } catch (error) {
        console.error("Error storing token: ", error);
      }
}

/**
 * Retrieves the user's token
 */
export async function getToken() {
    try {
        const db = await openDatabase();
    const transaction = db.transaction('userData');
    const userDataStore = transaction.objectStore('userData');
    const request = userDataStore.get('jwt');
    await new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
    return request.result?.token;
    } catch (error) {
        console.error("Error retrieving token: ", error);
        return null;
    }
}
/**
 * Deletes the user's token 
 */
export async function deleteToken() {
    try {
        const db = await openDatabase();
        const transaction = db.transaction('userData', 'readwrite');
        const store = transaction.objectStore('userData');

        await store.delete('jwt');

        console.log("Token deleted successfully");
    } catch (error) {
        console.error("Error deleting token: ", error);
    }
}