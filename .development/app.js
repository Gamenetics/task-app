require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const bodyParser = require('body-parser');
const db = require('./db');
const { sessionConfig } = require('./config/database');

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const settingsRoutes = require('./routes/settings');
const viewRoutes = require('./routes/views'); 
const { limiter } = require('./middleware/rateLimiter');

const app = express();
const PORT = 3000;
const host = '127.0.0.1';//Localhost

// Middleware
app.use(bodyParser.json());
app.use(session(sessionConfig));
app.use(express.static(path.join(__dirname, '../public')));
app.use(bodyParser.urlencoded({ extended: false }));
app.set('trust proxy', 1);

// Routes
app.use('/api', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/settings', settingsRoutes);
app.use(viewRoutes);

// PWA Configuration
app.use((req, res, next) => {
    res.setHeader('Service-Worker-Allowed', '/');
    next();
});

// Basic routes
app.get('/serviceworker.js', (req, res) => {
    res.sendFile(path.join(__dirname, '../serviceworker.js'));
});

app.get('/ping', limiter, (req, res) => {
    res.status(200).send('Pong');
});

app.get('*', (req, res) => {//Catch all route and redirects based on their authentication status
    return res.redirect(req.session.isAuthenticated ? '/dashboard' : '/login');
});

// Server startup
app.listen(PORT, host, () => {
    console.log(`Server running at http://${host}:${PORT}`);
});

//Closing server
['SIGTERM', 'SIGINT'].forEach(signal => {
    process.on(signal, () => {
        console.log(`\nReceived ${signal}`);
        
        // Close database
        if (db) {
            db.close(() => console.log('Database closed'));
        }
        
        // Close sessions
        const sessionStore = sessionConfig.store;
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