require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const bodyParser = require('body-parser');
const db = require('./db');

//const { sessionConfig } = require('./config/database');
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const settingsRoutes = require('./routes/settings');
const viewRoutes = require('./routes/views'); // renamed from pageRoutes

const app = express();
const PORT = 3000;
const host = '127.0.0.1';
const isProd = process.env.NODE_ENV === 'production';

const SQLiteStore = require('connect-sqlite3')(session);
const sessionStore = new SQLiteStore({
    db: isProd ? 'sessions.db' : ':memory:',
    dir: isProd ? path.join(__dirname, '../.db') : undefined, 
    table: 'sessions',
    // Cleanup runs every 5 minutes to remove expired sessions
    cleanupInterval: 15 * 60 * 1000, // 15 minutes
    // Sessions expire after 24 hours of inactivity
    expires: 24 * 60 * 60 * 1000, // 24 hours
});

// Middleware
app.use(bodyParser.json());
app.use(session({
    store: sessionStore,
    secret: process.env.SESSIONKEY,
    resave: true, // Changed to true to ensure session is saved
    saveUninitialized: false,//Don't need to save their session unless they logged in
    cookie: { 
        // Only use secure cookies in production (requires HTTPS)
        secure: false, // Only use secure in production
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        sameSite: 'lax', // Protect against CSRF
        dOnly: true
    } 
}));

//app.use(session(sessionConfig(session)));
app.use(express.static(path.join(__dirname, '../public')));
app.use(bodyParser.urlencoded({ extended: false }));
app.set('trust proxy', 1);

// Routes
app.use('/api', authRoutes);
app.use('/api/tasks', taskRoutes); // Add tasks prefix
app.use('/api/settings', settingsRoutes);
app.use(viewRoutes); // keep at root level since it serves pages

// PWA Configuration
app.use((req, res, next) => {
    res.setHeader('Service-Worker-Allowed', '/');
    next();
});

// Basic routes
app.get('/serviceworker.js', (req, res) => {
    res.sendFile(path.join(__dirname, '../serviceworker.js'));
});

app.get('/offline.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../views/offline.html'));
});

app.get('*', (req, res) => {
    return res.redirect(req.session.isAuthenticated ? '/dashboard' : '/login');
});

// Server startup
app.listen(PORT, host, () => {
    console.log(`Server running at http://${host}:${PORT}`);
});

/* Uncomment this section to reset and initialize the database
db.serialize(() => {
    db.run("DROP TABLE IF EXISTS accounts", (err) => {
        if (err) {
            console.error('Error dropping accounts table:', err);
        } else {
            console.log('Accounts table dropped');
        }
    });

    db.run("DROP TABLE IF EXISTS tasks", (err) => {
        if (err) {
            console.error('Error dropping tasks table:', err);
        } else {
            console.log('Tasks table dropped');
        }
    });
    db.run(`
        CREATE TABLE IF NOT EXISTS accounts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username UNIQUE NOT NULL,
            password TEXT NOT NULL,
            refreshToken TEXT,
            tokenExpiresAt INTEGER,
            securityQuestion TEXT,
            theme TEXT DEFAULT 'default', --settings
            fontSize INTEGER DEFAULT 2
        )
    `);
    db.run(`
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            priority INTEGER DEFAULT 0,
            due_date TEXT DEFAULT NULL,
            created_date TEXT DEFAULT CURRENT_TIMESTAMP,
            status INTEGER DEFAULT 0,
            account_id INTEGER NOT NULL,
            FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
        )
    `);
    createUser(db, "admin", "password").then(() => {
        db.run(`
            UPDATE accounts SET securityQuestion = 'test:test' WHERE id = 1
        `)
    })
});
*/

// Cleanup
['SIGTERM', 'SIGINT'].forEach(signal => {
    process.on(signal, () => {
        console.log(`\nReceived ${signal}`);
        
        // Close database
        if (db) {
            db.close(() => console.log('Database closed'));
        }
        
        // Close sessions
        const sessionStore = sessionConfig(session).store;
        if (sessionStore?.close) {
            sessionStore.close(() => {
                console.log('Sessions cleared');
                process.exit(0);
            });
        } else {
            process.exit(0);
        }
    });
});