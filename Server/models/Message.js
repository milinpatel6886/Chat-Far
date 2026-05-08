const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    senderId:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    chatId:     { type: mongoose.Schema.Types.ObjectId, ref: "Chat" },
    groupId:    { type: mongoose.Schema.Types.ObjectId, ref: "Group" },
    text:       { type: String, default: "" },
    media: {
      url:      { type: String, default: "" },
      type:     { type: String, enum: ["image","video","file","audio","voice",""], default: "" },
      name:     { type: String, default: "" },
      duration: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ["sent","delivered","seen"],
      default: "sent",
    },
    seenBy:   [{ userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, seenAt: { type: Date } }],
    deliveredAt: { type: Date },
    seenAt:      { type: Date },        // first seen timestamp
    deletedFor:  [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isDeletedForEveryone: { type: Boolean, default: false },
    forwardedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
    isForwarded:   { type: Boolean, default: false },
    replyTo:       { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
    isSystem:      { type: Boolean, default: false },
    isPinned:      { type: Boolean, default: false },
    // Edit support
    editedAt:      { type: Date, default: null },
    originalText:  { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", messageSchema);
