# Gerenciador de Tarefas Acadêmicas

## Visão geral

O Gerenciador de Tarefas Acadêmicas é uma aplicação web para organizar disciplinas e atividades escolares. Permite cadastrar usuários, vincular tarefas às disciplinas, informar a data de entrega e o peso da avaliação, concluir ou reabrir tarefas e excluí-las.

O sistema possui frontend em React e backend em Node.js/Express. Os dados são persistidos em SQLite e as operações protegidas são realizadas por autenticação JWT.

### Fila de prioridade

A prioridade é calculada exclusivamente pelo backend. A fórmula implementada em `backend/src/prioridade.js` é:

```text
prioridade = (peso_avaliacao * 100) / (dias_restantes + 1)
```

- `dias_restantes` é limitado a zero para datas anteriores à data atual.
- A data é validada no formato `YYYY-MM-DD`.
- O peso deve ser um número inteiro entre 1 e 5.
- O resultado é arredondado para duas casas decimais.
- Tarefas concluídas recebem prioridade `0` pelo backend.
- A listagem ordena pela maior prioridade e, em caso de empate, pela data de entrega mais próxima.

## Tecnologias utilizadas

### Backend

- Node.js
- Express
- SQLite3
- JSON Web Token (JWT)
- BcryptJS
- dotenv
- CORS

### Frontend

- React 18
- Vite
- React Router DOM
- Tailwind CSS
- SweetAlert2
- Lucide React
- PostCSS e Autoprefixer

## Arquitetura e segurança

A aplicação é separada em frontend e backend. O frontend chama uma API REST e envia o JWT no cabeçalho `Authorization: Bearer <token>`.

Mecanismos implementados:

- Cadastro e login com senha armazenada usando hash Bcrypt.
- Sessão do frontend persistida no `localStorage`.
- Proteção das rotas privadas com React Router.
- Autenticação das rotas REST por middleware JWT.
- Isolamento dos dados por `usuario_id`.
- Consultas parametrizadas/prepared statements do SQLite.
- Sanitização e validação de nomes, descrições, datas, pesos e vínculos.
- Validação de status apenas como `Pendente` ou `Concluída`.
- Verificação de que uma disciplina pertence ao usuário autenticado.

### Autenticação e Segurança

- Cadastro e login emitem JWTs assinados com HS256, válidos por 8 horas.
- O middleware rejeita tokens ausentes, inválidos, expirados e antigos sem a claim de expiração.
- Senhas são armazenadas como hashes Bcrypt; a senha original não é persistida.
- O frontend guarda o token no `localStorage` e o envia no cabeçalho `Authorization: Bearer`.
- Ao receber HTTP 401 em uma chamada autenticada, o frontend limpa o token e os dados do usuário, redireciona ao login e exibe uma notificação. Erros HTTP 400 e 500 não encerram a sessão.
- Configure `JWT_SECRET` no ambiente com pelo menos 32 caracteres aleatórios. A aplicação não possui uma chave padrão e não inicia sem uma chave válida, inclusive em produção. Gere uma chave com:

  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```

- Mantenha o valor somente no `.env` local ou no gerenciador de segredos do ambiente de implantação; nunca o inclua no Git ou em respostas/logs.

## Como executar

### Pré-requisitos

- Node.js
- npm

### 1. Clonar o repositório

```bash
git clone URL_DO_REPOSITORIO
cd NOME_DO_REPOSITORIO
```

### 2. Configurar o backend

Crie o arquivo `.env` na raiz de `node-express-app`:

```env
PORT=5000
JWT_SECRET=
DATABASE_FILE=./data/tarefas.sqlite
```

Variáveis utilizadas:

- `PORT`: porta HTTP do backend. O padrão é `5000`.
- `JWT_SECRET`: chave aleatória de pelo menos 32 caracteres usada para assinar e validar tokens JWT; obrigatória em todos os ambientes.
- `DATABASE_FILE`: caminho relativo do banco SQLite.

O arquivo `.env` real não deve ser enviado ao Git.

### 3. Instalar e iniciar o backend

```bash
cd backend
npm install
npm run dev
```

Também é possível iniciar com:

```bash
npm start
```

O backend ficará disponível em `http://localhost:5000`.


### 4. Configurar o frontend

O arquivo `frontend/.env.example` define:

```env
VITE_API_URL=http://localhost:5000/api
```

Crie `frontend/.env` com essa variável.

### 5. Instalar e iniciar o frontend

```bash
cd frontend
npm install
npm run dev
```

Abra no navegador a URL informada pelo Vite, normalmente `http://localhost:5173`.

## Endpoints da API

| Método | Rota | Autenticação | Descrição |
|---|---|---:|---|
| GET | `/api/health` | Não | Verifica se o backend está ativo. |
| POST | `/api/auth/register` | Não | Cadastra um usuário e retorna usuário e token JWT. |
| POST | `/api/auth/login` | Não | Autentica o usuário e retorna usuário e token JWT. |
| GET | `/api/disciplinas` | Sim | Lista as disciplinas do usuário autenticado. |
| POST | `/api/disciplinas` | Sim | Cria disciplina com `nome` e `peso_avaliacao`. |
| GET | `/api/tarefas` | Sim | Lista tarefas do usuário com prioridade calculada e ordenadas. |
| POST | `/api/tarefas` | Sim | Cria tarefa vinculada a uma disciplina do usuário. |
| PUT | `/api/tarefas/:id` | Sim | Atualiza dados ou status de uma tarefa. |
| DELETE | `/api/tarefas/:id` | Sim | Exclui uma tarefa pertencente ao usuário. |

### Campos das disciplinas

```json
{
  "nome": "Matemática",
  "peso_avaliacao": 3
}
```

### Campos das tarefas

```json
{
  "titulo": "Estudar para a prova",
  "descricao": "Revisar capítulos 1 ao 4",
  "data_entrega": "2026-12-10",
  "peso_avaliacao": 5,
  "disciplina_id": 1
}
```

O status pode ser `Pendente` ou `Concluída` em requisições PUT.

## Organização do projeto

```text
node-express-app/
├── backend/
│   ├── data/
│   ├── package.json
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── database.js
│       ├── prioridade.js
│       ├── test-prioridade.js
│       ├── test-auth.js
│       ├── config/env.js
│       ├── middlewares/authMiddleware.js
│       ├── middlewares/errorMiddleware.js
│       └── routes/index.js
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/api.js
│       └── index.css
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Testes

Na raiz do projeto:

```bash
npm test
```

Esse comando executa os testes de prioridade e os testes de integração da autenticação, incluindo expiração, rejeição de tokens antigos e isolamento entre usuários.

Para compilar o frontend:

```bash
cd frontend
npm run build
```

## Segurança operacional

- Configure um `JWT_SECRET` aleatório de pelo menos 32 caracteres; a aplicação não fornece chave padrão.
- Não registre o `.env`, o banco SQLite ou a pasta `node_modules` no Git.