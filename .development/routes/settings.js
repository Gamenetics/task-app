const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware');
const db = require('../db');
const { settingsLimiter } = require('../middleware/rateLimiter');

router.get('/', isAuthenticated, settingsLimiter, async (req, res) => {
    const userId = req.session.userId;
    if (!userId) {
        return res.status(401).json({ feedback: 'Unauthorized' });
    }
    db.get(`SELECT theme, fontSize FROM accounts WHERE id = ?`, [userId], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        res.json(row);
    });
});

router.put('/', isAuthenticated, settingsLimiter, async (req, res) => {
    const { theme, fontSize } = req.body;
    const userId = req.session.userId;
    
    // Add validation for theme and fontSize
    /**if (!['default', 'light', 'dark', 'highContrast', 'dyslexic', 'green', 'grey'].includes(theme) || 
        !Number.isInteger(fontSize) || 
        fontSize < 0 || 
        fontSize > 4) {
        return res.status(400).json({ feedback: 'Invalid settings values' });
    } */
    db.run(`UPDATE accounts SET fontSize = ?, theme = ? WHERE id = ?`, [fontSize, theme, userId], (err) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        return res.json({});
    });
});

module.exports = router;