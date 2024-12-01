import { checkAuth } from "./authentication.js";
import { deleteToken } from "./tokens.js";

// Check authentication status
checkAuth().catch(error => {
    console.error("Error during authentication check: ", error); // Log any errors
    deleteToken().then(() => {
        window.location.href = '/login'; // Redirect to login page if authentication fails
    });
});