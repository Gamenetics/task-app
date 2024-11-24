const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware');
const db = require('../db');

router.get('/', isAuthenticated, async (req, res) => {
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

router.put('/', isAuthenticated, async (req, res) => {
    const { theme, fontSize } = req.body;
    const userId = req.session.userId;
    db.run(`UPDATE accounts SET fontSize = ?, theme = ? WHERE id = ?`, [fontSize, theme, userId], (err) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        return res.json({});
    });
});

module.exports = router;