const express = require("express");
const router = express.Router();
const { createGroup, getUserGroups, getGroup, addMember, removeMember, makeAdmin, getGroupMessages, updateGroup } = require("../controllers/groupController");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.post("/", protect, upload.single("groupImage"), createGroup);
router.get("/", protect, getUserGroups);
router.get("/:id", protect, getGroup);
router.put("/:id", protect, upload.single("groupImage"), updateGroup);
router.post("/:id/members", protect, addMember);
router.delete("/:id/members/:userId", protect, removeMember);
router.post("/:id/admins", protect, makeAdmin);
router.get("/:id/messages", protect, getGroupMessages);

module.exports = router;
