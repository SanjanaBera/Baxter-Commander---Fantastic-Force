const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
const BCRYPT_ROUNDS = 10;

app.use(cors());
app.use(express.json());

// Temporary in-memory user storage
const users = [];

function normalizeEmail(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function findUserByEmail(email) {
    return users.find(user => user.email === email);
}

// Home route
app.get("/", (req, res) => {
    res.send("BAXTER COMMAND Backend is Running!");
});

// Registration API
app.post("/api/auth/register", async (req, res) => {
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!fullName || !email || !password) {
        return res.status(400).json({
            message: "Full name, email, and password are required."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters."
        });
    }

    if (findUserByEmail(email)) {
        return res.status(409).json({
            message: "An account with this email is already registered."
        });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    users.push({ fullName, email, passwordHash });

    res.status(201).json({
        message: "Registration successful!"
    });
});

// Login API
app.post("/api/auth/login", async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required."
        });
    }

    const user = findUserByEmail(email);
    const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!passwordMatches) {
        return res.status(401).json({
            message: "Invalid email or password."
        });
    }

    const token = jwt.sign(
        { sub: user.email, email: user.email, fullName: user.fullName },
        JWT_SECRET,
        { expiresIn: "2h" }
    );

    res.status(200).json({
        token,
        user: {
            fullName: user.fullName,
            email: user.email
        }
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
