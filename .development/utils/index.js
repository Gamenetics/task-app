
const { hashPassword, verifyPassword } = require('./password');
const { createUser } = require('./user');

async function destroySession(req) {
    return new Promise((resolve, reject) => {
        req.session.destroy(err => {
            if (err) {
                console.error('Session destroy error:', err);
                return reject(err);
            }
            resolve();
        });
    });
}

module.exports = {
    hashPassword,
    verifyPassword,
    createUser,
    destroySession
};