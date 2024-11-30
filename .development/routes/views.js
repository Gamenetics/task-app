/**
 * View Router Configuration
 * Handles all page routing and view serving with authentication checks
 * Implements rate limiting for public routes
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middleware');
const { pageLimiter } = require('../middleware/rateLimiter');

/**
 * Public Authentication Routes
 * Rate limited to prevent abuse
 */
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

// Move offline route to public folder access
router.get('/offline', pageLimiter, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/offline.html'));
});

/**
 * Protected Application Routes
 * Requires authentication to access
 */
router.get('/dashboard', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/dashboard.html'));
});

router.get('/tasks', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/tasks.html'));
});

/**
 * Protected Template Routes
 * Serves partial views for dynamic content loading
 */
router.get('/templates/settings', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/templates/settings.html'));
});

router.get('/templates/topNav', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/templates/topNav.html'));
});

module.exports = router;