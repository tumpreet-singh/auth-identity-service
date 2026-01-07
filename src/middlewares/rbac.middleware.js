function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });

    const userRole = req.user.role;
    if (!roles.includes(userRole)) return res.status(403).json({ error: 'Forbidden' });

    return next();
  };
}

module.exports = { authorizeRoles };
