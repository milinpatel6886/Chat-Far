const Group = require("../models/Group");
const Message = require("../models/Message");
const User = require("../models/User");
const crypto = require("crypto");

// Decrypt helper (inline to avoid circular dependency)
const ENCRYPTION_KEY = process.env.MSG_ENCRYPTION_KEY || "chatfar_aes256_secure_key_32bytes!";
const decryptText = (text) => {
  if (!text || !text.includes(":")) return text;
  try {
    const key = Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32));
    const [ivHex, encrypted] = text.split(":");
    const iv = Buffer.from(ivHex, "hex");
    const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch { return text; }
};

const decryptMsg = (msg) => {
  const obj = msg.toObject ? msg.toObject() : { ...msg };
  if (obj.text && obj.text !== "This message was deleted" && obj.text.includes(":")) {
    obj.text = decryptText(obj.text);
  }
  return obj;
};

const createGroup = async (req, res) => {
  try {
    const { name, members, description } = req.body;
    const parsedMembers = Array.isArray(members) ? members : JSON.parse(members || "[]");
    const allMembers = [...new Set([...parsedMembers, req.user._id.toString()])];
    const group = await Group.create({
      name, description: description || "",
      members: allMembers,
      admins: [req.user._id],
      createdBy: req.user._id,
      groupImage: req.file ? `/uploads/${req.file.filename}` : "",
    });
    const populated = await Group.findById(group._id)
      .populate("members", "-password")
      .populate("admins", "-password");
    res.status(201).json({ group: populated });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getUserGroups = async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user._id })
      .populate("members", "-password")
      .populate("admins", "-password")
      .populate({ path: "lastMessage", populate: { path: "senderId", select: "username avatar" } })
      .sort({ updatedAt: -1 });
    // Decrypt last message text
    const result = groups.map(g => {
      const obj = g.toObject();
      if (obj.lastMessage?.text) obj.lastMessage = decryptMsg(obj.lastMessage);
      return obj;
    });
    res.status(200).json({ groups: result });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate("members", "-password")
      .populate("admins", "-password");
    if (!group) return res.status(404).json({ message: "Group not found" });
    res.status(200).json({ group });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const addMember = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: "Group not found" });
    if (!group.admins.map(a => a.toString()).includes(req.user._id.toString()))
      return res.status(403).json({ message: "Only admins can add members" });
    const { userId } = req.body;
    if (group.members.map(m => m.toString()).includes(userId))
      return res.status(400).json({ message: "User already in group" });
    group.members.push(userId);
    await group.save();
    const updated = await Group.findById(group._id)
      .populate("members", "-password")
      .populate("admins", "-password");
    res.status(200).json({ group: updated });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const removeMember = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: "Group not found" });
    if (!group.admins.map(a => a.toString()).includes(req.user._id.toString()))
      return res.status(403).json({ message: "Only admins can remove members" });
    const removedUser = await User.findById(req.params.userId).select("username");
    const adminUser = await User.findById(req.user._id).select("username");
    group.members = group.members.filter(m => m.toString() !== req.params.userId);
    group.admins = group.admins.filter(a => a.toString() !== req.params.userId);
    await group.save();
    // System message
    await Message.create({
      groupId: group._id,
      senderId: req.user._id,
      text: `${adminUser.username} removed ${removedUser?.username || "a member"}`,
      isSystem: true,
    });
    res.status(200).json({ message: "Member removed" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const makeAdmin = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: "Group not found" });
    if (!group.admins.map(a => a.toString()).includes(req.user._id.toString()))
      return res.status(403).json({ message: "Only admins can promote members" });
    const { userId } = req.body;
    if (!group.admins.map(a => a.toString()).includes(userId)) {
      group.admins.push(userId);
      await group.save();
    }
    const updated = await Group.findById(group._id)
      .populate("members", "-password")
      .populate("admins", "-password");
    res.status(200).json({ group: updated });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getGroupMessages = async (req, res) => {
  try {
    const messages = await Message.find({ groupId: req.params.id, isDeletedForEveryone: false })
      .populate("senderId", "username avatar")
      .populate({ path: "replyTo", populate: { path: "senderId", select: "username" } })
      .sort({ createdAt: 1 });
    res.status(200).json({ messages: messages.map(decryptMsg) });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const updateGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: "Group not found" });
    if (!group.admins.map(a => a.toString()).includes(req.user._id.toString()))
      return res.status(403).json({ message: "Only admins can update group" });
    const { name, description } = req.body;
    if (name) group.name = name;
    if (description !== undefined) group.description = description;
    if (req.file) group.groupImage = `/uploads/${req.file.filename}`;
    await group.save();
    res.status(200).json({ group });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { createGroup, getUserGroups, getGroup, addMember, removeMember, makeAdmin, getGroupMessages, updateGroup };
