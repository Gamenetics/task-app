const db = require('../.development/db');

const username = process.argv[2];

if (!username) {
    console.error('Usage: npm run deleteuser -- <username>');
    process.exit(1);
}

db.run('DELETE FROM accounts WHERE username = ?', [username], function(err) {
    if (err) {
        console.error('Error deleting user:', err);
        process.exit(1);
    }

    if (this.changes === 0) {
        console.error(`No user found with username ${username}`);
        db.close();
        process.exit(1);
    }

    console.log(`User with username ${username} deleted successfully`);
    db.close();
});