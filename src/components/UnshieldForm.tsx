import { useState, type FormEvent } from "react";
import { useUnshield } from "@zama-fhe/react-sdk";
import { useAccount } from "wagmi";
import type { OnTx, TokenOption } from "../types";
import { parseAmount } from "../format";
import { ErrorMessage } from "./ErrorMessage";

interface Props {
  token: TokenOption;
  onTx: OnTx;
}

/** Unshield: convert encrypted tokens back into public ERC-20. */
export function UnshieldForm({ token, onTx }: Props) {
  const { isConnected } = useAccount();
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("");

  const unshield = useUnshield(token.confidentialAddress);

  const parsed = parseAmount(amount, token.decimals);
  const invalid = amount.trim() !== "" && (parsed === null || parsed <= 0n);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!parsed || parsed <= 0n) return;
    // Unshielding is a two-step on-chain process (unwrap request →
    // public decryption proof → finalize). The SDK orchestrates it and
    // reports progress through these callbacks.
    await unshield.mutateAsync({
      amount: parsed,
      onUnwrapSubmitted: (hash) => {
        setStatus("Unwrap submitted — waiting for decryption proof…");
        onTx(hash, `Unshield ${token.confidentialSymbol} (unwrap)`);
      },
      onFinalizing: () => setStatus("Finalizing on-chain…"),
      onFinalizeSubmitted: (hash) => {
        setStatus("Complete.");
        onTx(hash, `Unshield ${token.confidentialSymbol} (finalize)`);
      },
    });
    setAmount("");
    setStatus("");
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Unshield</h2>
      <p className="dim small">
        Convert encrypted {token.confidentialSymbol} back into public{" "}
        {token.symbol}. This is a two-step on-chain process handled
        automatically by the SDK.
      </p>

      <label className="field">
        <span>Amount ({token.confidentialSymbol})</span>
        <input
          type="text"
          inputMode="decimal"
          placeholder="0.0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={!isConnected || unshield.isPending}
        />
      </label>
      {invalid && <p className="error-message">Enter a valid amount.</p>}

      <button
        type="submit"
        className="btn btn-primary btn-block"
        disabled={
          !isConnected || !parsed || parsed <= 0n || unshield.isPending
        }
      >
        {unshield.isPending ? "Unshielding…" : "Unshield"}
      </button>
      {status && <p className="status-text">{status}</p>}
      <ErrorMessage error={unshield.error} />
    </form>
  );
}
