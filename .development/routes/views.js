const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middleware');
const { pageLimiter } = require('../middleware/rateLimiter');

/**
 * Public Authentication Routes
 * Rate limited to prevent abuse
 * Redirects authenticated users to dashboard
 */
const dashboardPath = path.join(__dirname, '../../views/dashboard.html')
router.get('/login', pageLimiter, (req, res) => {
    req.session.isAuthenticated ? 
        res.sendFile(dashboardPath) : 
        res.sendFile(path.join(__dirname, '../../views/auth/login.html'));
});

router.get('/signup', pageLimiter, (req, res) => {
    req.session.isAuthenticated ? 
        res.sendFile(dashboardPath) : 
        res.sendFile(path.join(__dirname, '../../views/auth/signup.html'));
});

router.get('/offline', pageLimiter, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/offline.html'));
});

/**
 * Protected Application Routes
 * Requires valid session authentication
 * Serves main application pages
 */
router.get('/dashboard', isAuthenticated, (req, res) => {
    res.sendFile(dashboardPath);
});

router.get('/tasks', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/tasks.html'));
});

/**
 *Template Routes
 */
router.get('/templates/settings', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/templates/settings.html'));
});

router.get('/templates/topNav', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../../views/templates/topNav.html'));
});

module.exports = router;