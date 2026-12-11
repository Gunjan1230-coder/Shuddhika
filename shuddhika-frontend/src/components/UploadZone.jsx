import { useRef, useState } from "react";
import { UploadCloud, X, RefreshCw, ScanSearch, FileImage, Loader2 } from "lucide-react";
import { formatBytes } from "../utils/helpers";

/**
 * Drag & drop / click-to-browse uploader with preview.
 * Pure UI – it only reports the chosen file upward. The actual API call
 * happens in App.jsx -> services/api.js (predictOnion).
 */
export default function UploadZone({ file, previewUrl, loading, onSelect, onRemove, onAnalyse }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const pick = (f) => f && onSelect(f);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (loading) return;
    pick(e.dataTransfer.files?.[0]);
  };

  const openPicker = () => !loading && inputRef.current?.click();

  return (
    <div className="card upload-card">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = ""; // allow re-selecting the same file
        }}
      />

      {!file ? (
        <div
          className={`dropzone ${dragging ? "dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={openPicker}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && openPicker()}
        >
          <div className="drop-icon">
            <UploadCloud size={38} />
          </div>
          <h3>Drag &amp; drop an onion image</h3>
          <p>or click to browse from your device</p>
          <div className="chips">
            <span className="chip">JPG</span>
            <span className="chip">JPEG</span>
            <span className="chip">PNG</span>
            <span className="chip chip-soft">up to 10 MB</span>
          </div>
        </div>
      ) : (
        <div className="preview">
          <div
            className={`preview-img ${dragging ? "dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <img src={previewUrl} alt="Uploaded onion preview" />
            {loading && (
              <div className="scan-overlay">
                <div className="scan-line" />
                <div className="scan-label">
                  <Loader2 size={18} className="spin" /> Analysing…
                </div>
              </div>
            )}
          </div>

          <div className="file-meta">
            <FileImage size={18} />
            <div>
              <strong title={file.name}>{file.name}</strong>
              <span>{formatBytes(file.size)}</span>
            </div>
          </div>

          <div className="btn-row">
            <button className="btn btn-primary btn-lg" onClick={onAnalyse} disabled={loading}>
              {loading ? <Loader2 size={19} className="spin" /> : <ScanSearch size={19} />}
              {loading ? "Analysing…" : "Analyse Onion"}
            </button>
            <button className="btn btn-ghost" onClick={openPicker} disabled={loading}>
              <RefreshCw size={17} /> Replace
            </button>
            <button className="btn btn-ghost btn-danger" onClick={onRemove} disabled={loading}>
              <X size={17} /> Remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
