import { storeToken, getToken, deleteToken } from './tokens.js';

async function checkAuth() {
    const token = await getToken();
    
    // Handle offline scenarios
    if (!navigator.onLine) {
        if (token) {
            console.log('Offline mode: Using cached authentication');
            return true;
        } else {
            console.log('Offline mode: No cached credentials');
            if (!['/login', '/signup'].includes(window.location.pathname)) {
                location.replace("/login");
            }
            return false;
        }
    }

    try {
        const response = await fetch('/api/authenticateToken', {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
        
        if (!response.ok) {
            // Delete token before redirecting
            await deleteToken();
            if (!['/login', '/signup'].includes(window.location.pathname)) {
                location.replace("/login?invalid");
            }
            return false;
        }

        if (response.status === 204) {
            console.log('Authentication successful');
            return true;
        } else {
            const data = await response.json();
            await storeToken(data.accessToken);
            return true;
        }
    } catch (error) {
        console.error('Authentication error:', error);
        // If offline and has token, don't redirect (though this is now redundant due to above check)
        if (!navigator.onLine && token) {
            console.log('Offline mode: Continuing with cached credentials');
            return true;
        }
        // Delete token before redirecting for online errors
        if (navigator.onLine) {
            await deleteToken();
        }
        // Otherwise redirect to login
        if (!['/login', '/signup'].includes(window.location.pathname)) {
            location.replace("/login?invalid");
        }
        return false;
    }
}

export { checkAuth };
