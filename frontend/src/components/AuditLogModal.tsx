import { useEffect, useState } from "react";
import { AuditLog, STATUS_LABELS } from "@/services/types";
import { api } from "@/services/api";

interface Props {
  taskId: string;
  taskTitle: string;
  onClose: () => void;
}

export function AuditLogModal({ taskId, taskTitle, onClose }: Props) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAuditLogs(taskId).then((data) => {
      setLogs(data);
      setLoading(false);
    });
  }, [taskId]);

  // Close on Escape key
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function formatLogEntry(log: AuditLog): string {
    const time = new Date(log.timestamp).toLocaleString();
    if (log.fromStatus === null) {
      return `Task created with status "${STATUS_LABELS[log.toStatus]}" at ${time}`;
    }
    return `"${log.actor}" changed status from "${STATUS_LABELS[log.fromStatus]}" to "${STATUS_LABELS[log.toStatus]}" at ${time}`;
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📋 Audit Log</h2>
          <button onClick={onClose} className="modal-close" id="close-audit-modal">
            ✕
          </button>
        </div>
        <p className="modal-subtitle">History for: <strong>{taskTitle}</strong></p>

        {loading && (
          <div className="modal-loading">
            <span className="spinner spinner-lg"></span>
            <p>Loading audit trail...</p>
          </div>
        )}

        {!loading && logs.length === 0 && (
          <div className="modal-empty">
            <p>No audit history found.</p>
          </div>
        )}

        {!loading && logs.length > 0 && (
          <div className="audit-timeline">
            {logs.map((log, index) => (
              <div key={log.id} className="timeline-item" id={`audit-log-${log.id}`}>
                <div className="timeline-dot-wrapper">
                  <div className={`timeline-dot status-dot-${log.toStatus}`}></div>
                  {index < logs.length - 1 && <div className="timeline-line"></div>}
                </div>
                <div className="timeline-content">
                  <p className="timeline-text">{formatLogEntry(log)}</p>
                  <div className="timeline-badges">
                    {log.fromStatus && (
                      <span className={`mini-badge status-${log.fromStatus}`}>
                        {STATUS_LABELS[log.fromStatus]}
                      </span>
                    )}
                    {log.fromStatus && <span className="arrow">→</span>}
                    <span className={`mini-badge status-${log.toStatus}`}>
                      {STATUS_LABELS[log.toStatus]}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
