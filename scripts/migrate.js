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
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Path to schema file and database
const schemaPath = path.join(__dirname, '..', 'schema.sql');
const dbPath = path.join(__dirname, '../.db/app.db');

// Read the schema file
let schema;
try {
    schema = fs.readFileSync(schemaPath, 'utf8');
} catch (err) {
    console.error(`Failed to read schema file at ${schemaPath}:`, err);
    process.exit(1);
}

// Initialize DB connection
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Database connection failed:', err);
        process.exit(1);
    }

    // Execute schema (SQL commands)
    db.exec(schema, (err) => {
        if (err) {
            console.error('Schema execution failed:', err);
            process.exit(1);
        }

        console.log('Database migration completed successfully');

        // Close the database connection
        db.close((err) => {
            if (err) {
                console.error('Error closing the database:', err.message);
                process.exit(1);
            }
            console.log('Closed the database connection.');
        });
    });
});
