require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// ─── Подключение к MongoDB ────────────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/usersdb';

mongoose.connect(MONGO_URI, { family: 4 })
    .then(() => console.log('Подключение к MongoDB установлено'))
    .catch(err => console.error('Ошибка подключения к MongoDB:', err));

// ─── Схема и модель User ──────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
    first_name: {
        type: String,
        required: [true, 'Поле first_name обязательно'],
        trim: true,
        maxlength: 100,
    },
    last_name: {
        type: String,
        required: [true, 'Поле last_name обязательно'],
        trim: true,
        maxlength: 100,
    },
    age: {
        type: Number,
        required: [true, 'Поле age обязательно'],
        min: [0, 'Возраст не может быть отрицательным'],
        max: [150, 'Возраст не может превышать 150'],
    },
    created_at: {
        type: Number,
        default: () => Math.floor(Date.now() / 1000),
    },
    updated_at: {
        type: Number,
        default: () => Math.floor(Date.now() / 1000),
    },
}, {
    versionKey: false,
});

// Индекс ускоряет поиск по часто используемым полям
userSchema.index({ last_name: 1 });

const User = mongoose.model('User', userSchema);

// ─── Маршруты ─────────────────────────────────────────────────────────────────

// POST /api/users — Создание нового пользователя
app.post('/api/users', async (req, res) => {
    try {
        const { first_name, last_name, age } = req.body;

        if (!first_name || !last_name || age === undefined) {
            return res.status(400).json({ error: 'Поля first_name, last_name и age обязательны' });
        }

        const now = Math.floor(Date.now() / 1000);
        const user = new User({ first_name, last_name, age, created_at: now, updated_at: now });
        await user.save();

        res.status(201).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/users — Получение списка всех пользователей
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/users/:id — Получение конкретного пользователя
app.get('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        res.json(user);
    } catch (err) {
        // CastError означает невалидный MongoDB ObjectId
        if (err.name === 'CastError') {
            return res.status(400).json({ error: 'Некорректный формат ID' });
        }
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/users/:id — Обновление данных пользователя
app.patch('/api/users/:id', async (req, res) => {
    try {
        const allowedFields = ['first_name', 'last_name', 'age'];
        const updates = {};
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });
        updates.updated_at = Math.floor(Date.now() / 1000);

        const user = await User.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        res.json(user);
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ error: 'Некорректный формат ID' });
        }
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/users/:id — Удаление пользователя
app.delete('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        res.json({ message: 'Пользователь удалён', user });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ error: 'Некорректный формат ID' });
        }
        res.status(500).json({ error: err.message });
    }
});

// ─── Запуск сервера ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});
