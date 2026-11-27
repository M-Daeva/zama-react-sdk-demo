import { useState, type FormEvent } from "react";
import { useConfidentialTransfer } from "@zama-fhe/react-sdk";
import { useAccount } from "wagmi";
import { isAddress, type Address } from "viem";
import type { OnTx, TokenOption } from "../types";
import { parseAmount } from "../format";
import { ErrorMessage } from "./ErrorMessage";

interface Props {
  token: TokenOption;
  onTx: OnTx;
}

/** Transfer: send encrypted tokens to another address. */
export function TransferForm({ token, onTx }: Props) {
  const { isConnected } = useAccount();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");

  const transfer = useConfidentialTransfer({
    address: token.confidentialAddress,
    optimistic: true,
  });

  const parsed = parseAmount(amount, token.decimals);
  const invalidAmount =
    amount.trim() !== "" && (parsed === null || parsed <= 0n);
  const invalidTo = to.trim() !== "" && !isAddress(to.trim());

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!parsed || parsed <= 0n || !isAddress(to.trim())) return;
    await transfer.mutateAsync({
      to: to.trim() as Address,
      amount: parsed,
      onTransferSubmitted: (hash) =>
        onTx(hash, `Transfer ${token.confidentialSymbol}`),
    });
    setTo("");
    setAmount("");
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Transfer privately</h2>
      <p className="dim small">
        Send encrypted {token.confidentialSymbol}. Only you and the recipient
        can see the amount.
      </p>

      <label className="field">
        <span>Recipient address</span>
        <input
          type="text"
          placeholder="0x…"
          spellCheck={false}
          value={to}
          onChange={(e) => setTo(e.target.value)}
          disabled={!isConnected || transfer.isPending}
        />
      </label>
      {invalidTo && <p className="error-message">Enter a valid address.</p>}

      <label className="field">
        <span>Amount ({token.confidentialSymbol})</span>
        <input
          type="text"
          inputMode="decimal"
          placeholder="0.0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={!isConnected || transfer.isPending}
        />
      </label>
      {invalidAmount && <p className="error-message">Enter a valid amount.</p>}

      <button
        type="submit"
        className="btn btn-primary btn-block"
        disabled={
          !isConnected ||
          !parsed ||
          parsed <= 0n ||
          !isAddress(to.trim()) ||
          transfer.isPending
        }
      >
        {transfer.isPending ? "Sending…" : "Transfer"}
      </button>
      <ErrorMessage error={transfer.error} />
    </form>
  );
}
