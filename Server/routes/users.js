const express = require("express");
const router = express.Router();
const { getUsers, searchUsers, getUserById, updateProfile, updateSettings } = require("../controllers/userController");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.get("/", protect, getUsers);
router.get("/search", protect, searchUsers);
router.get("/:id", protect, getUserById);
router.put("/profile", protect, upload.single("avatar"), updateProfile);
router.put("/settings", protect, updateSettings);

module.exports = router;
