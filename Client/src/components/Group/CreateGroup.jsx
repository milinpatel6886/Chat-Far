import React, { useState, useRef, useEffect } from "react";
import api from "../../utils/api";
import Avatar from "../UI/Avatar";
import toast from "react-hot-toast";

const CreateGroup = ({ onClose }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState("");
  const [groupImageFile, setGroupImageFile] = useState(null);
  const [groupImagePreview, setGroupImagePreview] = useState(null);
  const [creating, setCreating] = useState(false);
  const fileRef = useRef();

  useEffect(() => {
    api.get("/users").then(r => setUsers(r.data.users)).catch(() => {});
  }, []);

  const filtered = users.filter(u => u.username.toLowerCase().includes(search.toLowerCase()));

  const toggleUser = (id) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleImageChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setGroupImageFile(f);
    setGroupImagePreview(URL.createObjectURL(f));
  };

  const handleCreate = async () => {
    if (!name.trim()) return toast.error("Group name is required");
    if (selected.length < 1) return toast.error("Add at least 1 member");
    setCreating(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("description", description);
      formData.append("members", JSON.stringify(selected));
      if (groupImageFile) formData.append("groupImage", groupImageFile);
      await api.post("/groups", formData, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Group created!");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create group");
    } finally { setCreating(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-sm rounded-2xl overflow-hidden" style={{ background: "var(--bg2)", border: "1px solid var(--border2)", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
        <div className="flex items-center justify-between px-4 py-3 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
          <h3 className="font-semibold" style={{ color: "var(--text)" }}>New Group</h3>
          <button onClick={onClose} className="icon-btn">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-3">
          {/* Group image */}
          <div className="flex justify-center">
            <div className="relative">
              <button onClick={() => fileRef.current?.click()}
                className="w-16 h-16 rounded-full flex items-center justify-center overflow-hidden"
                style={{ background: groupImagePreview ? "transparent" : "var(--bg4)", border: "2px dashed var(--border2)" }}>
                {groupImagePreview
                  ? <img src={groupImagePreview} alt="" className="w-full h-full object-cover rounded-full" />
                  : <svg viewBox="0 0 24 24" className="w-8 h-8" fill="var(--text3)"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" /></svg>}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </div>
          </div>

          <input value={name} onChange={e => setName(e.target.value)} placeholder="Group name *"
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: "var(--bg4)", border: "1px solid var(--border)", color: "var(--text)" }} />
          <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Description (optional)"
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: "var(--bg4)", border: "1px solid var(--border)", color: "var(--text)" }} />

          {/* Selected chips */}
          {selected.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selected.map(id => {
                const u = users.find(u => u._id === id);
                return (
                  <span key={id} onClick={() => toggleUser(id)}
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded-full cursor-pointer"
                    style={{ background: "rgba(0,200,154,0.15)", color: "var(--accent)" }}>
                    {u?.username}
                    <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg>
                  </span>
                );
              })}
            </div>
          )}

          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search members…"
            className="w-full px-3 py-2 rounded-xl text-sm outline-none"
            style={{ background: "var(--bg4)", border: "1px solid var(--border)", color: "var(--text)" }} />

          <div className="space-y-1" style={{ maxHeight: 200, overflowY: "auto" }}>
            {filtered.map(u => (
              <div key={u._id} className="flex items-center gap-3 p-2 rounded-xl cursor-pointer hover:bg-white/5"
                onClick={() => toggleUser(u._id)}>
                <Avatar user={u} size={32} />
                <span className="flex-1 text-sm" style={{ color: "var(--text)" }}>{u.username}</span>
                <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                  style={{ borderColor: selected.includes(u._id) ? "var(--accent)" : "var(--border2)", background: selected.includes(u._id) ? "var(--accent)" : "transparent" }}>
                  {selected.includes(u._id) && <svg viewBox="0 0 24 24" className="w-3 h-3" fill="#000"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 pb-4 flex-shrink-0">
          <button onClick={handleCreate} disabled={creating}
            className="w-full py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--accent)", color: "#000", opacity: creating ? 0.6 : 1 }}>
            {creating ? "Creating…" : `Create Group${selected.length > 0 ? ` (${selected.length + 1})` : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateGroup;
