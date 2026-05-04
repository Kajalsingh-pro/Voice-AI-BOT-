import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cors from "cors";
import * as xlsx from "xlsx";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key";

// Database Initialization
const db = new Database("business_assistant.db");

// Simple Tables setup
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password TEXT
  );

  CREATE TABLE IF NOT EXISTS businesses (
    user_id INTEGER PRIMARY KEY,
    name TEXT,
    category TEXT,
    services TEXT,
    hours TEXT,
    pricing TEXT,
    instructions TEXT,
    whatsapp_number TEXT,
    whatsapp_enabled INTEGER DEFAULT 0,
    whatsapp_api_key TEXT,
    whatsapp_template TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS call_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    customer_name TEXT,
    customer_phone TEXT,
    interest TEXT,
    status TEXT,
    notes TEXT,
    appointment_slot TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS appointment_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    date TEXT,
    time TEXT,
    duration TEXT,
    is_booked INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Migration for existing databases
try {
  const tableInfo = db.prepare("PRAGMA table_info(businesses)").all() as any[];
  const hasWhatsappNumber = tableInfo.some(col => col.name === 'whatsapp_number');
  if (!hasWhatsappNumber) {
    db.exec("ALTER TABLE businesses ADD COLUMN whatsapp_number TEXT;");
    db.exec("ALTER TABLE businesses ADD COLUMN whatsapp_enabled INTEGER DEFAULT 0;");
  }
  const hasWhatsappApiKey = tableInfo.some(col => col.name === 'whatsapp_api_key');
  if (!hasWhatsappApiKey) {
    db.exec("ALTER TABLE businesses ADD COLUMN whatsapp_api_key TEXT;");
    db.exec("ALTER TABLE businesses ADD COLUMN whatsapp_template TEXT;");
  }
} catch (e) {
  console.error("Migration error:", e);
}

app.use(cors());
app.use(express.json());

// Middleware for auth
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = (authHeader && authHeader.split(' ')[1]) || req.query.token;

  if (!token) return res.sendStatus(401);

  jwt.verify(token as string, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- AUTH ROUTES ---

app.post("/api/auth/signup", async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const info = db.prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)").run(username, email, hashedPassword);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (error) {
    res.status(400).json({ error: "User already exists or invalid data" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
  res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
});

// --- BUSINESS ROUTES ---

app.get("/api/business", authenticateToken, (req: any, res) => {
  const business = db.prepare("SELECT * FROM businesses WHERE user_id = ?").get(req.user.id);
  res.json(business || null);
});

app.post("/api/business", authenticateToken, (req: any, res) => {
  const { name, category, services, hours, pricing, instructions, whatsapp_number, whatsapp_enabled, whatsapp_api_key, whatsapp_template } = req.body;
  const existing = db.prepare("SELECT * FROM businesses WHERE user_id = ?").get(req.user.id);
  
  if (existing) {
    db.prepare("UPDATE businesses SET name = ?, category = ?, services = ?, hours = ?, pricing = ?, instructions = ?, whatsapp_number = ?, whatsapp_enabled = ?, whatsapp_api_key = ?, whatsapp_template = ? WHERE user_id = ?")
      .run(name, category, services, hours, pricing, instructions, whatsapp_number, whatsapp_enabled ? 1 : 0, whatsapp_api_key, whatsapp_template, req.user.id);
  } else {
    db.prepare("INSERT INTO businesses (user_id, name, category, services, hours, pricing, instructions, whatsapp_number, whatsapp_enabled, whatsapp_api_key, whatsapp_template) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(req.user.id, name, category, services, hours, pricing, instructions, whatsapp_number, whatsapp_enabled ? 1 : 0, whatsapp_api_key, whatsapp_template);
  }
  res.json({ success: true });
});

// --- CRM / CALL LOGS ---

app.get("/api/calls", authenticateToken, (req: any, res) => {
  const logs = db.prepare("SELECT * FROM call_logs WHERE user_id = ? ORDER BY timestamp DESC").all(req.user.id);
  res.json(logs);
});

app.post("/api/calls", authenticateToken, (req: any, res) => {
  const { customer_name, customer_phone, interest, status, notes, appointment_slot } = req.body;
  db.prepare("INSERT INTO call_logs (user_id, customer_name, customer_phone, interest, status, notes, appointment_slot) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(req.user.id, customer_name, customer_phone, interest, status, notes, appointment_slot);
  res.json({ success: true });
});

// --- APPOINTMENT SLOTS ---

app.get("/api/slots", authenticateToken, (req: any, res) => {
  const slots = db.prepare("SELECT * FROM appointment_slots WHERE user_id = ? AND is_booked = 0").all(req.user.id);
  res.json(slots);
});

app.post("/api/slots", authenticateToken, (req: any, res) => {
  const { date, time, duration } = req.body;
  db.prepare("INSERT INTO appointment_slots (user_id, date, time, duration) VALUES (?, ?, ?, ?)")
    .run(req.user.id, date, time, duration);
  res.json({ success: true });
});

app.delete("/api/slots/:id", authenticateToken, (req: any, res) => {
  db.prepare("DELETE FROM appointment_slots WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
  res.json({ success: true });
});

app.get("/api/calls/export", authenticateToken, (req: any, res) => {
  const logs = db.prepare("SELECT customer_name, customer_phone, interest, status, notes, timestamp FROM call_logs WHERE user_id = ?").all(req.user.id);
  
  const worksheet = xlsx.utils.json_to_sheet(logs);
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, "Calls");
  
  // Generating as buffer
  const excelBuffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  
  res.setHeader('Content-Disposition', 'attachment; filename=calls.xlsx');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(excelBuffer);
});

// --- VITE MIDDLEWARE ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
