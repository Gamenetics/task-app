const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
    windowMs: 5 * 1000,//5s
    max: 5,
    handler: (req, res) => {
        res.status(429).json({ feedback: 'Too many attempts. Please try again in 5 seconds.' });
    }
});

//Note: These values are exceptionally high for demonstration purposes.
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

module.exports = {
    authLimiter,
    pageLimiter,
    taskReadLimiter,
    taskWriteLimiter,
    settingsLimiter,
    limiter
};