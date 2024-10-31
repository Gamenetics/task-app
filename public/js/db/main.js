
// Step 1: Open a Database
function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('myDatabase', 1);

        request.onerror = (event) => {
            console.error('Database error: ' + event.target.errorCode);
            reject('Database error: ' + event.target.errorCode);
        };

        request.onsuccess = (event) => {
            resolve(event.target.result);
        };

        request.onupgradeneeded = (event) => {
            //objectStore.createIndex("nameIndex", "name", { unique: false });
            const db = event.target.result;
            db.createObjectStore('userData', { keyPath: 'id' });
            db.createObjectStore('settings', { keyPath: 'id' });
        };
    });
}

// Step 2: CRUD Functions
async function saveToken(token) {
    const db = await openDatabase();
    const transaction = db.transaction('userData', 'readwrite');
    const store = transaction.objectStore('userData');
    store.put({ id: 'jwt', token });
}

async function getToken() {
    const db = await openDatabase();
    const transaction = db.transaction('userData', 'readonly');
    const store = transaction.objectStore('userData');
    const request = store.get('jwt');

    return new Promise((resolve) => {
        request.onsuccess = (event) => {
            resolve(event.target.result ? event.target.result.token : null);
        };
        request.onerror = function(event) {
            request.abort();
            // Error occurred while committing the transaction
          };
    });
}
async function storeData(token, userDetails) {
    const db = await openIndexedDB();
    const transaction = db.transaction(['userData'], 'readwrite');
    const store = transaction.objectStore('userData');
    store.put({ id: 'auth', token, userDetails });

    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = (event) => reject('Transaction error: ' + event.target.error);
    });
}
async function init() {
    try {
        const authData = await getStoredData();
        if (authData) {
            const { token, userDetails } = authData;
            console.log('Retrieved token:', token);
            console.log('User details:', userDetails);
            // Use the token and user details as needed
        }
    } catch (error) {
        console.error(error);
    }
}
async function getStoredData() {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['authData'], 'readonly');
        const store = transaction.objectStore('authData');
        const request = store.get('auth');

        request.onsuccess = (event) => {
            resolve(event.target.result);
        };

        request.onerror = (event) => {
            reject('Transaction error: ' + event.target.error);
        };
    });
}

// Step 3: Integrate IndexedDB with User Actions
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('lodwadwadwagin').addEventListener('click', async () => {
        // Simulate a login process
        const mockToken = 'sample.jwt.token'; // Replace with real token from server
        await saveToken(mockToken);
        console.log('Token saved:', mockToken);
    });

    document.getElementById('fetchdwadwadwaData').addEventListener('click', async () => {
        const token = await getToken();
        if (token) {
            console.log('Retrieved token:', token);
            // Use the token for API requests
        } else {
            console.log('No token found, please log in');
        }
    });
});