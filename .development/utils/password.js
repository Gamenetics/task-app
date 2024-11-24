
const argon2 = require('argon2');

async function hashPassword(password) {
    return await argon2.hash(password.trim());
}

async function verifyPassword(hash, password) {
    return await argon2.verify(hash, password);
}

module.exports = {
    hashPassword,
    verifyPassword
};