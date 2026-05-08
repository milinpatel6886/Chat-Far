const mongoose = require("mongoose");

const statusSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  media: {
    url:  { type: String, required: true },
    type: { type: String, enum: ["image","video","text"], default: "image" },
  },
  caption: { type: String, default: "", maxlength: [200] },
  bgColor:  { type: String, default: "#128C7E" },
  // viewers: [{ userId, seenAt }]
  viewedBy: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    seenAt: { type: Date, default: Date.now },
  }],
  createdAt: { type: Date, default: Date.now, expires: 86400 },
});

module.exports = mongoose.model("Status", statusSchema);
