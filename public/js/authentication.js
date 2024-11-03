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

// Check authentication status
async function checkAuth() {
    const token = await getToken();
    try {
        // Optionally verify the token or use it for authenticated requests
        console.log('Token found:', token);
        fetch('/api/authenticateToken', {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`, // Include the token in the request headers
            },
          })
          .then(response => {
            if (!response.ok || !response) {
              if (window.location.pathname !== "/login")
                window.location.href = "/login?invalid=true";
              throw new Error('Unauthorized access'); // Handle unauthorized access
            }
            else if (response.status === 204) {
              return null; // or return {}
            }
            else if (response.headers.get('content-type') === 'application/json') {
              return response.json();
            } else {
              throw new Error('Invalid response');
            }
          }).then(data => {
                if (data && data.accessToken) {
                  // Update the stored token with the new access token
                  storeToken(data.accessToken);
                  console.log("new stored successfully")
                }
              })
            .catch(error => {
                console.log('No token found, user is not authenticated');
              return console.error(error);
              // Redirect to the login page if unauthorized
              //window.location.href = '/login';
            });
    } catch (error) {
        console.log(error);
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

checkAuth()