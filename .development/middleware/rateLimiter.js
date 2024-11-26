const rateLimit = require('express-rate-limit');

// Development-friendly limits
const authLimiter = rateLimit({
    windowMs: 5 * 1000,//5s
    max: 5,
    handler: (req, res) => {
        res.status(429).json({ feedback: 'Too many attempts. Please try again in 5 seconds.' });
    }
});

// Set all other limiters high for development
const pageLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 2000
});

const taskReadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 2000
});

const taskWriteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000
});

const settingsLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000
});

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000
});

// Add a comment to remind about production values
/* Production values for reference:
    authLimiter: 20 per 15min
    pageLimiter: 200 per 15min
    taskReadLimiter: 300 per 15min
    taskWriteLimiter: 100 per 15min
    settingsLimiter: 50 per 15min
*/

module.exports = {
    authLimiter,
    pageLimiter,
    taskReadLimiter,
    taskWriteLimiter,
    settingsLimiter,
    limiter
};