import { storeToken,getToken } from './tokens.js';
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

export {
    checkAuth
}
