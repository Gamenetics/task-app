const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Ensure .db directory exists
const dbDir = path.join(__dirname, '..', '.db');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

// Read schema
const schema = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');

// Initialize DB
const db = new sqlite3.Database(path.join(dbDir, 'database.db'), (err) => {
    if (err) {
        console.error('Database connection failed:', err);
        process.exit(1);
    }
    
    db.exec(schema, (err) => {
        if (err) {
            console.error('Schema execution failed:', err);
            process.exit(1);
        }
        console.log('Database initialized successfully');
        db.close();
    });
});