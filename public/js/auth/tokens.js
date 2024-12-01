// Save token to IndexedDB
import { openDatabase } from '../db/index.js';

/**
 * Stores JWT token in IndexedDB
 * @param {string} token - JWT token to store
 */
export async function storeToken(token) {
    try {
        const db = await openDatabase(); // Open the database
        const transaction = db.transaction('userData', 'readwrite'); // Start a readwrite transaction
        const store = transaction.objectStore('userData'); // Get the object store
    
        await store.put({ id: 'jwt', token }); // Store the token with id 'jwt'
    } catch (error) {
        console.error("Error storing token: ", error); // Log any errors
    }
}

/**
 * Retrieves stored JWT token from IndexedDB
 * @returns {Promise<string|null>} Stored token or null if not found
 */
export async function getToken() {
    try {
        const db = await openDatabase(); // Open the database
        const transaction = db.transaction('userData'); // Start a transaction
        const userDataStore = transaction.objectStore('userData'); // Get the object store
        const request = userDataStore.get('jwt'); // Get the token with id 'jwt'
        await new Promise((resolve, reject) => {
            request.onsuccess = () => {
                resolve(request.result); // Resolve the promise with the result
            };
            request.onerror = () => {
                reject(request.error); // Reject the promise with the error
            };
        });
        return request.result?.token; // Return the token or undefined
    } catch (error) {
        console.error("Error retrieving token: ", error); // Log any errors
        return null; // Return null if an error occurs
    }
}

/**
 * Removes stored JWT token from IndexedDB
 * Used during logout or authentication failures
 */
export async function deleteToken() {
    try {
        const db = await openDatabase(); // Open the database
        const transaction = db.transaction('userData', 'readwrite'); // Start a readwrite transaction
        const store = transaction.objectStore('userData'); // Get the object store

        await store.delete('jwt'); // Delete the token with id 'jwt'
    } catch (error) {
        console.error("Error deleting token: ", error); // Log any errors
    }
}