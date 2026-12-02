const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = require('node:crypto').randomBytes(48).toString('hex');
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'task-manager-auth-'));
process.env.DATABASE_FILE = path.join(temporaryDirectory, 'auth.sqlite');

const app = require('./app');
const database = require('./database');
const { JWT_SECRET } = require('./config/env');

test('JWT authentication, expiration, login, and user data isolation', async () => {
    const server = app.listen(0);
    const address = await new Promise((resolve) => server.once('listening', () => resolve(server.address())));
    const baseUrl = `http://127.0.0.1:${address.port}/api`;
    const request = async (route, { method = 'GET', body, token } = {}) => {
        const response = await fetch(`${baseUrl}${route}`, {
            method,
            headers: {
                ...(body ? { 'Content-Type': 'application/json' } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            ...(body ? { body: JSON.stringify(body) } : {}),
        });
        const data = response.status === 204 ? null : await response.json();
        return { status: response.status, data };
    };

    try {
        const registerOne = await request('/auth/register', {
            method: 'POST',
            body: { nome: 'Usuário Um', email: 'um@example.com', senha: 'senha-segura-1' },
        });
        assert.equal(registerOne.status, 201);
        const firstToken = registerOne.data.token;
        const firstClaims = jwt.verify(firstToken, JWT_SECRET);
        assert.equal(firstClaims.exp - firstClaims.iat, 8 * 60 * 60);
        assert.equal(firstClaims.id, registerOne.data.usuario.id);

        const login = await request('/auth/login', {
            method: 'POST',
            body: { email: 'um@example.com', senha: 'senha-segura-1' },
        });
        assert.equal(login.status, 200);
        assert.equal(jwt.verify(login.data.token, JWT_SECRET).exp - jwt.verify(login.data.token, JWT_SECRET).iat, 8 * 60 * 60);

        const invalidLogin = await request('/auth/login', {
            method: 'POST',
            body: { email: 'um@example.com', senha: 'senha-incorreta' },
        });
        assert.equal(invalidLogin.status, 401);

        assert.equal((await request('/disciplinas', { token: firstToken })).status, 200);
        assert.equal((await request('/disciplinas')).status, 401);
        assert.equal((await request('/disciplinas', { token: 'malformado' })).status, 401);
        assert.equal((await request('/disciplinas', { token: 'invalid.token.signature' })).status, 401);
        assert.equal((await request('/disciplinas', {
            token: jwt.sign({ id: firstClaims.id, nome: firstClaims.nome }, JWT_SECRET, { expiresIn: -1 }),
        })).status, 401);
        assert.equal((await request('/disciplinas', {
            token: jwt.sign({ id: firstClaims.id, nome: firstClaims.nome }, JWT_SECRET),
        })).status, 401);
        assert.equal((await request('/disciplinas', {
            token: jwt.sign({ id: firstClaims.id, nome: firstClaims.nome }, JWT_SECRET, { expiresIn: '1h', notBefore: '1h' }),
        })).status, 401);

        const firstDiscipline = await request('/disciplinas', {
            method: 'POST',
            token: firstToken,
            body: { nome: 'Matemática', peso_avaliacao: 3 },
        });
        assert.equal(firstDiscipline.status, 201);

        const registerTwo = await request('/auth/register', {
            method: 'POST',
            body: { nome: 'Usuário Dois', email: 'dois@example.com', senha: 'senha-segura-2' },
        });
        assert.equal(registerTwo.status, 201);
        assert.deepEqual((await request('/disciplinas', { token: registerTwo.data.token })).data, []);

        const crossUserDiscipline = await request('/tarefas', {
            method: 'POST',
            token: registerTwo.data.token,
            body: {
                titulo: 'Tarefa isolada',
                data_entrega: '2099-12-31',
                peso_avaliacao: 3,
                disciplina_id: firstDiscipline.data.id,
            },
        });
        assert.equal(crossUserDiscipline.status, 400);

        const missingSecret = { ...process.env, NODE_ENV: 'production' };
        delete missingSecret.JWT_SECRET;
        const configPath = path.resolve(__dirname, 'config', 'env.js');
        const startupWithoutSecret = spawnSync(process.execPath, ['-e', `require(${JSON.stringify(configPath)})`], {
            env: missingSecret,
            encoding: 'utf8',
        });
        assert.notEqual(startupWithoutSecret.status, 0);
        assert.match(startupWithoutSecret.stderr, /JWT_SECRET/);

        const shortSecret = { ...process.env, NODE_ENV: 'production', JWT_SECRET: 'too-short' };
        const startupWithShortSecret = spawnSync(process.execPath, ['-e', `require(${JSON.stringify(configPath)})`], {
            env: shortSecret,
            encoding: 'utf8',
        });
        assert.notEqual(startupWithShortSecret.status, 0);
    } finally {
        await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
        await database.close();
        fs.rmSync(temporaryDirectory, { recursive: true, force: true });
    }
});
