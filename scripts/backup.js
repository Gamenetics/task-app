const fs = require('fs').promises;
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

async function backupDatabase() {
    try {
        // Resolve absolute paths
        const dbPath = path.resolve(__dirname, '../.db/app.db');
        const backupDir = path.resolve(__dirname, '../.db');
        const backupPath = path.join(backupDir, `backup-${Date.now()}.db`);

        // Check if source exists
        try {
            await fs.access(dbPath);
        } catch {
            throw new Error('Source database not found');
        }

        // Ensure backup directory exists
        await fs.mkdir(backupDir, { recursive: true });

        // Create backup using SQLite backup API
        const db = new sqlite3.Database(dbPath);
        await new Promise((resolve, reject) => {
            db.serialize(() => {
                db.run('VACUUM INTO ?', backupPath, (err) => {
                    if (err) reject(err);
                    resolve();
                });
            });
        });

        console.log(`Database backup created at ${backupPath}`);
        db.close();
    } catch (error) {
        console.error('Backup failed:', error);
        process.exit(1);
    }
}

backupDatabase();