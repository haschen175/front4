# Практическое занятие 20 — REST API с MongoDB

Серверное приложение на **Node.js + Express + Mongoose** с базой данных **MongoDB** для управления списком пользователей.

---

## Технологии

| Технология | Назначение |
|------------|------------|
| Node.js    | Среда выполнения |
| Express    | HTTP-фреймворк |
| Mongoose   | ODM для MongoDB |
| dotenv     | Переменные окружения |

---

## Структура проекта

```
practice-20/
├── server.js        # Точка входа, схема, модель, маршруты
├── package.json     # Зависимости
├── .env             # Переменные окружения (создать вручную)
└── .env.example     # Шаблон переменных окружения
```

---

## Сущность «Пользователь»

| Поле       | Тип    | Описание                                   |
|------------|--------|--------------------------------------------|
| _id        | ObjectId | Уникальный идентификатор (авто, MongoDB) |
| first_name | String | Имя пользователя                           |
| last_name  | String | Фамилия пользователя                       |
| age        | Number | Возраст пользователя                       |
| created_at | Number | Unix-время создания (секунды)              |
| updated_at | Number | Unix-время последнего обновления (секунды) |

---

## Эндпоинты API

| Метод  | Адрес              | Описание                            |
|--------|--------------------|-------------------------------------|
| POST   | /api/users         | Создание нового пользователя        |
| GET    | /api/users         | Получение списка всех пользователей |
| GET    | /api/users/:id     | Получение конкретного пользователя  |
| PATCH  | /api/users/:id     | Обновление информации пользователя  |
| DELETE | /api/users/:id     | Удаление пользователя               |

---

## Установка и запуск

### 1. Установить MongoDB

**Linux (Ubuntu):**
```bash
sudo apt update && sudo apt install -y curl
curl -fsSL https://pgp.mongodb.com/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update && sudo apt install -y mongodb-org
sudo systemctl start mongod
sudo systemctl status mongod
```

### 2. Создать административного пользователя MongoDB

Войти в mongosh и выполнить:
```js
use admin
db.createUser({
  user: "YourMongoAdmin",
  pwd: "1234",
  roles: [{ role: "userAdminAnyDatabase", db: "admin" }, "readWriteAnyDatabase"]
})
```

### 3. Включить аутентификацию (необязательно для локальной разработки)

В файле `/etc/mongod.conf` найти строку `#security` и изменить на:
```yaml
security:
  authorization: enabled
```
Перезапустить: `sudo systemctl restart mongod`

### 4. Настроить переменные окружения

Скопировать `.env.example` в `.env` и заполнить:
```
MONGO_URI=mongodb://YourMongoAdmin:1234@localhost:27017/usersdb?authSource=admin
PORT=3001
```

Без аутентификации:
```
MONGO_URI=mongodb://localhost:27017/usersdb
PORT=3001
```

### 5. Установить зависимости

```bash
npm install
```

### 6. Запустить сервер

```bash
npm start
```

---

## Тестирование API

Все запросы можно проверить через **Postman**, **curl** или браузер (только GET).

> **Важно:** В MongoDB ID пользователя — это **ObjectId** вида `"686a1b2c3d4e5f6a7b8c9d0e"`.
> Подставляйте реальный `_id` из ответа на `POST` или `GET` запросы.

---

### POST /api/users — Создание пользователя

**Что тестируем:** создание документа в коллекции MongoDB, автоматическую генерацию `_id`, заполнение unix-меток времени.

**curl:**
```bash
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d "{\"first_name\": \"Иван\", \"last_name\": \"Петров\", \"age\": 25}"
```

**Postman:**
- Method: `POST`
- URL: `http://localhost:3001/api/users`
- Body → raw → JSON:
```json
{
  "first_name": "Иван",
  "last_name": "Петров",
  "age": 25
}
```

**Ожидаемый ответ (201 Created):**
```json
{
  "_id": "686a1b2c3d4e5f6a7b8c9d0e",
  "first_name": "Иван",
  "last_name": "Петров",
  "age": 25,
  "created_at": 1713100000,
  "updated_at": 1713100000
}
```

**Что проверить:**
- Статус ответа `201`
- Поле `_id` сгенерировано MongoDB автоматически (24-символьный hex)
- `created_at` и `updated_at` равны, содержат Unix-timestamp (число)
- Документ появился в MongoDB: `db.users.find()` в mongosh

**Тест валидации (пустое тело):**
```bash
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d "{}"
```
Ожидаемый ответ: `400 Bad Request`

---

### GET /api/users — Список всех пользователей

**Что тестируем:** чтение всех документов из коллекции `users`.

**curl:**
```bash
curl http://localhost:3001/api/users
```

**Postman:**
- Method: `GET`
- URL: `http://localhost:3001/api/users`

**Ожидаемый ответ (200 OK):**
```json
[
  {
    "_id": "686a1b2c3d4e5f6a7b8c9d0e",
    "first_name": "Иван",
    "last_name": "Петров",
    "age": 25,
    "created_at": 1713100000,
    "updated_at": 1713100000
  }
]
```

**Что проверить:**
- Статус `200`
- Массив (пустой `[]` при отсутствии данных)
- Все ранее созданные пользователи присутствуют

---

### GET /api/users/:id — Конкретный пользователь

**Что тестируем:** поиск документа по MongoDB ObjectId.

**curl** (подставить реальный `_id`):
```bash
curl http://localhost:3001/api/users/686a1b2c3d4e5f6a7b8c9d0e
```

**Postman:**
- Method: `GET`
- URL: `http://localhost:3001/api/users/686a1b2c3d4e5f6a7b8c9d0e`

**Ожидаемый ответ (200 OK):**
```json
{
  "_id": "686a1b2c3d4e5f6a7b8c9d0e",
  "first_name": "Иван",
  "last_name": "Петров",
  "age": 25,
  "created_at": 1713100000,
  "updated_at": 1713100000
}
```

**Тест несуществующего ID:**
```bash
curl http://localhost:3001/api/users/000000000000000000000000
```
Ожидаемый ответ: `404 Not Found`

**Тест некорректного ID:**
```bash
curl http://localhost:3001/api/users/invalid-id
```
Ожидаемый ответ: `400 Bad Request` + `{"error": "Некорректный формат ID"}`

**Что проверить:**
- Правильный ID → `200` с данными
- Несуществующий валидный ObjectId → `404`
- Невалидный ID → `400`

---

### PATCH /api/users/:id — Обновление пользователя

**Что тестируем:** частичное обновление документа, автоматическое обновление `updated_at`.

**curl:**
```bash
curl -X PATCH http://localhost:3001/api/users/686a1b2c3d4e5f6a7b8c9d0e \
  -H "Content-Type: application/json" \
  -d "{\"age\": 30}"
```

**Postman:**
- Method: `PATCH`
- URL: `http://localhost:3001/api/users/686a1b2c3d4e5f6a7b8c9d0e`
- Body → raw → JSON:
```json
{
  "age": 30
}
```

**Ожидаемый ответ (200 OK):**
```json
{
  "_id": "686a1b2c3d4e5f6a7b8c9d0e",
  "first_name": "Иван",
  "last_name": "Петров",
  "age": 30,
  "created_at": 1713100000,
  "updated_at": 1713100500
}
```

**Что проверить:**
- Статус `200`
- `age` изменился на `30`
- `updated_at` стал больше `created_at`
- `first_name` и `last_name` не изменились
- `{ new: true }` — возвращается уже обновлённый документ
- Несуществующий ID → `404`

---

### DELETE /api/users/:id — Удаление пользователя

**Что тестируем:** удаление документа из коллекции MongoDB.

**curl:**
```bash
curl -X DELETE http://localhost:3001/api/users/686a1b2c3d4e5f6a7b8c9d0e
```

**Postman:**
- Method: `DELETE`
- URL: `http://localhost:3001/api/users/686a1b2c3d4e5f6a7b8c9d0e`

**Ожидаемый ответ (200 OK):**
```json
{
  "message": "Пользователь удалён",
  "user": {
    "_id": "686a1b2c3d4e5f6a7b8c9d0e",
    "first_name": "Иван",
    "last_name": "Петров",
    "age": 30,
    "created_at": 1713100000,
    "updated_at": 1713100500
  }
}
```

**Что проверить:**
- Статус `200`
- Повторный `GET /api/users/:id` возвращает `404`
- `GET /api/users` больше не содержит удалённый документ
- В mongosh: `db.users.find()` не показывает удалённый документ

---

## Полный сценарий тестирования (по шагам)

1. **Создать 3 пользователей** через `POST /api/users`, сохранить их `_id`
2. **Проверить список** через `GET /api/users` — должны быть все 3
3. **Получить одного** через `GET /api/users/<id_1>`
4. **Обновить возраст** через `PATCH /api/users/<id_1>` с `{"age": 99}`
5. **Убедиться в обновлении** через `GET /api/users/<id_1>` — `age` = 99, `updated_at` изменился
6. **Удалить второго пользователя** через `DELETE /api/users/<id_2>`
7. **Проверить список** через `GET /api/users` — должны быть 2 документа
8. **Попробовать получить удалённого** через `GET /api/users/<id_2>` — должен вернуть `404`
9. **Тест ошибок:** передать невалидный ObjectId и убедиться в ответе `400`

---

## Проверка данных в MongoDB

Войти в mongosh и выполнить:
```js
use usersdb
db.users.find().pretty()
```

---

## Отличия от PostgreSQL (Practice 19)

| Аспект         | PostgreSQL (Practice 19) | MongoDB (Practice 20)     |
|----------------|--------------------------|---------------------------|
| ID             | Integer (autoIncrement)  | ObjectId (24-hex строка)  |
| Схема          | Жёсткая (таблица)        | Гибкая (документ)         |
| ORM/ODM        | Sequelize                | Mongoose                  |
| Синхронизация  | sequelize.sync()         | Автоматически             |
| Поиск по ID    | findByPk(id)             | findById(id)              |
| Возврат записи | returning: true          | { new: true }             |
