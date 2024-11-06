import { checkAuth } from "./authentication.js";
import { storeToken, deleteToken } from "./tokens.js";

checkAuth().catch(error => {
    console.error("Error during authentication check: ", error);
    deleteToken().then(() => {
        window.location.href = '/login';
    });
});
