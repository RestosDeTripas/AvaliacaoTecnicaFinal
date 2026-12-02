const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

const unauthorized = (res) => res.status(401).json({ error: 'Token inválido ou ausente.' });

module.exports = (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const match = /^Bearer\s+(\S+)$/i.exec(authHeader);

    if (!match) {
        return unauthorized(res);
    }

    try {
        const payload = jwt.verify(match[1], JWT_SECRET, { algorithms: ['HS256'] });
        if (!payload || typeof payload !== 'object' || !Number.isInteger(payload.id) || payload.id <= 0 ||
            typeof payload.nome !== 'string' || !Number.isInteger(payload.exp)) {
            return unauthorized(res);
        }

        req.user = payload;
        return next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError ||
            error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.NotBeforeError) {
            return unauthorized(res);
        }

        return next(error);
    }
};
