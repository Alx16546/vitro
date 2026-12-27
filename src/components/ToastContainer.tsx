import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "../stores/uiStore";

export function ToastContainer() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);

  return (
    <div
      style={{
        position: "fixed",
        top: 58,
        right: 18,
        zIndex: 95,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxWidth: 340,
        pointerEvents: "none",
      }}
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const accentColor =
            toast.kind === "error"
              ? "#ff5c7c"
              : toast.kind === "warning"
                ? "#fbbf24"
                : toast.kind === "success"
                  ? "#48f097"
                  : "var(--accent)";
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 42, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 36, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="vitro-surface vitro-panel-solid"
              onClick={() => dismiss(toast.id)}
              style={{
                position: "relative",
                overflow: "hidden",
                padding: "10px 14px 13px",
                cursor: "pointer",
                pointerEvents: "auto",
                borderLeft: `4px solid ${accentColor}`,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700 }}>{toast.title}</div>
              {toast.body && (
                <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>{toast.body}</div>
              )}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 4, ease: "linear" }}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 2.5,
                  transformOrigin: "left",
                  background: accentColor,
                  opacity: 0.78,
                }}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
