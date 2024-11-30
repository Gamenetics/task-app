const sqlite3 = require('sqlite3').verbose();
const path = require('path');
// Connect to the SQLite database
const db = new sqlite3.Database(path.join(__dirname, '../.db', 'app.db'),
    (err) => {
        if (err) {
            console.error('Error opening database:', err);
        } else {
            console.log(`Connected to SQLite database`);
        }
    }
);
// Function to print the contents of a table
function printTable(tableName) {
  db.all(`SELECT * FROM ${tableName}`, [], (err, rows) => {
    if (err) {
      console.error(err.message);
      process.exit(1);
    }
    const filteredRows = rows.map(row => {//Ignore password, tokenExpiresAt, and refreshToken columns
      const { password, tokenExpiresAt, refreshToken, ...rest } = row; 
      return rest;
    });
    console.log(`Contents of ${tableName}:`);
    console.table(filteredRows);
    db.close((err) => {
      if (err) {
        console.error(err.message);
      }
      console.log('Closed the database connection.');
    });
  });
}

// Print the contents of the 'accounts' table
printTable('accounts');