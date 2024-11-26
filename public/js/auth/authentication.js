import { storeToken, getToken, deleteToken } from './tokens.js';
import { safeFetch } from '../networkManager.js';

async function checkAuth() {
    const token = await getToken();

    try {
        const response = await safeFetch('/api/authenticateToken', {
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
        if (error.isOffline && token) {
            console.log('Offline mode: Continuing with cached credentials');
            return true;
        }
        // Otherwise redirect to login
        if (!['/login', '/signup'].includes(window.location.pathname)) {
            location.replace("/login?invalid");
        }
        return false;
    }
}

export { checkAuth };
