const express = require('express');
const router = express.Router();
const { isAuthenticated, generateTokens, authenticateToken } = require('../middleware');
const { authLimiter } = require('../middleware/rateLimiter');
const { verifyPassword, hashPassword, createUser, destroySession } = require('../utils');
const db = require('../db');

// Username validation helper function
function validateUsername(name) {
    // Allows alphanumeric characters, underscores, and hyphens between 3-15 characters
    return /^[\w-]{3,15}$/.test(name);
}

// Authentication Routes

/**
 * POST /login
 * Handles user login with rate limiting
 * Validates credentials and returns JWT token on success
 */
router.post('/login', authLimiter, async (req, res) => {
    const { name:rawName, password:rawPassword } = req.body;
    const name = rawName.trim().toLowerCase();
    const password = rawPassword.trim();
    if (!(validateUsername(name) && password.length >= 8 && password.length <= 32)) {
        return res.status(401).json({ feedback: "Invalid username or password. Please try again." });
    }
    if (name === password) {
        return res.status(401).json({ feedback: "Password cannot be the same as your username" });
    }

    try {
        const user = await new Promise((resolve, reject) => {
            db.get(`SELECT * FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        if (!user) {//No user found
            return res.status(401).json({ feedback: "Account doesn't exist!" });
        }
        //Check password separately as Argon2 is resource intensive
        if (await verifyPassword(user.password, password)) {
            await new Promise(resolve => setTimeout(resolve, 500));

            // Set session before generating tokens
            req.session.isAuthenticated = true;
            req.session.userId = user.id;

            // Save session before proceeding
            await new Promise((resolve, reject) => {
                req.session.save(err => {
                    if (err) reject(err);
                    resolve();
                });
            });

            const accessToken = await generateTokens(user);
            //Generate access token and return it with user details
            return res.json({
                accessToken,
                redirect: '/dashboard',
                userDetails: {
                    accountId: user.id,
                    username: user.username
                }
            });
        } else {
            return res.status(401).json({ feedback: "Invalid username or password. Please try again." });
        }
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ feedback: "Error logging in" });
    }
});

/**
 * POST /signup
 * Handles new user registration with rate limiting
 * Validates input and creates new user account
 */
router.post('/signup', authLimiter, async (req, res) => {
    const { name: rawName, password: rawPassword, confirm_password: rawConfirmPassword } = req.body;

    const name = rawName.trim().toLowerCase();
    const password = rawPassword.trim();
    const confirmPassword = rawConfirmPassword.trim();

    if (!name || !password || !confirmPassword) {
        return res.status(400).json({ feedback: 'All fields are required' });
    }
    if (!validateUsername(name)) {
        return res.sendStatus(401);
    }
    //Check all details again on backend to maintain security
    const criteria = [//Criteria for valid credentials
        password === confirmPassword.trim(),
        name.length >= 3 && name.length <= 15,
        password.length >= 8 && password.length <= 32,
        /[A-Z]/.test(password),
        /[a-z]/.test(password),
        /[0-9]/.test(password),
        /[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(password)//Regex for special characters
    ]
    if (!criteria.every(Boolean)) {//Check if one of the criteras are not met
        return res.status(401).send({ feedback: "reject" });
    }

    try {
        // Check if the username already exists in the database
        const userExists = await new Promise((resolve, reject) => {
            db.get(`SELECT 1 FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(!!row);
            });
        });

        if (userExists) { // User found
            // Return a 401 status with a message indicating the username already exists
            return res.status(401).send({ feedback: "This username already exists." });
        }
        await createUser(db, name, password);

        return res.json({ redirect: '/login?created' });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ feedback: "Error creating user" });
    }
});

/**
 * POST /logout
 * Handles user logout by destroying session
 */
router.post('/logout', async (req, res) => {
    try {
        // Wait for session destruction to complete
        await destroySession(req)
        res.redirect('/login');
    } catch (error) {
        console.error('Logout error:', error);
    }
});

/**
 * GET /authenticateToken
 * Validates JWT token and establishes session
 */
router.get('/authenticateToken', authenticateToken, async (req, res) => {
    try {
        req.session.isAuthenticated = true;
        req.session.userId = req.user.accountId;

        // Wait for session to be saved
        await new Promise((resolve, reject) => {
            req.session.save((err) => {
                if (err) {
                    console.error('Session save error:', err);
                    reject(err);
                }
                resolve();
            });
        });

        res.sendStatus(204);
    } catch (error) {
        console.error("Session save error:", error);
        res.status(500).json({ error: 'Failed to save session' });
    }
});

// User Information Routes

/**
 * GET /username
 * Returns username for authenticated user
 */
router.get('/username', isAuthenticated, (req, res) => {
    const userId = req.session.userId;
    db.get(`SELECT username FROM accounts WHERE id = ?`, [userId], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        if (!row) {
            return res.status(404).json({ feedback: 'User does not exist' });
        }
        res.json({ username: row.username });
    });
});

/**
 * POST /users/search
 * Checks if a username exists in the system
 */
router.post('/users/search', async (req, res) => {
    const { name: rawUsername } = req.body;
    const username = rawUsername.trim().toLowerCase();
    db.get(`SELECT 1 FROM accounts WHERE username = ?`, [username], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        if (!row) {
            return res.status(404).json({ feedback: 'User does not exist' });
        }
        return res.sendStatus(200);
    });
});

// Security Question Routes

/**
 * GET /users/hasSecurityQuestion
 * Checks if user has set up security question
 */
router.get('/users/hasSecurityQuestion', isAuthenticated, (req, res) => {
    const account_id = req.session.userId;
    db.get('SELECT securityQuestion FROM accounts WHERE id = ?', [account_id], (err, row) => {
        if (err) {
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        const isDefault = row?.securityQuestion?.includes("DEFAULT123") ?? false;
        return res.json({ 
            hasSecurityQuestion: !!row?.securityQuestion, 
            isDefault 
        });
    });
});

/**
 * POST /users/getSecurityQuestion
 * Retrieves security question for specified username
 */
router.post('/users/getSecurityQuestion', authLimiter, async (req, res) => {
    try {
        const { name: rawName } = req.body;
        const name = rawName.trim().toLowerCase();
        if (!name) {
            res.status(401).json({ feedback: 'Username is required' });
        }
        const data = await new Promise((resolve, reject) => {
            db.get(`SELECT securityQuestion FROM accounts WHERE username = ?`, name, (err, row) => {
                if (err) {
                    reject(err);
                } else if (!row || !row.securityQuestion) {
                    res.status(401).json({ feedback: 'No security question set, contact support!' });
                } else {
                    resolve(row.securityQuestion);
                }
            });
        });
        res.json({ question: data });
    } catch (error) {
        console.error('Error getting security question:', error);
        res.status(500).json({ feedback: 'Internal Server Error' });
    }
});

/**
 * POST /users/verifySecurityQuestion
 * Verifies user's answer to security question
 */
router.post('/users/verifySecurityQuestion', authLimiter, async (req, res) => {
    const { name: rawName, userAnswer: rawUserAnswer } = req.body;
    const name = rawName.trim().toLowerCase();
    const userAnswer = rawUserAnswer.trim().toLowerCase();
    if (!name || !userAnswer) return res.status(400).json({ feedback: 'All fields are required' });
    try {
        const data = await new Promise((resolve, reject) => {
            db.get(`SELECT securityQuestion FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) {
                    reject(err);
                }
                if (!row || !row.securityQuestion) {
                    return res.status(401).json({ feedback: 'No security question set, contact support' });
                } else {
                    resolve(row.securityQuestion);
                }
            });
        });
        if (data.split(":")[1] === userAnswer) {
            return res.sendStatus(204);
        } else {
            return res.status(401).json({ feedback: 'The answer you provided is incorrect. Please try again' });
        }
    } catch (error) {
        console.error('Error verifying answer:', error);
        res.status(500).json({ feedback: 'Internal Server Error' });
    }
});

/**
 * POST /users/securityQuestion
 * Updates user's security question and answer
 */
router.post('/users/securityQuestion', isAuthenticated, async (req, res) => {
    const { data:rawData } = req.body;
    const data = rawData.trim();
    if (!data) return res.status(400).json({ error: 'Answer is required' });
    const userId = req.session.userId;
    try {
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET securityQuestion = ? WHERE id = ?`, [data.toLowerCase(), userId], (err) => {
                if (err) {
                    reject(err);
                }
                resolve();
            });
        });
        res.status(204).send();
    } catch (err) {
        console.error('Error setting security question and answer:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Password Management Routes

/**
 * PUT /users/changePassword
 * Changes password for authenticated user
 * Requires current password verification
 */
router.put('/users/changePassword', authLimiter, isAuthenticated, async (req, res) => {
    try {
        const { currentPassword: rawCurrentPassword, newPassword: rawNewPassword, confirmNewPassword: rawConfirmNewPassword } = req.body;

        const currentPassword = rawCurrentPassword.trim();
        const newPassword = rawNewPassword.trim();
        const confirmNewPassword = rawConfirmNewPassword.trim();

        if (!currentPassword || !newPassword || !confirmNewPassword) {
            return res.status(400).json({ feedback: 'All fields are required' });
        }

        const userId = req.session.userId;
        const user = await new Promise((resolve, reject) => {
            db.get(`SELECT * FROM accounts WHERE id = ?`, userId, (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        const passwordValid = await verifyPassword(user.password, currentPassword);
        if (!passwordValid) {
            return res.status(401).json({ feedback: "Incorrect password" });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(401).json({ feedback: "New password and confirm new password do not match" });
        }

        const hashedPassword = await hashPassword(newPassword);
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET password = ? WHERE id = ?`, [hashedPassword, user.id], (err) => {
                if (err) reject(err);
                resolve();
            });
        });
        await destroySession(req)
        db.run(`UPDATE accounts SET refreshToken = NULL WHERE id = ?`, [userId], err => {
            if (err) {
                return res.status(500).json({ feedback: 'Failed to delete refresh token' });
            }
            res.sendStatus(204);
        });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).json({ feedback: "Error changing password" });
    }
});

/**
 * PUT /users/resetPassword
 * Resets user password (typically after security question verification)
 */
router.put('/users/resetPassword', authLimiter, async (req, res) => {
    try {
        const { newPassword: rawNewPassword, confirmNewPassword: rawConfirmNewPassword, name: rawName } = req.body;
        const newPassword = rawNewPassword.trim();
        const confirmNewPassword = rawConfirmNewPassword.trim();
        const name = rawName.trim().toLowerCase();
        if (!newPassword || !confirmNewPassword || !name) {
            return res.status(400).json({ feedback: 'All fields are required' });
        }

        const user = await new Promise((resolve, reject) => {
            db.get(`SELECT * FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row);
            });
        });

        const samePassword = await verifyPassword(user.password, newPassword);
        if (samePassword) {
            return res.status(401).json({ feedback: "Can't use the same password" });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(401).json({ feedback: "New password and confirm new password do not match" });
        }

        const hashedPassword = await hashPassword(newPassword);
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET password = ? WHERE id = ?`, [hashedPassword, user.id], (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
        res.sendStatus(204);
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).json({ feedback: "Error changing password" });
    }
});

/**
 * GET /ping
 */
router.get('/ping', authLimiter, (req, res) => {
    res.sendStatus(200);
});

module.exports = router;