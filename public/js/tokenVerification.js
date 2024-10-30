// Open IndexedDB
async function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('authDB', 1);
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            db.createObjectStore('tokens', { keyPath: 'id' });
        };
        
        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = (event) => reject(event.target.error);
    });
}

// Save token to IndexedDB
async function saveToken(token) {
    const db = await openDatabase();
    const transaction = db.transaction('tokens', 'readwrite');
    const store = transaction.objectStore('tokens');
    store.put({ id: 'jwt', token });
}

// Retrieve token from IndexedDB
async function getToken() {
    const db = await openDatabase();
    const transaction = db.transaction('tokens', 'readonly');
    const store = transaction.objectStore('tokens');
    const request = store.get('jwt');

    return new Promise((resolve, reject) => {
        request.onsuccess = (event) => resolve(event.target.result ? event.target.result.token : null);
        request.onerror = (event) => reject(event.target.error);
    });
}

// Login function
async function login(username, password) {
    const response = await fetch('http://localhost:3000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (response.ok) {
        const { token } = await response.json();
        await saveToken(token); // Store token in IndexedDB
        console.log('Logged in successfully:', token);
    } else {
        console.error('Login failed');
    }
}

// Check authentication status
async function checkAuth() {
    const token = await getToken();
    if (token) {
        // Optionally verify the token or use it for authenticated requests
        console.log('Token found:', token);
    } else {
        console.log('No token found, user is not authenticated');
    }
}

// Example usage
login('user1', 'password1'); // Call this to log in
checkAuth(); // Call this to check authentication status
