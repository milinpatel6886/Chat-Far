const express = require("express");
const router = express.Router();
const { getOrCreateChat, getUserChats, getChatMessages } = require("../controllers/chatController");
const { protect } = require("../middleware/auth");

router.post("/", protect, getOrCreateChat);
router.get("/", protect, getUserChats);
router.get("/:chatId/messages", protect, getChatMessages);

module.exports = router;
