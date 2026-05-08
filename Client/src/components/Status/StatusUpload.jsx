import React, { useState, useRef } from "react";
import api from "../../utils/api";
import toast from "react-hot-toast";

const BG_COLORS = ["#128C7E","#075E54","#25D366","#1DA1F2","#FF5722","#9C27B0","#E91E63","#FF9800"];

const StatusUpload = ({ onClose, onUploaded }) => {
  const [type, setType] = useState("image"); // image | video | text
  const [textContent, setTextContent] = useState("");
  const [caption, setCaption] = useState("");
  const [bgColor, setBgColor] = useState(BG_COLORS[0]);
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) { toast.error("File too large"); return; }
    setFile(f);
    setType(f.type.startsWith("video") ? "video" : "image");
    setPreview(URL.createObjectURL(f));
  };

  const handleUpload = async () => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("type", type);
      if (type === "text") {
        if (!textContent.trim()) return toast.error("Enter some text");
        formData.append("textContent", textContent.trim());
        formData.append("bgColor", bgColor);
        formData.append("caption", caption);
      } else {
        if (!file) return toast.error("Select a file");
        formData.append("media", file);
        formData.append("caption", caption);
      }
      await api.post("/status", formData, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Status posted!");
      onUploaded();
      onClose();
    } catch { toast.error("Failed to post status"); } finally { setUploading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full sm:w-96 rounded-t-2xl sm:rounded-2xl overflow-hidden"
        style={{ background: "var(--bg2)", border: "1px solid var(--border2)" }}>
        <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <h3 className="font-semibold" style={{ color: "var(--text)" }}>Add Status</h3>
          <button onClick={onClose} className="icon-btn">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>

        {/* Type tabs */}
        <div className="flex gap-1 px-4 pt-3">
          {["image", "video", "text"].map(t => (
            <button key={t} onClick={() => setType(t)}
              className="flex-1 py-1.5 rounded-lg text-xs font-medium capitalize"
              style={{ background: type === t ? "rgba(0,200,154,0.12)" : "transparent", color: type === t ? "var(--accent)" : "var(--text3)" }}>
              {t}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-3">
          {type === "text" ? (
            <>
              <div className="rounded-xl p-4 flex items-center justify-center" style={{ background: bgColor, minHeight: 120 }}>
                <textarea value={textContent} onChange={e => setTextContent(e.target.value)}
                  placeholder="Type your status…"
                  className="bg-transparent text-white text-center text-lg font-semibold resize-none outline-none w-full"
                  rows={3} style={{ caretColor: "#fff" }} />
              </div>
              <div className="flex gap-2 flex-wrap">
                {BG_COLORS.map(c => (
                  <button key={c} onClick={() => setBgColor(c)}
                    className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                    style={{ background: c, border: bgColor === c ? "2px solid #fff" : "2px solid transparent" }} />
                ))}
              </div>
            </>
          ) : (
            <>
              {preview ? (
                <div className="relative rounded-xl overflow-hidden" style={{ maxHeight: 240 }}>
                  {type === "video"
                    ? <video src={preview} className="w-full object-contain rounded-xl" style={{ maxHeight: 240 }} />
                    : <img src={preview} alt="preview" className="w-full object-contain rounded-xl" style={{ maxHeight: 240 }} />}
                  <button onClick={() => { setPreview(null); setFile(null); }}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ background: "rgba(0,0,0,0.6)" }}>
                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="currentColor">
                      <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                    </svg>
                  </button>
                </div>
              ) : (
                <button onClick={() => fileRef.current?.click()}
                  className="w-full rounded-xl flex flex-col items-center justify-center gap-2 py-10"
                  style={{ border: "2px dashed var(--border2)", color: "var(--text3)" }}>
                  <svg viewBox="0 0 24 24" className="w-8 h-8" fill="currentColor">
                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
                  </svg>
                  <span className="text-sm">Tap to select {type}</span>
                </button>
              )}
              <input ref={fileRef} type="file" className="hidden"
                accept={type === "video" ? "video/*" : "image/*"} onChange={handleFile} />
            </>
          )}

          <input value={caption} onChange={e => setCaption(e.target.value)}
            placeholder="Add a caption…" className="glass-input w-full px-3 py-2 rounded-xl text-sm"
            style={{ background: "var(--bg4)", border: "1px solid var(--border)", color: "var(--text)" }} />

          <button onClick={handleUpload} disabled={uploading}
            className="w-full py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--accent)", color: "#000", opacity: uploading ? 0.6 : 1 }}>
            {uploading ? "Posting…" : "Post Status"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StatusUpload;
