import { useCallback, useEffect, useRef, useState } from "react";
import { predictOnion, ApiError } from "../services/api";
import { validateImage, makeThumbnail, loadHistory, saveHistory } from "../utils/helpers";

/**
 * Holds the whole "upload -> analyse -> results" flow.
 * status: "idle" | "loading" | "success" | "error"
 */
export default function useAnalysis() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState(loadHistory);
  const urlRef = useRef(null);

  // Free the object URL when it changes / on unmount
  useEffect(() => () => urlRef.current && URL.revokeObjectURL(urlRef.current), []);

  const setPreview = (f) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = f ? URL.createObjectURL(f) : null;
    setPreviewUrl(urlRef.current);
  };

  const selectFile = useCallback((f) => {
    const problem = validateImage(f);
    if (problem) {
      setError({ title: "Invalid image", message: problem });
      return;
    }
    setError(null);
    setResult(null);
    setStatus("idle");
    setFile(f);
    setPreview(f);
  }, []);

  const removeFile = useCallback(() => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setStatus("idle");
    setError(null);
  }, []);

  const analyse = useCallback(async () => {
    if (!file) return;
    setError(null);
    setStatus("loading");
    try {
      // INTEGRATION POINT: this is the only place the frontend calls the Flask prediction API.
      const data = await predictOnion(file);
      setResult(data);
      setStatus("success");

      const thumb = await makeThumbnail(file);
      setHistory((prev) => {
        const next = [
          {
            id: `${Date.now()}`,
            at: data.analysedAt,
            fileName: file.name,
            thumb,
            model1: data.model1.available ? data.model1.predictedClass : null,
            model2: data.model2.available ? data.model2.predictedClass : null,
            combined: data.combined?.prediction ?? null,
          },
          ...prev,
        ];
        saveHistory(next);
        return next;
      });
    } catch (err) {
      const titles = {
        network: "Can't reach the server",
        timeout: "Request timed out",
        invalid: "Image rejected",
        server: "Backend error",
        response: "Unexpected response",
      };
      const kind = err instanceof ApiError ? err.kind : "response";
      setError({
        title: titles[kind] || "Something went wrong",
        message: err.message || "An unexpected error occurred.",
      });
      setStatus("error");
    }
  }, [file]);

  /** Back to an empty uploader for a new image. */
  const reset = useCallback(() => removeFile(), [removeFile]);

  const clearHistory = useCallback(() => {
    saveHistory([]);
    setHistory([]);
  }, []);

  return {
    file,
    previewUrl,
    status,
    result,
    error,
    history,
    selectFile,
    removeFile,
    analyse,
    reset,
    clearHistory,
    clearError: () => setError(null),
  };
}
