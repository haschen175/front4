# Практическое занятие 19 — REST API с PostgreSQL

Серверное приложение на **Node.js + Express + Sequelize** с базой данных **PostgreSQL** для управления списком пользователей.

---

## Технологии

| Технология | Назначение |
|------------|------------|
| Node.js    | Среда выполнения |
| Express    | HTTP-фреймворк |
| Sequelize  | ORM для PostgreSQL |
| pg         | Драйвер PostgreSQL |
| dotenv     | Переменные окружения |

---

## Структура проекта

```
practice-19/
├── server.js        # Точка входа, модель, маршруты
├── package.json     # Зависимости
├── .env             # Переменные окружения (создать вручную)
└── .env.example     # Шаблон переменных окружения
```

---

## Сущность «Пользователь»

| Поле       | Тип     | Описание                             |
|------------|---------|--------------------------------------|
| id         | Integer | Уникальный идентификатор (авто)      |
| first_name | Varchar | Имя пользователя                     |
| last_name  | Varchar | Фамилия пользователя                 |
| age        | Integer | Возраст пользователя                 |
| created_at | Bigint  | Unix-время создания записи           |
| updated_at | Bigint  | Unix-время последнего обновления     |

---

## Эндпоинты API

| Метод  | Адрес              | Описание                           |
|--------|--------------------|------------------------------------|
| POST   | /api/users         | Создание нового пользователя       |
| GET    | /api/users         | Получение списка всех пользователей|
| GET    | /api/users/:id     | Получение конкретного пользователя |
| PATCH  | /api/users/:id     | Обновление информации пользователя |
| DELETE | /api/users/:id     | Удаление пользователя              |

---

## Установка и запуск

### 1. Установить PostgreSQL

- Windows: скачать с https://www.postgresql.org/download/
- После установки сервер будет доступен на `localhost:5432`

### 2. Создать базу данных

Войти в psql и выполнить:
```sql
CREATE DATABASE usersdb;
```

### 3. Настроить переменные окружения

Скопировать `.env.example` в `.env` и заполнить:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=usersdb
DB_USER=postgres
DB_PASSWORD=ваш_пароль
PORT=3000
```

### 4. Установить зависимости

```bash
npm install
```

### 5. Запустить сервер

```bash
npm start
```

Таблица `users` создастся автоматически при первом запуске через `sequelize.sync()`.

---

## Тестирование API

Все запросы можно проверить через **Postman**, **curl** или браузер (только GET).

---

### POST /api/users — Создание пользователя

**Что тестируем:** корректное создание записи в таблице PostgreSQL.

**curl:**
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d "{\"first_name\": \"Иван\", \"last_name\": \"Петров\", \"age\": 25}"
```

**Postman:**
- Method: `POST`
- URL: `http://localhost:3000/api/users`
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
  "id": 1,
  "first_name": "Иван",
  "last_name": "Петров",
  "age": 25,
  "created_at": 1713100000,
  "updated_at": 1713100000
}
```

**Что проверить:**
- Статус ответа `201`
- Поле `id` сгенерировано автоматически
- `created_at` и `updated_at` содержат Unix-timestamp (число секунд)
- Запись появилась в базе (SELECT * FROM users;)

**Тест на ошибку (пустое тело):**
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d "{}"
```
Ожидаемый ответ: `400 Bad Request` с сообщением об ошибке.

---

### GET /api/users — Список всех пользователей

**Что тестируем:** чтение всех строк из таблицы users.

**curl:**
```bash
curl http://localhost:3000/api/users
```

**Postman:**
- Method: `GET`
- URL: `http://localhost:3000/api/users`

**Ожидаемый ответ (200 OK):**
```json
[
  {
    "id": 1,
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
- Возвращается массив (даже пустой `[]` при отсутствии данных)
- Все ранее созданные пользователи присутствуют

---

### GET /api/users/:id — Конкретный пользователь

**Что тестируем:** выборку одной записи по PRIMARY KEY.

**curl:**
```bash
curl http://localhost:3000/api/users/1
```

**Postman:**
- Method: `GET`
- URL: `http://localhost:3000/api/users/1`

**Ожидаемый ответ (200 OK):**
```json
{
  "id": 1,
  "first_name": "Иван",
  "last_name": "Петров",
  "age": 25,
  "created_at": 1713100000,
  "updated_at": 1713100000
}
```

**Тест несуществующего ID:**
```bash
curl http://localhost:3000/api/users/9999
```
Ожидаемый ответ: `404 Not Found` + `{"error": "Пользователь не найден"}`

**Что проверить:**
- При правильном ID — статус `200` и данные пользователя
- При несуществующем ID — статус `404`

---

### PATCH /api/users/:id — Обновление пользователя

**Что тестируем:** частичное обновление записи, автоматическое обновление `updated_at`.

**curl:**
```bash
curl -X PATCH http://localhost:3000/api/users/1 \
  -H "Content-Type: application/json" \
  -d "{\"age\": 30}"
```

**Postman:**
- Method: `PATCH`
- URL: `http://localhost:3000/api/users/1`
- Body → raw → JSON:
```json
{
  "age": 30
}
```

**Ожидаемый ответ (200 OK):**
```json
{
  "id": 1,
  "first_name": "Иван",
  "last_name": "Петров",
  "age": 30,
  "created_at": 1713100000,
  "updated_at": 1713100500
}
```

**Что проверить:**
- Статус `200`
- Поле `age` изменилось
- `updated_at` обновился (больше, чем `created_at`)
- `first_name` и `last_name` остались прежними (частичное обновление)
- При несуществующем ID — `404`

---

### DELETE /api/users/:id — Удаление пользователя

**Что тестируем:** удаление строки из таблицы PostgreSQL.

**curl:**
```bash
curl -X DELETE http://localhost:3000/api/users/1
```

**Postman:**
- Method: `DELETE`
- URL: `http://localhost:3000/api/users/1`

**Ожидаемый ответ (200 OK):**
```json
{
  "message": "Пользователь удалён",
  "user": {
    "id": 1,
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
- Повторный `GET /api/users/1` возвращает `404`
- `GET /api/users` больше не содержит удалённого пользователя

---

## Полный сценарий тестирования (по шагам)

1. **Создать 3 пользователей** через `POST /api/users`
2. **Проверить список** через `GET /api/users` — должны быть все 3
3. **Получить одного** через `GET /api/users/1`
4. **Обновить возраст** через `PATCH /api/users/1` c `{"age": 99}`
5. **Убедиться в обновлении** через `GET /api/users/1` — `age` = 99, `updated_at` изменился
6. **Удалить пользователя** через `DELETE /api/users/2`
7. **Проверить список** через `GET /api/users` — должны быть 2 записи
8. **Попробовать получить удалённого** через `GET /api/users/2` — должен вернуть `404`

---

## Проверка данных в PostgreSQL

Подключиться через psql и выполнить:
```sql
\c usersdb
SELECT * FROM users;
```
