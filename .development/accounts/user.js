const { hashPassword } = require('./security');
const db = require('../db');
const INSERT_USER = "INSERT INTO accounts (username, password) VALUES (?, ?)";

async function createUser(db,username, pass) {
    const stmt = db.prepare(INSERT_USER);
    stmt.run(username.trim(), await hashPassword(pass), function (err) {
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