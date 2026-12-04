import { Mail02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { api } from "../api/client";
import type { AppNotification } from "../api/types";
import { useReporterId } from "../hooks/useReporterId";
import styles from "./Notifications.module.css";

const POLL_MS = 30_000;

function ago(value: string): string {
  const minutes = Math.max(
    0,
    Math.round((Date.now() - new Date(value).getTime()) / 60000),
  );
  if (minutes < 1) return "жаңа ғана";
  if (minutes < 60) return `${minutes} мин бұрын`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} сағ бұрын`;
  return `${Math.round(hours / 24)} күн бұрын`;
}

export default function Notifications({
  buttonClass,
}: {
  buttonClass: string;
}) {
  const reporterId = useReporterId();
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(
    null,
  );

  const load = useCallback(async () => {
    try {
      setItems(await api.notifications(reporterId));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [reporterId]);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!root.current?.contains(target) && !panel.current?.contains(target))
        setOpen(false);
    };
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = items?.filter((item) => !item.is_read).length ?? 0;

  const toggle = () => {
    const next = !open;
    if (next && root.current) {
      const rect = root.current.getBoundingClientRect();
      setAnchor({
        top: rect.bottom + 22,
        right: Math.max(10, window.innerWidth - rect.right - 52),
      });
    }
    setOpen(next);
    if (next) {
      load();
      if (unread > 0) api.readNotifications(reporterId).catch(() => undefined);
    } else if (unread > 0) {
      setItems(
        (current) =>
          current?.map((item) => ({ ...item, is_read: true })) ?? null,
      );
    }
  };

  const go = (item: AppNotification) => {
    setOpen(false);
    setItems(
      (current) =>
        current?.map((entry) => ({ ...entry, is_read: true })) ?? null,
    );
    navigate(`/my/${item.issue_id}`);
  };

  return (
    <div className={styles.root} ref={root}>
      <button
        className={buttonClass}
        type="button"
        aria-label={unread ? `Хабарламалар, ${unread} жаңа` : "Хабарламалар"}
        aria-expanded={open}
        onClick={toggle}
      >
        <HugeiconsIcon icon={Mail02Icon} size={18} strokeWidth={1.8} />
        {unread > 0 && (
          <span className={styles.count}><span className="num">{unread > 9 ? "9+" : unread}</span></span>
        )}
      </button>

      {open &&
        createPortal(
          <div
            ref={panel}
            className={styles.panel}
            role="dialog"
            aria-label="Хабарламалар"
            style={
              anchor
                ? ({
                    "--top": `${anchor.top}px`,
                    "--right": `${anchor.right}px`,
                  } as CSSProperties)
                : undefined
            }
          >
            <h2 className={styles.title}>Хабарламалар</h2>
            {items === null ? (
              <p className={styles.state}>
                {failed ? "Жүктеу мүмкін болмады" : "Жүктелуде…"}
              </p>
            ) : items.length === 0 ? (
              <p className={styles.state}>
                Әзірге хабарлама жоқ. Шағымыңыздың күйі өзгергенде осында
                келеді.
              </p>
            ) : (
              <ul className={styles.list}>
                {items.slice(0, 20).map((item) => (
                  <li key={item.id}>
                    <button
                      className={`${styles.item} ${item.is_read ? "" : styles.unread}`}
                      type="button"
                      onClick={() => go(item)}
                    >
                      <span className={styles.message}>{item.message}</span>
                      <span className={styles.time}>
                        {ago(item.created_at)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
