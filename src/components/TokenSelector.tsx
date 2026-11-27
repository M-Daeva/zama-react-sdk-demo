import type { TokenOption } from "../types";
import { shortAddress } from "../format";
import { SEPOLIA_EXPLORER_URL } from "../config";

interface Props {
  tokens: TokenOption[];
  selected: TokenOption | null;
  isLoading: boolean;
  error: Error | null;
  onSelect: (erc20Address: string) => void;
}

/** Dropdown of every registered token pair on Sepolia, fetched from the on-chain registry. */
export function TokenSelector({
  tokens,
  selected,
  isLoading,
  error,
  onSelect,
}: Props) {
  return (
    <div className="card">
      <h2>Token</h2>
      {isLoading && tokens.length === 0 && <p className="dim">Loading tokens from registry…</p>}
      {error && tokens.length === 0 && (
        <p className="error-message">
          Could not load tokens from the Sepolia wrappers registry.
        </p>
      )}
      {!isLoading && !error && tokens.length === 0 && (
        <p className="dim">No confidential tokens registered on Sepolia.</p>
      )}
      {tokens.length > 0 && (
        <>
          <select
            className="select"
            value={selected?.erc20Address ?? ""}
            onChange={(e) => onSelect(e.target.value)}
          >
            {tokens.map((t) => (
              <option key={t.erc20Address} value={t.erc20Address}>
                {t.symbol} → {t.confidentialSymbol}
              </option>
            ))}
          </select>
          {selected && (
            <div className="token-meta">
              <p className="dim">{selected.name}</p>
              <p className="mono small">
                <a
                  href={`${SEPOLIA_EXPLORER_URL}/address/${selected.erc20Address}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {shortAddress(selected.erc20Address, 8)}
                </a>
                {" → "}
                <a
                  href={`${SEPOLIA_EXPLORER_URL}/address/${selected.confidentialAddress}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {shortAddress(selected.confidentialAddress, 8)}
                </a>
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
