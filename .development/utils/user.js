
const { hashPassword } = require('./password');

async function createUser(db, username, pass) {
    const stmt = db.prepare("INSERT INTO accounts (username, password) VALUES (?, ?)");
    stmt.run(username.trim(), await hashPassword(pass), function (err) {
        if (err) {
            console.error("Error inserting user:", err.message);
        } else {
            console.log(`User created with ID: ${this.lastID}`);
        }
    });
    return stmt.finalize();
}

module.exports = { createUser };