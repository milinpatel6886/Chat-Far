import React, { useState } from "react";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const ToggleRow = ({ label, sub, value, onChange }) => (
  <div className="flex items-center justify-between py-3" style={{ borderBottom: "1px solid var(--border)" }}>
    <div className="flex-1 min-w-0 mr-4">
      <p className="text-sm font-medium" style={{ color: "var(--text)" }}>{label}</p>
      {sub && <p className="text-xs mt-0.5" style={{ color: "var(--text3)" }}>{sub}</p>}
    </div>
    <button onClick={() => onChange(!value)}
      className="relative w-11 h-6 rounded-full transition-colors flex-shrink-0"
      style={{ background: value ? "var(--accent)" : "var(--bg4)", border: "1px solid var(--border2)" }}>
      <div className="absolute w-4 h-4 rounded-full bg-white top-0.5 transition-transform"
        style={{ transform: value ? "translateX(22px)" : "translateX(2px)", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }} />
    </button>
  </div>
);

const SettingsPanel = ({ onClose }) => {
  const { user, updateUser } = useAuth();
  const [settings, setSettings] = useState({
    hideOnlineStatus: user.settings?.hideOnlineStatus ?? false,
    autoDeleteMessages: user.settings?.autoDeleteMessages ?? 0,
    notifications: user.settings?.notifications ?? true,
    readReceipts: user.settings?.readReceipts ?? true,
  });
  const [saving, setSaving] = useState(false);

  const update = (key, val) => setSettings(s => ({ ...s, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put("/users/settings", settings);
      updateUser(res.data.user);
      toast.success("Settings saved!");
      onClose();
    } catch { toast.error("Failed to save"); } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onClose}>
      <div className="h-full w-80 overflow-y-auto" style={{ background: "var(--bg2)", borderLeft: "1px solid var(--border)" }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 p-4 sticky top-0" style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}>
          <button onClick={onClose} className="icon-btn">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z" /></svg>
          </button>
          <span className="font-semibold" style={{ color: "var(--text)" }}>Settings</span>
        </div>

        <div className="px-4 pb-4">
          {/* Privacy */}
          <p className="text-xs font-semibold uppercase mt-4 mb-2" style={{ color: "var(--accent)" }}>Privacy</p>
          <ToggleRow label="Hide Online Status"
            sub="Others won't see when you're online"
            value={settings.hideOnlineStatus}
            onChange={v => update("hideOnlineStatus", v)} />
          <ToggleRow label="Read Receipts"
            sub="Show blue ticks when you read messages"
            value={settings.readReceipts}
            onChange={v => update("readReceipts", v)} />

          {/* Notifications */}
          <p className="text-xs font-semibold uppercase mt-4 mb-2" style={{ color: "var(--accent)" }}>Notifications</p>
          <ToggleRow label="Message Notifications"
            sub="Get notified for new messages"
            value={settings.notifications}
            onChange={v => update("notifications", v)} />

          {/* Messages */}
          <p className="text-xs font-semibold uppercase mt-4 mb-2" style={{ color: "var(--accent)" }}>Messages</p>
          <div className="py-3">
            <p className="text-sm font-medium mb-1" style={{ color: "var(--text)" }}>Auto-delete Messages</p>
            <p className="text-xs mb-3" style={{ color: "var(--text3)" }}>Automatically delete messages after a set time</p>
            <div className="flex flex-col gap-2">
              {[
                { label: "Off", value: 0 },
                { label: "24 hours", value: 24 },
                { label: "7 days", value: 168 },
                { label: "90 days", value: 2160 },
              ].map(opt => (
                <button key={opt.value}
                  onClick={() => update("autoDeleteMessages", opt.value)}
                  className="flex items-center gap-3 py-2 px-3 rounded-xl transition-colors"
                  style={{ background: settings.autoDeleteMessages === opt.value ? "rgba(0,200,154,0.1)" : "transparent" }}>
                  <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                    style={{ borderColor: settings.autoDeleteMessages === opt.value ? "var(--accent)" : "var(--border2)" }}>
                    {settings.autoDeleteMessages === opt.value && (
                      <div className="w-2 h-2 rounded-full" style={{ background: "var(--accent)" }} />
                    )}
                  </div>
                  <span className="text-sm" style={{ color: "var(--text)" }}>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button onClick={handleSave} disabled={saving}
            className="w-full mt-4 py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--accent)", color: "#000", opacity: saving ? 0.6 : 1 }}>
            {saving ? "Saving…" : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
