const Status = require("../models/Status");
const User   = require("../models/User");
const { getIO } = require("../socket/socketHandler");

const createStatus = async (req, res) => {
  try {
    const { caption, type, textContent, bgColor } = req.body;
    let status;
    if (type === "text") {
      status = await Status.create({
        userId: req.user._id,
        media:  { url: textContent || "", type: "text" },
        caption: caption || "",
        bgColor: bgColor || "#128C7E",
      });
    } else {
      if (!req.file) return res.status(400).json({ message: "Media file required" });
      const mediaType = req.file.mimetype.startsWith("video") ? "video" : "image";
      status = await Status.create({
        userId: req.user._id,
        media:  { url: `/uploads/${req.file.filename}`, type: mediaType },
        caption: caption || "",
      });
    }
    // Populate and push to all connected users via socket
    const populated = await Status.findById(status._id).populate("userId","username avatar isOnline");
    try {
      const io = getIO();
      io.emit("new_status", { status: populated });
    } catch {}
    res.status(201).json({ status: populated });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getStatuses = async (req, res) => {
  try {
    const users   = await User.find({ _id: { $ne: req.user._id } }).select("_id");
    const userIds = users.map(u => u._id);
    userIds.push(req.user._id);

    const statuses = await Status.find({ userId: { $in: userIds } })
      .populate("userId", "username avatar isOnline")
      .populate("viewedBy.userId", "username avatar")
      .sort({ createdAt: -1 });

    const grouped = {};
    statuses.forEach(s => {
      const uid = s.userId._id.toString();
      if (!grouped[uid]) grouped[uid] = { user: s.userId, statuses: [] };
      grouped[uid].statuses.push(s);
    });

    const result = Object.values(grouped);
    const myIdx  = result.findIndex(g => g.user._id.toString() === req.user._id.toString());
    if (myIdx > 0) { const [mine] = result.splice(myIdx, 1); result.unshift(mine); }

    res.status(200).json({ statuses: result });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const viewStatus = async (req, res) => {
  try {
    const statusId = req.params.id;
    const viewerId = req.user._id;
    const now = new Date();

    const status = await Status.findById(statusId);
    if (!status) return res.status(404).json({ message: "Not found" });

    // Add viewer only if not already present
    const alreadySeen = status.viewedBy.some(v => v.userId?.toString() === viewerId.toString());
    if (!alreadySeen) {
      status.viewedBy.push({ userId: viewerId, seenAt: now });
      await status.save();

      // Notify the status owner via socket
      try {
        const viewer = await User.findById(viewerId).select("username avatar");
        const io = getIO();
        io.to(status.userId.toString()).emit("status_viewed", {
          statusId, viewer: { ...viewer.toObject(), seenAt: now },
        });
      } catch {}
    }
    res.status(200).json({ message: "Viewed" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const deleteStatus = async (req, res) => {
  try {
    const status = await Status.findById(req.params.id);
    if (!status) return res.status(404).json({ message: "Not found" });
    if (status.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" });
    await status.deleteOne();
    try { getIO().emit("status_deleted", { statusId: req.params.id, userId: req.user._id }); } catch {}
    res.status(200).json({ message: "Deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { createStatus, getStatuses, viewStatus, deleteStatus };
