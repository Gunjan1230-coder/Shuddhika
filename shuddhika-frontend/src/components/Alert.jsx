import { AlertTriangle, CheckCircle2, Info, XCircle, X } from "lucide-react";

const ICONS = { error: XCircle, warning: AlertTriangle, success: CheckCircle2, info: Info };

export default function Alert({ type = "info", title, children, onClose }) {
  const Icon = ICONS[type] || Info;
  return (
    <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>
      <Icon size={20} className="alert-icon" />
      <div className="alert-body">
        {title && <strong>{title}</strong>}
        {children && <p>{children}</p>}
      </div>
      {onClose && (
        <button className="icon-btn" onClick={onClose} aria-label="Dismiss">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
