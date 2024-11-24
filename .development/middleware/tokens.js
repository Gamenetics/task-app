
const jwt = require('jsonwebtoken');
const db = require('../db');

const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    let accessToken = authHeader && authHeader.split(' ')[1]; // Get access token from "Bearer TOKEN"
    // Retrieve the refresh token from the SQLite database
    const refreshToken = await new Promise((resolve, reject) => {
        if (!req.session.userId) {
            req.session.isAuthenticated = false; // Set session state
            resolve(null); // Unauthorized if no token
        }
        else {
            db.get(`SELECT refreshToken FROM accounts WHERE id = ?`, req.session.userId, (err, row) => {
                if (err) {
                    reject(err);
                } else if (row && row.refreshToken) {
                    resolve(row.refreshToken);
                } else {
                    // Handle the case where no row is found or refreshToken is null
                    resolve(null);
                }
            });
        }
    });
    if (!refreshToken) {
        req.session.isAuthenticated = false; // Set session state
        return res.sendStatus(401);// Unauthorized if no token
    }
    // Check if both tokens are valid
    jwt.verify(refreshToken, process.env.JWT_SECRET, async (err, user) => {
        if (err) {
            await new Promise((resolve, reject) => {
                req.session.destroy(err => {
                    if (err) {
                        console.error('Session destroy error:', err);
                        reject(err);
                    }
                    resolve();
                });
            });
            return res.sendStatus(401);
        } else {
            req.user = user
            jwt.verify(accessToken, process.env.JWT_SECRET, async (err, accessTokenUser) => {
                if (err) {
                    // Access token is invalid
                    const newAccessToken = await generateAccessToken(user);
                    accessToken = newAccessToken
                    console.log("Refreshed access token");
                    return res.json({ accessToken: accessToken });
                }
                else {
                    return next();
                }
                // Access token is valid

            });

        }
    });
};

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

const generateTokens = async (user) => {
    const accessToken = await generateAccessToken(user);
    const refreshToken = jwt.sign(
        {
            accountId: user.id
        },
        process.env.JWT_SECRET, { expiresIn: '1d' }
    );//1h
    await storeRefreshToken(user.id, refreshToken, 2 * 60);

    return accessToken //TODO prevent refresh token reuse
};

const storeRefreshToken = async (userId, refreshToken, expiresIn) => {
    const expiresAt = Date.now() + expiresIn * 1000;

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