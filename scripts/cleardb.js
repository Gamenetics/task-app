const db = require('../.development/db');

function clearDatabase() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // Drop all tables
            db.run("DROP TABLE IF EXISTS tasks", err => {
                if (err) reject(err);
            });
            db.run("DROP TABLE IF EXISTS accounts", err => {
                if (err) reject(err);
                else {
                    console.log('Database cleared');
                    resolve();
                }
            });
        });
        // Close connection
        db.close();
    });
}

clearDatabase()
    .catch(err => {
        console.error('Error clearing database:', err);
        process.exit(1);
    });