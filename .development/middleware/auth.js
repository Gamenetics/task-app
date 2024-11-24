
function isAuthenticated(req, res, next) {
    if (req.session && req.session.isAuthenticated && req.session.userId) {
        return next();
    }
    return res.redirect('/login?invalid');
}

module.exports = { isAuthenticated };