const JWT_SECRET = process.env.JWT_SECRET;

if (typeof JWT_SECRET !== 'string' || JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET deve estar configurado com pelo menos 32 caracteres.');
}

module.exports = {
    PORT: process.env.PORT || 5000,
    JWT_SECRET,
    DATABASE_FILE: process.env.DATABASE_FILE || './data/tarefas.sqlite'
};