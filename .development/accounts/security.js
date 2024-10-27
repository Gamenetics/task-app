const argon2 = require('argon2');

module.exports = {
    isAuthenticated,
    hashPassword,
    verifyPassword
};

function isAuthenticated(req, res, next) {
    if (req.session.isAuthenticated) {
        return next();
    }
    res.redirect('/login');
}

async function hashPassword(password) {
    return await argon2.hash(password.trim());
}

async function verifyPassword(hash,password) {
    return await argon2.verify(hash, password);
}