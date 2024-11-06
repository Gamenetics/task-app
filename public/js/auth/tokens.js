// Save token to IndexedDB
import { openDatabase } from '../db/main.js';
async function storeToken(token) {
    try {
        const db = await openDatabase();
        const transaction = db.transaction('userData', 'readwrite');
        const store = transaction.objectStore('userData');

        // Store the token
        const request = store.put({ id: 'jwt', token });

        request.onsuccess = () => {
            console.log("Token stored successfully");
        };

        request.onerror = (event) => {
            console.error("Error storing token: ", event.target.error);
        };

        // Listen for transaction completion
        transaction.oncomplete = () => {
            console.log("Transaction completed successfully(1)");
        };

        transaction.onerror = (event) => {
            console.error("Transaction error: ", event.target.error);
        };

    } catch (error) {
        console.error("Error saving token: ", error);
    }
}

// Retrieve token from IndexedDB
async function getToken() {
    const db = await openDatabase();
    const transaction = db.transaction('userData', 'readonly');
    const store = transaction.objectStore('userData');
    const request = store.get('jwt');

    return new Promise((resolve, reject) => {
        request.onsuccess = (event) => resolve(event.target.result ? event.target.result.token : null);
        request.onerror = (event) => reject(event.target.error);
    });
}

async function deleteToken() {
    try {
        const db = await openDatabase(); // Make sure you have an openDatabase function
        const transaction = db.transaction("userData", 'readwrite');
        const store = transaction.objectStore("userData");
        
        const deleteRequest = store.delete('jwt'); // Assuming 'jwt' is the key

        deleteRequest.onsuccess = () => {
            console.log("Token deleted successfully");
        };

        deleteRequest.onerror = (event) => {
            console.error("Error deleting token: ", event.target.error);
        };

        await transaction.complete; // Ensure the transaction is complete
    } catch (error) {
        console.error("Error deleting token: ", error);
    }
}

export {
    getToken,
    storeToken,
    deleteToken
}