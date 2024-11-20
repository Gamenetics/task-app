const { syncTasksWithDB } = require('./public/js/db/index.js');
const db = require('./db');

// Function to sync tasks periodically
async function syncTasksPeriodically() {
  try {
    const tasks = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM tasks', (err, rows) => {
        if (err) {
          return reject(err);
        }
        resolve(rows);
      });
    });
    await syncTasksWithDB(tasks);
    console.log('Tasks synced successfully');
  } catch (error) {
    console.error('Error syncing tasks:', error);
  }
}

// Schedule the sync function to run every hour
setInterval(syncTasksPeriodically, 60 * 60 * 1000); // 1 hour

// Initial sync on startup
syncTasksPeriodically();
