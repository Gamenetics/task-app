const express = require('express');
const router = express.Router();
const { isAuthenticated, generateTokens, authenticateToken } = require('../middleware');
const { authLimiter } = require('../middleware/rateLimiter');
const { verifyPassword, hashPassword, createUser } = require('../utils');
const db = require('../db');

// Main auth routes
router.post('/login', authLimiter, async (req, res) => {
    let { name, password } = req.body;
    name = name.trim().toLowerCase();
    password = password.trim();
    if (!(name.length >= 3 && name.length <= 15 && password.length >= 8 && password.length <= 32)) {
        return res.status(401).json({ feedback: "Invalid username or password. Please try again." });
    }
    if (name === password) {
        return res.status(401).json({ feedback: "Password cannot be the same as your username" });
    }

    try {
        console.log(name)
        const user = await new Promise((resolve, reject) => {
            db.get(`SELECT * FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        if (!user) {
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

router.post('/signup', authLimiter, async (req, res) => {
    let { name, password, confirm_password } = req.body;
    name = name.trim().toLowerCase();
    password = password.trim();
    //Check all details again on backend to maintain security
    const criteria = [//Criteria for valid credentials
        password === confirm_password.trim(),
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

router.post('/logout', async (req, res) => {
    const userId = req.session.userId;
    try {
        // Wait for session destruction to complete
        await new Promise((resolve, reject) => {
            req.session.destroy(err => {
                if (err) reject(err);
                resolve();
            });
        });
        
        // After session is destroyed, update the database
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET refreshToken = NULL WHERE id = ?`, [userId], err => {
                if (err) reject(err);
                resolve();
            });
        });
        
        res.redirect('/login');
    } catch (error) {
        console.error('Logout error:', error);
        res.redirect('/dashboard');
    }
});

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

// User info routes
router.get('/username', isAuthenticated, (req, res) => {
    const userId = req.session.userId;
    db.get(`SELECT username FROM accounts WHERE id = ?`, [userId], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        if (!row) {
            return res.status(404).json({ feedback: 'User not found' });
        }
        res.json({ username: row.username });
    });
});

router.post('/users/search', async (req, res) => {
    const { name: username } = req.body;
    db.get(`SELECT 1 FROM accounts WHERE username = ? `, [username], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        return res.sendStatus(row ? 200 : 404);
    });
});

// Security question routes
router.get('/users/hasSecurityQuestion', isAuthenticated, (req, res) => {
    const account_id = req.session.userId;
    db.get('SELECT 1 FROM accounts WHERE id = ? AND securityQuestion IS NOT NULL', [account_id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        return res.json({ hasSecurityQuestion: !!row });
    });
});

router.post('/users/getSecurityQuestion', authLimiter, async (req, res) => {
    const { name } = req.body;
    try {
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

router.post('/users/verifySecurityQuestion', authLimiter, async (req, res) => {
    const { name, userAnswer } = req.body;
    try {
        const data = await new Promise((resolve, reject) => {
            db.get(`SELECT securityQuestion FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) {
                    reject(err);
                }
                if (!row || !row.securityQuestion) {
                    return res.status(401).json({ result: 'No security question set, contact support' });
                } else {
                    resolve(row.securityQuestion);
                }
            });
        });
        if (data.split(":")[1] === userAnswer) {
            return res.json({ result: 'success' });
        } else {
            return res.status(401).json({ result: 'Incorrect answer' });
        }
    } catch (error) {
        console.error('Error verifying security question answer:', error);
        res.status(500).json({ result: 'Internal Server Error' });
    }
});

router.post('/users/securityQuestion', isAuthenticated, async (req, res) => {
    const { data } = req.body;
    const userId = req.session.userId;
    try {
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET securityQuestion = ? WHERE id = ?`, [data, userId], (err) => {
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

// Password management routes
router.put('/users/changePassword', authLimiter, isAuthenticated, async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmNewPassword } = req.body;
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

        req.session.destroy(err => {
            if (err) {
                return res.redirect('/dashboard');
            }
            db.run(`UPDATE accounts SET refreshToken = NULL WHERE id = ?`, [userId], err => {
                if (err) {
                    return res.status(500).json({ feedback: 'Failed to delete refresh token' });
                }
                res.json({test:""});
            });
        });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).json({ feedback: "Error changing password" });
    }
});

router.put('/users/resetPassword', authLimiter, async (req, res) => {
    try {
        const { newPassword, confirmNewPassword, name } = req.body;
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
        res.json({placeholder:"success"});
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).json({ feedback: "Error changing password" });
    }
});

module.exports = router;