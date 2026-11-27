import { NoCiphertextError } from "@zama-fhe/sdk";
import {
  useConfidentialBalance,
  useGrantPermit,
  useHasPermit,
} from "@zama-fhe/react-sdk";
import { useAccount, useReadContract } from "wagmi";
import { erc20Abi } from "viem";
import type { TokenOption } from "../types";
import { formatAmount, shortAddress } from "../format";
import { SEPOLIA_EXPLORER_URL } from "../config";
import { ErrorMessage } from "./ErrorMessage";

const EXPLORER = SEPOLIA_EXPLORER_URL;

/**
 * Two windows: the public (default) ERC-20 balance and the encrypted
 * (shielded) balance of the selected token for the connected account.
 */
export function BalancePanels({ token }: { token: TokenOption }) {
  const { address } = useAccount();

  // ---- Public (default) balance: plain ERC-20 read -----------------------
  const publicBalance = useReadContract({
    address: token.erc20Address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 10_000 },
  });

  // ---- Shielded balance: FHE decrypt, gated behind a permit ----------------
  // The first decrypt requires an EIP-712 wallet signature; we gate the read
  // behind an explicit user action so a popup never fires on page render.
  const { data: hasPermit, isLoading: permitLoading } = useHasPermit({
    contractAddresses: [token.confidentialAddress],
  });
  const confidential = useConfidentialBalance(
    { address: token.confidentialAddress, account: address },
    { enabled: !!hasPermit, refetchInterval: 15_000 },
  );
  const grantPermit = useGrantPermit();

  const noCiphertext = confidential.error instanceof NoCiphertextError;
  const confidentialError =
    confidential.error && !noCiphertext ? confidential.error : null;

  return (
    <div className="balances-grid">
      {/* Default (public) balance window */}
      <section className="card balance-card">
        <div className="balance-head">
          <h2>Default balance</h2>
          <span className="badge badge-public">Public</span>
        </div>
        <div className="balance-value">
          {publicBalance.isLoading ? (
            <span className="dim">Loading…</span>
          ) : publicBalance.isError ? (
            <span className="dim">Unavailable</span>
          ) : (
            <>
              <span className="balance-amount">
                {formatAmount(publicBalance.data, token.decimals)}
              </span>
              <span className="balance-symbol">{token.symbol}</span>
            </>
          )}
        </div>
        <p className="dim small">
          {token.name} ·{" "}
          <a
            className="mono"
            href={`${EXPLORER}/address/${token.erc20Address}`}
            target="_blank"
            rel="noreferrer"
          >
            {shortAddress(token.erc20Address, 8)}
          </a>
        </p>
        <ErrorMessage error={publicBalance.error} />
      </section>

      {/* Shielded (confidential) balance window */}
      <section className="card balance-card">
        <div className="balance-head">
          <h2>Shielded balance</h2>
          <span className="badge badge-confidential">Encrypted</span>
        </div>

        {!hasPermit && (
          <div className="permit-box">
            <p className="dim small">
              Decrypting the shielded balance requires a one-time signature in
              your wallet (an FHE decryption permit).
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={grantPermit.isPending}
              onClick={() => grantPermit.mutate([token.confidentialAddress])}
            >
              {grantPermit.isPending
                ? "Waiting for signature…"
                : "Decrypt balance"}
            </button>
            <ErrorMessage error={grantPermit.error} />
          </div>
        )}

        {hasPermit && (
          <>
            <div className="balance-value">
              {confidential.isLoading || permitLoading ? (
                <span className="dim">Decrypting…</span>
              ) : noCiphertext ? (
                <span className="dim">No shielded balance yet</span>
              ) : confidentialError ? (
                <span className="dim">Unavailable</span>
              ) : (
                <>
                  <span className="balance-amount">
                    {formatAmount(confidential.data, token.decimals)}
                  </span>
                  <span className="balance-symbol">
                    {token.confidentialSymbol}
                  </span>
                </>
              )}
            </div>
            <p className="dim small">
              {token.name} (confidential) ·{" "}
              <a
                className="mono"
                href={`${EXPLORER}/address/${token.confidentialAddress}`}
                target="_blank"
                rel="noreferrer"
              >
                {shortAddress(token.confidentialAddress, 8)}
              </a>
            </p>
            <ErrorMessage error={confidentialError} />
          </>
        )}
      </section>
    </div>
  );
}
