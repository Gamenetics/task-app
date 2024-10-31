const express = require('express');
const router = express.Router();
const path = require('path');

router.get('/settingsOverlay', (req, res) => {
    res.sendFile(path.join(__dirname, '../views','templates', 'settingsOverlay.html'));
});
router.get('/topNavOverlay', (req, res) => {
    res.sendFile(path.join(__dirname, '../views','templates', 'topNavOverlay.html'));
});

module.exports = router;