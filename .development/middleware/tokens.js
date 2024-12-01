const jwt = require('jsonwebtoken');
const db = require('../db');
const { destroySession } = require('../utils/index.js');

// Authenticate and validate JWT tokens
const authenticateToken = async (req, res, next) => {
    // Get the access token
    const authHeader = req.headers['authorization'];
    let accessToken = authHeader && authHeader.split(' ')[1]; // Get access token from "Bearer TOKEN"
    
    // Check if access token and session exist
    if (!accessToken || accessToken === 'undefined' || !req.session.userId) { 
        await destroySession(req)
        return res.sendStatus(401);
     }

    // Retrieve refresh token from database
    const refreshToken = await new Promise((resolve, reject) => {
            db.get(`SELECT refreshToken FROM accounts WHERE id = ?`, req.session.userId, (err, row) => {
                if (err) reject(err);
                else if (row && row.refreshToken) resolve(row.refreshToken);
                else {
                    resolve(null);
                }
            });
    });

    // Return unauthorized if no refresh token found
    if (!refreshToken) {
        await destroySession(req);
        return res.sendStatus(401);
    }

    // Verify refresh token and handle access token validation
    jwt.verify(refreshToken, process.env.JWT_SECRET, async (err, user) => {
        if (err) {//If the refresh token is invalid, return unauthorized
            await destroySession(req)
            return res.sendStatus(401);
        } else {
            req.user = user
            jwt.verify(accessToken, process.env.JWT_SECRET, async (err, accessTokenUser) => {
                if (err) { // Generate new access token if current one is invalid
                    const newAccessToken = await generateAccessToken(user);
                    accessToken = newAccessToken
                    return res.json({ accessToken: accessToken });
                }
                else {//Continue because both tokens are valid
                    return next();
                }
            });
        }
    });
};

// Generate a new access token with 15-minute expiration
const generateAccessToken = async (user) => {
    return jwt.sign(
        {
            accountId: user.id,
            username: user.username
        },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
    );
};

// Generate both access and refresh tokens for a user
const generateTokens = async (user) => {
    // Generate access token
    const accessToken = await generateAccessToken(user);
    
    // Generate refresh token with 1-day expiration
    const refreshToken = jwt.sign(
        {
            accountId: user.id
        },
        process.env.JWT_SECRET, 
        { expiresIn: '1d' }
    );

    // Store refresh token in database
    await storeRefreshToken(user.id, refreshToken, 2 * 60);

    return accessToken;
};

// Store refresh token in database with expiration time
const storeRefreshToken = async (userId, refreshToken, expiresIn) => {
    // Calculate token expiration timestamp
    const expiresAt = Date.now() + expiresIn * 1000;

    // Update account with new refresh token and expiration
    const statement = db.prepare(`
        UPDATE accounts
        SET refreshToken = ?, tokenExpiresAt = ?
        WHERE id = ?
    `);
    return new Promise((resolve, reject) => {
        statement.run(refreshToken, expiresAt, userId, (err) => {
            if (err) {
                reject(err);
            } else {
                statement.finalize();
                resolve();
            }
        });
    });
};

module.exports = {
    authenticateToken,
    generateAccessToken,
    generateTokens,
    storeRefreshToken
};