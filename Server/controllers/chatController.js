const Chat = require("../models/Chat");
const Message = require("../models/Message");
const crypto = require("crypto");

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

const getOrCreateChat = async (req, res) => {
  try {
    const { userId } = req.body;
    let chat = await Chat.findOne({ members: { $all: [req.user._id, userId] } })
      .populate("members", "-password")
      .populate({ path: "lastMessage", populate: { path: "senderId", select: "username avatar" } });
    if (!chat) {
      chat = await Chat.create({ members: [req.user._id, userId] });
      chat = await Chat.findById(chat._id).populate("members", "-password").populate("lastMessage");
    }
    res.status(200).json({ chat });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUserChats = async (req, res) => {
  try {
    const chats = await Chat.find({ members: req.user._id })
      .populate("members", "-password")
      .populate({ path: "lastMessage", populate: { path: "senderId", select: "username avatar" } })
      .sort({ updatedAt: -1 });
    const result = chats.map(c => {
      const obj = c.toObject();
      if (obj.lastMessage?.text) obj.lastMessage = decryptMsg(obj.lastMessage);
      return obj;
    });
    res.status(200).json({ chats: result });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getChatMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      chatId: req.params.chatId,
      deletedFor: { $ne: req.user._id },
    })
      .populate("senderId", "username avatar")
      .populate({ path: "replyTo", populate: { path: "senderId", select: "username" } })
      .sort({ createdAt: 1 });
    res.status(200).json({ messages: messages.map(decryptMsg) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getOrCreateChat, getUserChats, getChatMessages };
