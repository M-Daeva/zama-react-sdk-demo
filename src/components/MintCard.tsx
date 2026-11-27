import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { invalidateWagmiBalanceQueries } from "@zama-fhe/sdk/query";
import {
  useAccount,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { parseAbi } from "viem";
import type { OnTx, TokenOption } from "../types";
import { ErrorMessage } from "./ErrorMessage";

const mintAbi = parseAbi(["function mint(address to, uint256 amount) returns (bool)"]);

/** Human-readable amount minted per click. */
const MINT_AMOUNT = 100n;

/**
 * Dev-only helper: the "Mock" ERC-20s registered on Sepolia (USDCMock,
 * USDTMock, WETHMock, BRONMock, ZAMAMock, tGBPMock, XAUtMock) all expose an
 * open `mint(address,uint256)` so anyone can obtain testnet tokens. The real
 * tokens (tGBP, steakcUSDC, gtusdcf, LINK) have no mint function, so this
 * card renders nothing for them.
 */
export function MintCard({ token, onTx }: { token: TokenOption; onTx: OnTx }) {
  const { address } = useAccount();
  const queryClient = useQueryClient();
  const { mutate: mint, isPending, error, data: hash } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });

  // Refresh the public balance window as soon as the mint confirms.
  useEffect(() => {
    if (receipt.data) invalidateWagmiBalanceQueries(queryClient);
  }, [receipt.data, queryClient]);

  if (!token.symbol.toLowerCase().includes("mock")) return null;

  const amount = MINT_AMOUNT * 10n ** BigInt(token.decimals);
  const busy = isPending || (hash !== undefined && !receipt.data);

  function handleMint() {
    if (!address || busy) return;
    mint(
      {
        address: token.erc20Address,
        abi: mintAbi,
        functionName: "mint",
        args: [address, amount],
      },
      { onSuccess: (txHash) => onTx(txHash, `Mint ${token.symbol}`) },
    );
  }

  return (
    <div className="card dev-card">
      <h2>Dev tools</h2>
      <p className="dim small">
        {token.symbol} is a testnet mock with an open{" "}
        <code>mint</code> function. Mint {MINT_AMOUNT.toString()}{" "}
        {token.symbol} to your wallet to have tokens to shield.
      </p>
      <button
        type="button"
        className="btn btn-secondary btn-block"
        disabled={busy}
        onClick={handleMint}
      >
        {busy ? "Minting…" : `Mint ${MINT_AMOUNT} ${token.symbol}`}
      </button>
      <ErrorMessage error={error} />
    </div>
  );
}
