const express = require("express");
const router = express.Router();
const { sendMessage, editMessage, deleteMessage, clearChat, forwardMessage, markAsSeen } = require("../controllers/messageController");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.post("/",                    protect, upload.single("media"), sendMessage);
router.put("/seen/:chatId",         protect, markAsSeen);
router.delete("/clear/:chatId",     protect, clearChat);
router.put("/:id/edit",             protect, editMessage);
router.delete("/:id",               protect, deleteMessage);
router.post("/:id/forward",         protect, forwardMessage);

module.exports = router;

const { protect: prot } = require("../middleware/auth");
const Message2 = require("../models/Message");
router.put("/:id/pin", prot, async (req, res) => {
  try {
    const { pinned } = req.body;
    await Message2.findByIdAndUpdate(req.params.id, { isPinned: pinned });
    res.status(200).json({ message: pinned ? "Pinned" : "Unpinned" });
  } catch(e) { res.status(500).json({ message: e.message }); }
});
