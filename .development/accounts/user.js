const { hashPassword,generateSalt } = require('./security');
const db = require('../db');
const INSERT_USER = "INSERT INTO accounts (username, password, salt) VALUES (?, ?, ?)";

function createUser(db,username, pass) {
    const stmt = db.prepare(INSERT_USER);
    let salt = generateSalt()
    let password = hashPassword(pass, salt)
    stmt.run(username.trim(), password.trim(), salt, function (err) {
        if (err) {
            console.error("Error inserting user:", err.message);
        } else {
            console.log(`User created with ID: ${this.lastID}`);
        }
    });
    return stmt.finalize();
}

module.exports = {
    createUser
};