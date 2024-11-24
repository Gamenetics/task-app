const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middleware');
const { pageLimiter } = require('../middleware/rateLimiter');

// Authentication pages with rate limiting
router.get('/login', pageLimiter, (req, res) => {
    req.session.isAuthenticated ? 
        res.redirect('/dashboard') : 
        res.sendFile(path.join(__dirname, '../../views/auth/login.html'));
});

router.get('/signup', pageLimiter, (req, res) => {
    req.session.isAuthenticated ? 
        res.redirect('/dashboard') : 
        res.sendFile(path.join(__dirname, '../../views/auth/signup.html'));
});

// Main application pages
router.get('/dashboard', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/dashboard.html'));
});

router.get('/tasks', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/tasks.html'));
});

// Template/Overlay routes
router.get('/overlays/settings', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/templates/settingsOverlay.html'));
});

router.get('/overlays/nav', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/templates/topNavOverlay.html'));
});

module.exports = router;