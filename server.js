
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(express.json());

const PORT = 3000;
const JWT_SECRET = "secret123";

// for simplicity, using in-memory storage
const users = [];
const habits = [];
const completions = [];

// generate JWT token
function createToken(id) {
    return jwt.sign({ id }, JWT_SECRET, { expiresIn: "1d" });
}

// authentication middleware
function auth(req, res, next) {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Token missing" });

    try {
        const data = jwt.verify(token, JWT_SECRET);
        req.userId = data.id;
        next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid token" });
    }
}

function today() {
    return new Date().toISOString().split("T")[0];
}
// app routes (authentication)
// Signup
app.post("/auth/signup", async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
        return res.status(400).json({ error: "All fields required" });

    if (users.find(u => u.email === email))
        return res.status(400).json({ error: "User already exists" });

    const hashed = await bcrypt.hash(password, 10);

    const user = { id: uuidv4(), name, email, password: hashed };
    users.push(user);

    res.json({
        message: "Signup successful",
        token: createToken(user.id)
    });
});

// Login
app.post("/auth/login", async (req, res) => {
    const { email, password } = req.body;

    const user = users.find(u => u.email === email);
    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: "Invalid credentials" });

    res.json({
        message: "Login successful",
        token: createToken(user.id)
    });
});

// app routes (habit management)

// Get habits
app.get("/habits", auth, (req, res) => {
    const list = habits.filter(h => h.userId === req.userId);

    const withStatus = list.map(h => {
        const doneToday = completions.some(
            c => c.habitId === h.id && c.date === today()
        );
        return { ...h, completedToday: doneToday };
    });

    res.json(withStatus);
});

// Create habit
app.post("/habits", auth, (req, res) => {
    const { title } = req.body;

    if (!title) return res.status(400).json({ error: "Title required" });

    const habit = {
        id: uuidv4(),
        userId: req.userId,
        title,
        createdAt: new Date()
    };

    habits.push(habit);

    res.json({ message: "Habit created", habit });
});

// Complete habit for today
app.post("/habits/:id/complete", auth, (req, res) => {
    const habit = habits.find(
        h => h.id === req.params.id && h.userId === req.userId
    );

    if (!habit) return res.status(404).json({ error: "Habit not found" });

    const day = today();

    const already = completions.find(
        c => c.habitId === habit.id && c.date === day
    );

    if (already)
        return res.status(400).json({ error: "Already completed today" });

    const record = {
        id: uuidv4(),
        habitId: habit.id,
        userId: req.userId,
        date: day
    };

    completions.push(record);

    res.json({ message: "Marked as completed", record });
});

// Check status for specific date
app.get("/habits/:id/status", auth, (req, res) => {
    const date = req.query.date || today();

    const habit = habits.find(
        h => h.id === req.params.id && h.userId === req.userId
    );

    if (!habit) return res.status(404).json({ error: "Habit not found" });

    const done = completions.find(
        c => c.habitId === habit.id && c.date === date
    );

    res.json({
        habitId: habit.id,
        date,
        completed: !!done
    });
});


app.listen(PORT, () => {
    console.log("Server running on http://localhost:" + PORT);
});
