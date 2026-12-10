import styles from "./Pagination.module.css";

interface Props {
  page: number;
  total: number;
  limit: number;
  disabled?: boolean;
  onChange: (page: number) => void;
}

function pageList(page: number, last: number): (number | null)[] {
  const wanted = new Set([1, last, page - 1, page, page + 1]);
  const list: (number | null)[] = [];
  let prev = 0;
  for (const n of [...wanted].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b)) {
    if (n - prev > 1) list.push(null);
    list.push(n);
    prev = n;
  }
  return list;
}

export default function Pagination({ page, total, limit, disabled, onChange }: Props) {
  if (total === 0) return null;
  const last = Math.max(1, Math.ceil(total / limit));
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <nav className={styles.wrap} aria-label="Pagination">
      <span className="muted">
        Showing {from}&ndash;{to} of {total}
      </span>
      <div className={styles.pages}>
        <button type="button" className="btn btn-sm" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
          Prev
        </button>
        {pageList(page, last).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className={styles.gap} aria-hidden="true">
              &hellip;
            </span>
          ) : (
            <button
              key={n}
              type="button"
              className={`btn btn-sm ${n === page ? styles.current : ""}`}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n}`}
              disabled={disabled}
              onClick={() => onChange(n)}
            >
              {n}
            </button>
          ),
        )}
        <button type="button" className="btn btn-sm" disabled={disabled || page >= last} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </nav>
  );
}
