// scripts/setsecurity.js
const db = require('../.development/db');

const username = process.argv[2];

if (!username) {
    console.error('Usage: npm run setsecurity -- <username>');
    process.exit(1);
}
//Not case sensitive
const securityQuestion = 'Support reset code=DEFAULT123:default123';

db.run('UPDATE accounts SET securityQuestion = ? WHERE username = ?', [securityQuestion, username], function(err) {
    if (err) {
        console.error('Error updating security question:', err);
        process.exit(1);
    }

    if (this.changes === 0) {
        console.error(`No user found with username ${username}`);
        db.close();
        process.exit(1);
    }

    console.log(`Security question updated for username ${username}`);
    db.close();
});