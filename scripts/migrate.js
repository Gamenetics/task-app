const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Read schema
const schema = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');

// Initialize DB
const db = new sqlite3.Database(path.join(__dirname, '../.db/app.db'), (err) => {
    if (err) {
        console.error('Database connection failed:', err);
        process.exit(1);
    }
    
    db.exec(schema, (err) => {
        if (err) {
            console.error('Schema execution failed:', err);
            process.exit(1);
        }
        console.log('Database migration completed successfully');
        
        db.close((err) => {
            if (err) {
                console.error(err.message);
            }
            console.log('Closed the database connection.');
        });
    });
});