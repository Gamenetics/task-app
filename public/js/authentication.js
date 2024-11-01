// Save token to IndexedDB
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
        fetch('/api/verifyToken', {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`, // Include the token in the request headers
            },
          })
            .then(response => {
              if (!response.ok) {
                throw new Error('Unauthorized access'); // Handle unauthorized access
              }
              return response.json(); // Parse JSON response
            })
            .then(data => {
              // Use the protected data (render it, etc.)
              console.log(data);
            })
            .catch(error => {
              return console.error(error);
              // Redirect to the login page if unauthorized
              //window.location.href = '/login';
            });
    } else {
        console.log('No token found, user is not authenticated');
    }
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


// Example usage
//login('user1', 'password1'); // Call this to log in
// Call this to check authentication status
checkAuth()