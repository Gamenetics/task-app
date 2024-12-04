const path = require('path');
const SQLiteStore = require('connect-sqlite3')(require('express-session'));
const isProd = process.env.NODE_ENV === 'production';

const sessionConfig = {
    store: new SQLiteStore({
        db: isProd ? 'sessions.db' : ':memory:',//Use memory store for development
        dir: isProd ? path.join(__dirname, '../../.db') : undefined,
        table: 'sessions',
        cleanupInterval: 15 * 60 * 1000,
        expires: 24 * 60 * 60 * 1000,
    }),
    secret: process.env.SESSIONKEY,
    resave: false,//No need to save session if unmodified
    saveUninitialized: false,//Don't save session if unmodified
    cookie: {
        secure: false,
        maxAge: 24 * 60 * 60 * 1000,//24 hours
        sameSite: 'lax',
        httpOnly: true
    }
};

module.exports = { sessionConfig };