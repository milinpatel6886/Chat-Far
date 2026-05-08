const User = require("../models/User");

const getUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select("-password");
    res.status(200).json({ users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(200).json({ users: [] });
    const users = await User.find({
      _id: { $ne: req.user._id },
      username: { $regex: q, $options: "i" },
    }).select("-password");
    res.status(200).json({ users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { bio, username } = req.body;
    const updateData = {};
    if (bio !== undefined) updateData.bio = bio;
    if (username) {
      const exists = await User.findOne({ username, _id: { $ne: req.user._id } });
      if (exists) return res.status(400).json({ message: "Username already taken" });
      updateData.username = username;
    }
    if (req.file) updateData.avatar = `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true }).select("-password");
    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateSettings = async (req, res) => {
  try {
    const { hideOnlineStatus, autoDeleteMessages, notifications, readReceipts } = req.body;
    const settings = {};
    if (hideOnlineStatus !== undefined) settings["settings.hideOnlineStatus"] = hideOnlineStatus;
    if (autoDeleteMessages !== undefined) settings["settings.autoDeleteMessages"] = autoDeleteMessages;
    if (notifications !== undefined) settings["settings.notifications"] = notifications;
    if (readReceipts !== undefined) settings["settings.readReceipts"] = readReceipts;
    const user = await User.findByIdAndUpdate(req.user._id, settings, { new: true }).select("-password");
    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getUsers, searchUsers, getUserById, updateProfile, updateSettings };
