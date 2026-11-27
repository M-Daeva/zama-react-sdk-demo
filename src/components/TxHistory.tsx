import type { TxRecord } from "../types";
import { SEPOLIA_EXPLORER_URL } from "../config";

interface Props {
  txs: TxRecord[];
  onClear: () => void;
}

/** List of submitted transactions, each linking to the Sepolia explorer. */
export function TxHistory({ txs, onClear }: Props) {
  return (
    <section className="card">
      <div className="balance-head">
        <h2>Transactions</h2>
        {txs.length > 0 && (
          <button type="button" className="btn btn-ghost small" onClick={onClear}>
            Clear
          </button>
        )}
      </div>
      {txs.length === 0 ? (
        <p className="dim small">
          No transactions yet. Shield, transfer, or unshield to see them here.
        </p>
      ) : (
        <ul className="tx-list">
          {txs.map((tx) => (
            <li key={tx.hash + tx.timestamp} className="tx-item">
              <a
                href={`${SEPOLIA_EXPLORER_URL}/tx/${tx.hash}`}
                target="_blank"
                rel="noreferrer"
                className="tx-link mono"
                title={tx.hash}
              >
                {`${tx.hash.slice(0, 10)}…${tx.hash.slice(-8)}`}
              </a>
              <span className="tx-label">{tx.label}</span>
              <time className="tx-time dim">
                {new Date(tx.timestamp).toLocaleTimeString()}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
