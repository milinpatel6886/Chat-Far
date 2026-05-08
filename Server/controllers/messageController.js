const Message = require("../models/Message");
const Chat = require("../models/Chat");
const Group = require("../models/Group");
const crypto = require("crypto");

const ENCRYPTION_KEY = process.env.MSG_ENCRYPTION_KEY || "chatfar_aes256_secure_key_32bytes!";
const IV_LENGTH = 16;

const encryptText = (text) => {
  if (!text) return "";
  try {
    const key = Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32));
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
    let enc = cipher.update(text, "utf8", "hex");
    enc += cipher.final("hex");
    return iv.toString("hex") + ":" + enc;
  } catch { return text; }
};

const decryptText = (text) => {
  if (!text || !text.includes(":")) return text;
  try {
    const key = Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32));
    const [ivHex, enc] = text.split(":");
    const iv = Buffer.from(ivHex, "hex");
    const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
    let dec = decipher.update(enc, "hex", "utf8");
    dec += decipher.final("utf8");
    return dec;
  } catch { return text; }
};

const decryptMessage = (msg) => {
  if (!msg) return msg;
  const obj = msg.toObject ? msg.toObject() : { ...msg };
  if (obj.text && obj.text !== "This message was deleted" && obj.text.includes(":")) {
    obj.text = decryptText(obj.text);
  }
  if (obj.replyTo?.text && obj.replyTo.text.includes(":")) {
    obj.replyTo = { ...obj.replyTo, text: decryptText(obj.replyTo.text) };
  }
  return obj;
};

const sendMessage = async (req, res) => {
  try {
    const { chatId, groupId, receiverId, text, replyTo, forwardedFrom } = req.body;
    const msgData = {
      senderId: req.user._id,
      text: text ? encryptText(text) : "",
      status: "sent",
    };
    if (chatId)      msgData.chatId = chatId;
    if (groupId)     msgData.groupId = groupId;
    if (receiverId)  msgData.receiverId = receiverId;
    if (replyTo)     msgData.replyTo = replyTo;
    if (forwardedFrom) { msgData.forwardedFrom = forwardedFrom; msgData.isForwarded = true; }
    if (req.file) {
      const isVoice = req.body.isVoice === "true";
      const fileType = req.file.mimetype.startsWith("image") ? "image"
        : req.file.mimetype.startsWith("video") ? "video"
        : req.file.mimetype.startsWith("audio") ? "audio" : "file";
      msgData.media = {
        url: `/uploads/${req.file.filename}`,
        type: isVoice ? "voice" : fileType,
        name: req.file.originalname,
      };
    }
    let message = await Message.create(msgData);
    message = await Message.findById(message._id)
      .populate("senderId", "username avatar")
      .populate({ path: "replyTo", populate: { path: "senderId", select: "username" } });
    if (chatId) await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id, updatedAt: new Date() });
    if (groupId) await Group.findByIdAndUpdate(groupId, { lastMessage: message._id });
    res.status(201).json({ message: decryptMessage(message) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const editMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ message: "Not found" });
    if (msg.senderId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" });
    if (msg.isDeletedForEveryone) return res.status(400).json({ message: "Message was deleted" });
    msg.originalText = msg.originalText || msg.text;
    msg.text = encryptText(text);
    msg.editedAt = new Date();
    await msg.save();
    res.status(200).json({ message: decryptMessage(msg) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteMessage = async (req, res) => {
  try {
    const { deleteFor } = req.body;
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: "Message not found" });
    if (deleteFor === "me") {
      message.deletedFor.addToSet(req.user._id);
      await message.save();
      return res.status(200).json({ message: "Deleted for you" });
    }
    if (message.senderId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" });
    message.isDeletedForEveryone = true;
    message.text = "This message was deleted";
    await message.save();
    res.status(200).json({ message: "Deleted for everyone" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const clearChat = async (req, res) => {
  try {
    await Message.updateMany(
      { chatId: req.params.chatId, deletedFor: { $ne: req.user._id } },
      { $addToSet: { deletedFor: req.user._id } }
    );
    res.status(200).json({ message: "Chat cleared" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const forwardMessage = async (req, res) => {
  try {
    const original = await Message.findById(req.params.id);
    if (!original) return res.status(404).json({ message: "Not found" });
    const { chatId, groupId, receiverId } = req.body;
    const msgData = {
      senderId: req.user._id,
      text: original.text,
      media: original.media,
      isForwarded: true,
      forwardedFrom: original._id,
      status: "sent",
    };
    if (chatId)    msgData.chatId = chatId;
    if (groupId)   msgData.groupId = groupId;
    if (receiverId) msgData.receiverId = receiverId;
    let message = await Message.create(msgData);
    message = await Message.findById(message._id).populate("senderId", "username avatar");
    if (chatId)  await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id, updatedAt: new Date() });
    if (groupId) await Group.findByIdAndUpdate(groupId, { lastMessage: message._id });
    res.status(201).json({ message: decryptMessage(message) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const markAsSeen = async (req, res) => {
  try {
    const now = new Date();
    await Message.updateMany(
      { chatId: req.params.chatId, senderId: { $ne: req.user._id }, status: { $ne: "seen" } },
      { status: "seen", seenAt: now, $addToSet: { seenBy: { userId: req.user._id, seenAt: now } } }
    );
    res.status(200).json({ message: "Marked as seen" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { sendMessage, editMessage, deleteMessage, clearChat, forwardMessage, markAsSeen, decryptMessage };
