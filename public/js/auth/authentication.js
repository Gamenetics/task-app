import { storeToken, getToken, deleteToken } from './tokens.js';
import { safeFetch } from '../utils.js';

/**
 * Verifies user authentication status
 * Handles token validation, refresh, and offline scenarios
 * @returns {Promise<boolean>} Authentication status
 */
async function checkAuth() {
    const token = await getToken(); // Retrieve the stored token
    try {
        // Attempt to validate existing token
        const response = await safeFetch('/api/authenticateToken', {
            headers: {
                Authorization: `Bearer ${token}`, // Send the token in the Authorization header
            },
        });
        if (response.status === 204) {
            // Token is valid, no refresh needed
            console.log('Authentication successful');
            return true;
        } else {
            // Token refreshed, store new token
            const data = await response.json();
            await storeToken(data.accessToken); // Store the new token
            return true;
        }
    } catch (error) {
        // Handle offline mode and authentication failures
        console.error('Authentication error:', error);
        // If offline and has token, assume they are authenticated
        if (error.isOffline && token) {
            console.log('Offline mode: Continuing with cached credentials');
            return true;
        }
        // Otherwise redirect to login
        if (token) await deleteToken(); // Delete the token if authentication fails
        if (!['/login', '/signup'].includes(window.location.pathname)) {
            location.replace("/login?invalid"); // Redirect to login page
        }
        return false;
    }
}

export { checkAuth };
