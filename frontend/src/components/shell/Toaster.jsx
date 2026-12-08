import Icon from "../ui/Icon"
import { useDashboard } from "../../context/dashboard"

const ICON = { success: "checkCircle", error: "alert", info: "sparkles" }

function Toaster() {
  const { toasts, dismissToast } = useDashboard()

  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
          <Icon name={ICON[toast.tone] ?? "sparkles"} />
          <div style={{ flex: 1 }}>
            <div className="toast__title">{toast.title}</div>
            {toast.body ? <div>{toast.body}</div> : null}
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--icon btn--sm"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss"
          >
            <Icon name="close" />
          </button>
        </div>
      ))}
    </div>
  )
}

export default Toaster
