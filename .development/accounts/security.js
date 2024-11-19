const argon2 = require('argon2');

module.exports = {
    isAuthenticated,
    hashPassword,
    verifyPassword
};

function isAuthenticated(req, res, next) {
    // Add debug logging
    console.log('Session state:', req.session);
    console.log('Is authenticated:', req.session.isAuthenticated);
    console.log('User ID:', req.session.userId);

    if (req.session && req.session.isAuthenticated && req.session.userId) {
        return next();
    }
    console.log("unauthorised, sending to login");
    return res.redirect('/login?invalid=true');
}

async function hashPassword(password) {
    return await argon2.hash(password.trim());
}

async function verifyPassword(hash,password) {
    return await argon2.verify(hash, password);
}