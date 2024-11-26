const sqlite3 = require('sqlite3').verbose();

// Connect to the SQLite database
let db = new sqlite3.Database('./db/app.db', (err) => {
  if (err) {
    console.error(err.message);
    process.exit(1);
  }
  console.log('Connected to the SQLite database.');
});

// Function to print the contents of a table
function printTable(tableName) {
  db.all(`SELECT * FROM ${tableName}`, [], (err, rows) => {
    if (err) {
      console.error(err.message);
      process.exit(1);
    }
    console.log(`Contents of ${tableName}:`);
    console.table(rows);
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