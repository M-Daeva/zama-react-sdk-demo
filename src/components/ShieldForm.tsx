import { useState, type FormEvent } from "react";
import { useShield, useUnderlyingAllowance } from "@zama-fhe/react-sdk";
import { useAccount, useReadContract } from "wagmi";
import { erc20Abi } from "viem";
import type { OnTx, TokenOption } from "../types";
import { formatAmount, parseAmount } from "../format";
import { ErrorMessage } from "./ErrorMessage";

interface Props {
  token: TokenOption;
  onTx: OnTx;
}

/** Shield: convert public ERC-20 tokens into their encrypted form. */
export function ShieldForm({ token, onTx }: Props) {
  const { address, isConnected } = useAccount();
  const [amount, setAmount] = useState("");

  const shield = useShield({ address: token.confidentialAddress, optimistic: true });

  const publicBalance = useReadContract({
    address: token.erc20Address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const allowance = useUnderlyingAllowance({
    address: token.confidentialAddress,
    owner: address,
  });

  const parsed = parseAmount(amount, token.decimals);
  const invalid =
    amount.trim() !== "" && (parsed === null || parsed <= 0n);
  const exceedsBalance =
    parsed !== null &&
    publicBalance.data !== undefined &&
    parsed > publicBalance.data;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!parsed || parsed <= 0n) return;
    await shield.mutateAsync({
      amount: parsed,
      onApprovalSubmitted: (hash) => onTx(hash, `Approve ${token.symbol}`),
      onShieldSubmitted: (hash) => onTx(hash, `Shield ${token.symbol}`),
    });
    setAmount("");
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Shield</h2>
      <p className="dim small">
        Convert public {token.symbol} into encrypted{" "}
        {token.confidentialSymbol}. The SDK handles the ERC-20 approval for
        you.
      </p>

      <label className="field">
        <span>
          Amount ({token.symbol})
          <span className="field-hint">
            Balance: {formatAmount(publicBalance.data, token.decimals) || "—"}
          </span>
        </span>
        <div className="amount-row">
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={!isConnected || shield.isPending}
          />
          <button
            type="button"
            className="btn btn-ghost"
            disabled={
              !isConnected ||
              shield.isPending ||
              publicBalance.data === undefined ||
              publicBalance.data === 0n
            }
            onClick={() =>
              setAmount(
                publicBalance.data === undefined
                  ? ""
                  : formatAmount(publicBalance.data, token.decimals),
              )
            }
          >
            MAX
          </button>
        </div>
      </label>
      {invalid && <p className="error-message">Enter a valid amount.</p>}
      {exceedsBalance && (
        <p className="error-message">Amount exceeds your public balance.</p>
      )}

      <button
        type="submit"
        className="btn btn-primary btn-block"
        disabled={
          !isConnected ||
          !parsed ||
          parsed <= 0n ||
          exceedsBalance ||
          shield.isPending
        }
      >
        {shield.isPending ? "Shielding…" : "Shield"}
      </button>
      <p className="dim small">
        Wrapper allowance:{" "}
        {allowance.data !== undefined
          ? formatAmount(allowance.data, token.decimals)
          : "—"}{" "}
        {token.symbol}
      </p>
      <ErrorMessage error={shield.error} />
    </form>
  );
}
