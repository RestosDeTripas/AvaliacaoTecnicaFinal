const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { DATABASE_FILE } = require('./config/env');
const file = path.resolve(__dirname, '..', DATABASE_FILE);
fs.mkdirSync(path.dirname(file), { recursive: true });
const connection = new sqlite3.Database(file);
const ready = new Promise((resolve, reject) => {
    const schema = [
        'PRAGMA foreign_keys = ON',
        'CREATE TABLE IF NOT EXISTS Usuarios (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, email TEXT NOT NULL UNIQUE, senha TEXT NOT NULL)',
        'CREATE TABLE IF NOT EXISTS Disciplinas (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, peso_avaliacao INTEGER NOT NULL CHECK (peso_avaliacao BETWEEN 1 AND 5), usuario_id INTEGER NOT NULL, FOREIGN KEY (usuario_id) REFERENCES Usuarios(id) ON DELETE CASCADE)',
        "CREATE TABLE IF NOT EXISTS Tarefas (id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT NOT NULL, descricao TEXT DEFAULT '', data_entrega TEXT NOT NULL, peso_avaliacao INTEGER NOT NULL CHECK (peso_avaliacao BETWEEN 1 AND 5), status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Concluída')), disciplina_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL, FOREIGN KEY (disciplina_id) REFERENCES Disciplinas(id) ON DELETE CASCADE, FOREIGN KEY (usuario_id) REFERENCES Usuarios(id) ON DELETE CASCADE)"
    ];
    let remaining = schema.length;
    let initializationError;

    connection.serialize(() => {
        schema.forEach((sql) => connection.run(sql, (error) => {
            if (error && !initializationError) initializationError = error;
            remaining -= 1;
            if (remaining === 0) {
                if (initializationError) reject(initializationError);
                else resolve();
            }
        }));
    });
});
const runQuery = (sql, params = []) => new Promise((resolve, reject) => connection.run(sql, params, function (error) { error ? reject(error) : resolve({ lastID: this.lastID, changes: this.changes }); }));
const getQuery = (sql, params = []) => new Promise((resolve, reject) => connection.get(sql, params, (error, row) => error ? reject(error) : resolve(row)));
const allQuery = (sql, params = []) => new Promise((resolve, reject) => connection.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows)));
const run = async (sql, params = []) => {
    await ready;
    return runQuery(sql, params);
};
const get = async (sql, params = []) => {
    await ready;
    return getQuery(sql, params);
};
const all = async (sql, params = []) => {
    await ready;
    return allQuery(sql, params);
};
const close = () => new Promise((resolve, reject) => connection.close((error) => error ? reject(error) : resolve()));
module.exports = { run, get, all, close };