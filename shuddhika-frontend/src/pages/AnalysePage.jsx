import UploadZone from "../components/UploadZone";
import LoadingPanel from "../components/LoadingPanel";
import ResultsView from "../components/ResultsView";
import Alert from "../components/Alert";
import { ImagePlus, Sun, Focus, Ruler } from "lucide-react";

export default function AnalysePage({ analysis }) {
  const { file, previewUrl, status, result, error, selectFile, removeFile, analyse, reset, clearError } = analysis;

  // Results dashboard
  if (status === "success" && result) {
    return <ResultsView result={result} previewUrl={previewUrl} fileName={file?.name} onReset={reset} />;
  }

  return (
    <div className="analyse">
      <div className="page-head">
        <h1>Analyse an onion</h1>
        <p className="muted">Upload a clear photo and Shuddhika will inspect it with two independent AI models.</p>
      </div>

      {error && (
        <Alert type="error" title={error.title} onClose={clearError}>
          {error.message}
        </Alert>
      )}

      <div className="analyse-grid">
        <div>
          {status === "loading" && file ? (
            <div className="loading-wrap">
              <UploadZone file={file} previewUrl={previewUrl} loading onSelect={() => {}} onRemove={() => {}} onAnalyse={() => {}} />
              <LoadingPanel />
            </div>
          ) : (
            <UploadZone
              file={file}
              previewUrl={previewUrl}
              loading={false}
              onSelect={selectFile}
              onRemove={removeFile}
              onAnalyse={analyse}
            />
          )}
        </div>

        <aside className="card tips">
          <h3>
            <ImagePlus size={18} /> Tips for best results
          </h3>
          <ul>
            <li>
              <Sun size={17} /> <span>Use even, natural lighting — avoid harsh shadows.</span>
            </li>
            <li>
              <Focus size={17} /> <span>Keep the onion sharp and in the centre of the frame.</span>
            </li>
            <li>
              <Ruler size={17} /> <span>Use a plain, contrasting background.</span>
            </li>
            <li>
              <ImagePlus size={17} /> <span>Photograph one onion per image.</span>
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
