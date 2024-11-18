// scripts/setsecurity.js
const sqlite3 = require('sqlite3').verbose();
const db = require('../.development/db');

const userId = process.argv[2];

if (!userId) {
    console.error('Usage: npm run setsecurity -- <userId>');
    process.exit(1);
}

const securityQuestion = 'Answer is "reset":reset';

db.run('UPDATE accounts SET securityQuestion = ? WHERE id = ?', [securityQuestion, userId], function(err) {
    if (err) {
        console.error('Error updating security question:', err);
        process.exit(1);
    }

    if (this.changes === 0) {
        console.error(`No user found with ID ${userId}`);
        db.close();
        process.exit(1);
    }

    console.log(`Security question updated for user ID ${userId}`);
    db.close();
});