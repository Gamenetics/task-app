const sqlite3 = require('sqlite3').verbose();
const path = require('path');

/**
 * Production configuration - uncomment to enable
 * const isProd = process.env.NODE_ENV === 'production';
 */
const isProd = process.env.NODE_ENV === 'production';
const db = new sqlite3.Database(path.join(__dirname, '../.db', 'database.db'),
    (err) => {
        if (err) {
            console.error('Error opening database:', err);
        } else {
            console.log(`Connected to SQLite database (${isProd ? 'persistent' : 'in-memory'})`);
        }
    }
);
/**const db = new sqlite3.Database(
    isProd ? path.join(__dirname, '../.db', 'database.db') : ':memory:',
    (err) => {
        if (err) {
            console.error('Error opening database:', err);
        } else {
            console.log(`Connected to SQLite database (${isProd ? 'persistent' : 'in-memory'})`);
        }
    }
);
 */
module.exports = db;