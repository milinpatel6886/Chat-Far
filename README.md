# ChatFar v2 — Full-Featured WhatsApp-like Chat App

Real-time encrypted chat built with React, Node.js, Socket.IO, MongoDB.

## ✨ All Features

### Messaging
- ✅ **Unread Badges** — green badge counts unread messages per chat (like WhatsApp)
- ✅ **Message Duplicate Fix** — messages sent exactly once via HTTP, broadcasted via socket
- ✅ **E2E Encryption** — all message text encrypted with AES-256-CBC at rest
- ✅ **Reply** — reply to any message with preview thread
- ✅ **Forward** — forward messages to any chat or group
- ✅ **Delete for Me / Everyone** — modal confirmation with both options
- ✅ **Clear Chat** — delete all messages for yourself
- ✅ **Read Receipts** — ✓ sent · ✓✓ delivered · ✓✓ blue = seen
- ✅ **Sender Name + Avatar in Groups** — shows who sent each message

### Calls
- ✅ **1:1 Voice & Video Calls** — WebRTC via simple-peer
- ✅ **Call Status** — Calling → Ringing → Connected (like WhatsApp)
- ✅ **Screen Share** — during active video call
- ✅ **Group Calls** — up to 8 members

### Status
- ✅ **Photo/Video/Text Status** — 24-hour auto-delete (MongoDB TTL)
- ✅ **Viewers List** — see who viewed your status
- ✅ **Delete Own Status** — from within viewer

### Profiles & Settings
- ✅ **Edit Profile** — change avatar, username, bio
- ✅ **User Profile on Avatar Click** — shows bio, dp, Media/Links/Docs tabs
- ✅ **Settings Panel** — hide online status, auto-delete messages, read receipts
- ✅ **Logout Confirmation Modal**

### Groups
- ✅ **Create Group** — with image, description, members
- ✅ **Group Info Panel** — view members, make admin, remove member
- ✅ **System Messages** — "Alice removed Bob" notification

### UI/UX
- ✅ **Notification Sound** — on new message and incoming call
- ✅ **Online/Offline Auto-update** — live without refresh
- ✅ **Fully Responsive** — mobile, tablet, TV — bottom nav on mobile
- ✅ **Emoji Picker** — full native emoji set via emoji-mart
- ✅ **Voice Messages** — record & send voice notes

## 🚀 Quick Start

```bash
# 1. Set up .env (already present, update MONGO_URI)
# 2. Install dependencies
cd server && npm install
cd ../client && npm install

# 3. Run (from root)
npm run dev
# or separately:
cd server && npm run dev
cd client && npm start
```

## 📁 Structure
```
chatfar/
├── server/
│   ├── controllers/  messageController (AES encrypt/decrypt)
│   ├── models/       User, Message, Chat, Group, Status
│   ├── routes/       REST API
│   └── socket/       Real-time events
└── client/src/
    ├── components/
    │   ├── Chat/     ChatWindow, MessageBubble, ChatInput, ForwardModal
    │   ├── Call/     CallScreen (calling/ringing states, screen share)
    │   ├── Profile/  ProfileModal, UserProfileModal (media/links/docs)
    │   ├── Settings/ SettingsPanel
    │   ├── Sidebar/  Sidebar (unread badges, logout modal, bottom actions)
    │   ├── Status/   StatusViewer, StatusUpload
    │   └── Group/    CreateGroup
    ├── context/      Auth, Chat (unread), Socket (sounds), Call
    └── pages/        Dashboard (responsive mobile/tablet/TV)
```
