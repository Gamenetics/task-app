const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = '../.db/app.db';
const backupPath = `../.db/backup-${Date.now()}.db`;
fs.copyFile(dbPath, backupPath, (err) => {
  if (err) {
    console.error('Error creating backup:', err);
    process.exit(1);
  }
  console.log(`Database backup created at ${backupPath}`);
});