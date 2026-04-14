require('dotenv').config();
const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
app.use(express.json());

// ─── Подключение к PostgreSQL ───────────────────────────────────────────────
const sequelize = new Sequelize(
    process.env.DB_NAME || 'pr4',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD || 'password',
    {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        dialect: 'postgres',
        logging: false,
    }
);

sequelize.authenticate()
    .then(() => console.log('Подключение к PostgreSQL установлено'))
    .catch(err => console.error('Ошибка подключения к PostgreSQL:', err));

// ─── Модель User ─────────────────────────────────────────────────────────────
const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    first_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
    },
    last_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
    },
    age: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0, max: 150 },
    },
    created_at: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: () => Math.floor(Date.now() / 1000),
    },
    updated_at: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: () => Math.floor(Date.now() / 1000),
    },
}, {
    tableName: 'users',
    timestamps: false,
});

// Синхронизация таблицы с БД (создаёт таблицу, если её нет)
sequelize.sync({ alter: true })
    .then(() => console.log('Таблица users синхронизирована'))
    .catch(err => console.error('Ошибка синхронизации:', err));

// ─── Маршруты ────────────────────────────────────────────────────────────────

// POST /api/users — Создание нового пользователя
app.post('/api/users', async (req, res) => {
    try {
        const { first_name, last_name, age } = req.body;

        if (!first_name || !last_name || age === undefined) {
            return res.status(400).json({ error: 'Поля first_name, last_name и age обязательны' });
        }

        const now = Math.floor(Date.now() / 1000);
        const user = await User.create({
            first_name,
            last_name,
            age,
            created_at: now,
            updated_at: now,
        });

        res.status(201).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/users — Получение списка всех пользователей
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.findAll();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/users/:id — Получение конкретного пользователя
app.get('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/users/:id — Обновление данных пользователя
app.patch('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        const allowedFields = ['first_name', 'last_name', 'age'];
        const updates = {};
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });
        updates.updated_at = Math.floor(Date.now() / 1000);

        const [, [updatedUser]] = await User.update(updates, {
            where: { id: req.params.id },
            returning: true,
        });

        res.json(updatedUser);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/users/:id — Удаление пользователя
app.delete('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        await User.destroy({ where: { id: req.params.id } });
        res.json({ message: 'Пользователь удалён', user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── Запуск сервера ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});
