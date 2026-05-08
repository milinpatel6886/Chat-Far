const express = require("express");
const http = require("http");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const connectDB = require("./utils/db");
const { initSocket } = require("./socket/socketHandler");

dotenv.config({ path: path.join(__dirname, "../.env") });

const app = express();
const server = http.createServer(app);

connectDB();
initSocket(server);

// Allow all origins for static uploads (images/videos/audio)
app.use("/uploads", cors(), express.static(path.join(__dirname, "uploads")));

// API CORS - restricted to client URL
app.use(cors({ origin: process.env.CLIENT_URL || "*", credentials: true }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Routes
app.use("/api/auth",     require("./routes/auth"));
app.use("/api/users",    require("./routes/users"));
app.use("/api/chats",    require("./routes/chats"));
app.use("/api/messages", require("./routes/messages"));
app.use("/api/groups",   require("./routes/groups"));
app.use("/api/status",   require("./routes/status"));

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "ChatFar" }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || "Internal Server Error" });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 ChatFar server running on port ${PORT}`));
