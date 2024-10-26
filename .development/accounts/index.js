const {isAuthenticated,generateSalt,hashPassword} = require('./security');
const {createUser} = require('./user');

module.exports = {
    createUser,
    isAuthenticated,
    generateSalt,
    hashPassword
};