const argon2 = require('argon2');

module.exports = {
    isAuthenticated,
    hashPassword,
    verifyPassword
};

function isAuthenticated(req, res, next) {
    if (req.session.isAuthenticated) {
        // Redirect only if the user is authenticated and trying to access the login page
        if (req.path === '/login' || req.path === '/register') {
        }
        return next(); // User is authenticated, proceed to the next middleware
    }
    console.log("unauthorised, sending to login")
    return res.redirect('/login?invalid=true'); // Redirect unauthenticated users trying to access protected routes
    //next();
}

async function hashPassword(password) {
    return await argon2.hash(password.trim());
}

async function verifyPassword(hash,password) {
    return await argon2.verify(hash, password);
}