
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
    windowMs: 20 * 1000,
    max: 5,
    handler: (req, res) => {
        res.status(429).json({ feedback: 'Too many attempts. Please try again in 20 seconds.' });
    }
});

module.exports = limiter;