import React, { useState, useRef } from "react";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import { SERVER_URL } from "../../utils/helpers";
import toast from "react-hot-toast";
import Avatar from "../UI/Avatar";

const ProfileModal = ({ onClose }) => {
  const { user, updateUser } = useAuth();
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio || "");
  const [avatarPreview, setAvatarPreview] = useState(user.avatar ? user.avatar : null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();

  const handleAvatarChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setAvatarFile(f);
    setAvatarPreview(URL.createObjectURL(f));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("username", username);
      formData.append("bio", bio);
      if (avatarFile) formData.append("avatar", avatarFile);
      const res = await api.put("/users/profile", formData, { headers: { "Content-Type": "multipart/form-data" } });
      updateUser(res.data.user);
      toast.success("Profile updated!");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update");
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-sm rounded-2xl overflow-hidden" style={{ background: "var(--bg2)", border: "1px solid var(--border2)" }}>
        <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <h3 className="font-semibold" style={{ color: "var(--text)" }}>Edit Profile</h3>
          <button onClick={onClose} className="icon-btn">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              {avatarPreview
                ? <img src={avatarPreview} alt="avatar" className="w-20 h-20 rounded-full object-cover" />
                : <Avatar user={user} size={80} />}
              <button onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center"
                style={{ background: "var(--accent)" }}>
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="#000"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
              </button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            <p className="text-xs" style={{ color: "var(--text3)" }}>Tap to change photo</p>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: "var(--text3)" }}>Username</label>
            <input value={username} onChange={e => setUsername(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm outline-none"
              style={{ background: "var(--bg4)", border: "1px solid var(--border)", color: "var(--text)" }} />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: "var(--text3)" }}>Bio</label>
            <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} maxLength={150}
              placeholder="Tell something about yourself…"
              className="w-full px-3 py-2 rounded-xl text-sm outline-none resize-none"
              style={{ background: "var(--bg4)", border: "1px solid var(--border)", color: "var(--text)" }} />
            <p className="text-xs text-right mt-1" style={{ color: "var(--text3)" }}>{bio.length}/150</p>
          </div>
          <button onClick={handleSave} disabled={saving}
            className="w-full py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--accent)", color: "#000", opacity: saving ? 0.6 : 1 }}>
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
