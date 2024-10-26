const crypto = require('crypto');

module.exports = {
    isAuthenticated,
    generateSalt,
    hashPassword
};

function isAuthenticated(req, res, next) {
    console.log('Checking authentication...');
    if (req.session.isAuthenticated) {
        console.log('User is authenticated');
        return next();
    }
    console.log('User is not authenticated');
    res.redirect('/login');
}

function generateSalt(length = 16) {
    return crypto.randomBytes(length).toString('hex');
}

function hashPassword(password, salt) {
    const hash = crypto.createHmac('sha256', salt) // Use SHA-256 and salt
        .update(password)           // Hash the password
        .digest('hex');             // Convert to hex string
    return hash;
}