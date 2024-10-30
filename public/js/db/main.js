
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
            const db = event.target.result;
            db.createObjectStore('tokens', { keyPath: 'id' });
            db.createObjectStore('settings', { keyPath: 'id' });
        };
    });
}

// Step 2: CRUD Functions
async function saveToken(token) {
    const db = await openDatabase();
    const transaction = db.transaction('tokens', 'readwrite');
    const store = transaction.objectStore('tokens');
    store.put({ id: 'jwt', token });
}

async function getToken() {
    const db = await openDatabase();
    const transaction = db.transaction('tokens', 'readonly');
    const store = transaction.objectStore('tokens');
    const request = store.get('jwt');

    return new Promise((resolve) => {
        request.onsuccess = (event) => {
            resolve(event.target.result ? event.target.result.token : null);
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