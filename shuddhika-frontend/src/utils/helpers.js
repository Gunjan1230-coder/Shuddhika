export const ACCEPTED_TYPES = ["image/jpeg", "image/png"];
export const MAX_SIZE_MB = 10;

/** Returns an error string, or null if the file is acceptable. */
export function validateImage(file) {
  if (!file) return "No file selected.";
  const okType = ACCEPTED_TYPES.includes(file.type) || /\.(jpe?g|png)$/i.test(file.name);
  if (!okType) return "Unsupported file type. Please upload a JPG, JPEG or PNG image.";
  if (file.size === 0) return "This file is empty. Please choose another image.";
  if (file.size > MAX_SIZE_MB * 1024 * 1024) return `Image is too large. Maximum size is ${MAX_SIZE_MB} MB.`;
  return null;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/** Replace underscores so "Extra_Class" reads as "Extra Class". */
export function prettyLabel(label) {
  return String(label ?? "").replace(/_/g, " ");
}

/** Small JPEG thumbnail (data URL) for the history list. */
export function makeThumbnail(file, size = 120) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = size / Math.max(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/* ---- Prediction history (stored only in this browser) ---- */
const HISTORY_KEY = "shuddhika.history.v1";

export function loadHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    /* storage full / disabled – history is optional */
  }
}

/** Download the current result as a JSON report. */
export function downloadJson(filename, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
