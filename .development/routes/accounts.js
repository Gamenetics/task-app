const express = require('express');
const router = express.Router();
const path = require('path');
const db = require('../db');

router.post('/login', async (req, res) => {
    const { name, password } = req.body;
    //Username and password must be > 3 and > 8 characters. This is checked on client-side but should be checked again to maintain security
    if (name.length < 3 || password < 8) return res.status(401).json({ data: "Invalid username or password. Please try again." });
    try {
        const rows = await new Promise((resolve, reject) => {//Get all accounts from database
            db.all(`SELECT * FROM accounts`, [], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows);
            });
        });
        //Finds user through name comparison after lowercase
        const user = rows.find(row => row.username.toLowerCase() === name.trim().toLowerCase());
        if (!user) {//If no user, return error
            return res.status(401).json({ data: "Account doesn't exist!" });
        }//Check password separately as Argon2 can be demanding.
        else if (await verifyPassword(user.password, password)) {//password is valid for the account
            req.session.isAuthenticated = true;
            req.session.userId = user.id;//save user id
            const token = jwt.sign({ accountId: user.id, username:user.username }, 'your_jwt_secret', { expiresIn: '1h' });
            return res.json({
                token,
                redirect: '/dashboard',
                userDetails: {
                    accountId: user.id, // Assuming you have an account ID in your user object
                    username: user.username//encrypt this later
                }
            });

        } else {
            return res.status(401).json({ data: "Invalid username or password. Please try again." });
        }
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ data: "Error creating user" });
    }
});

router.post('/signup', async (req, res) => {
    const { name, password, confirm_password } = req.body;
    //Check all details again on backend to maintain security
    const criteria = [//Criteria for valid credentials
        password.trim() === confirm_password.trim(),
        name.length >= 3 && name.length <= 15,
        password.length >= 8 && password.length <= 32, 
        /[A-Z]/.test(password),
        /[a-z]/.test(password), 
        /[0-9]/.test(password), 
        /[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(password)//Regex for special characters
    ]
    if (!criteria.every(Boolean)) {//Check if one of the criteras are not met
        return res.status(401).send({ data: "reject" });
    }

    try {
        // Check if the username already exists
        const rows = await new Promise((resolve, reject) => {
            db.all(`SELECT * FROM accounts`, [], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows);
            });
        });
        //Returns true/false for if a user matches the specified username
        const user = rows.some(row => row.username.toLowerCase() === name.trim().toLowerCase());
        if (user) {//User found
            return res.status(401).send({ data: "This username already exists." });
        }
        await createUser(db, name, password);
        return res.json({ redirect: '/login?success=true' });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ data: "Error creating user" });
    }
});

router.post('/logout', (req, res) => {
    req.session.destroy(err => {
            if (err) {
                return res.redirect('/dashboard'); // Redirect back if there's an error
            }
            res.redirect('/login'); // Redirect to login page after logout
        });
});

router.get('/login', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard') : res.sendFile(path.join(__dirname, '../../views/auth/login.html'));
    db.all(`SELECT name FROM sqlite_master WHERE type='table';`, [], (err, tables) => {
        if (err) return console.error('Error fetching tables:', err.message);
    });
});
router.get('/signup', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard') : res.sendFile(path.join(__dirname, '../../views/auth/signup.html'));
});

module.exports = router;