import { useCallback, useMemo, useState } from "react";
import type { TokenWrapperPairWithMetadata } from "@zama-fhe/sdk";
import { useListPairs } from "@zama-fhe/react-sdk";
import { useAccount } from "wagmi";
import { sepolia } from "wagmi/chains";
import "./App.css";
import { BalancePanels } from "./components/BalancePanels";
import { ConnectButton } from "./components/ConnectButton";
import { MintCard } from "./components/MintCard";
import { NetworkWarning } from "./components/NetworkWarning";
import { ShieldForm } from "./components/ShieldForm";
import { TokenSelector } from "./components/TokenSelector";
import { TransferForm } from "./components/TransferForm";
import { TxHistory } from "./components/TxHistory";
import { UnshieldForm } from "./components/UnshieldForm";
import type { TokenOption, TxRecord } from "./types";

function App() {
  const { isConnected, chainId } = useAccount();
  // Actions are only safe on Sepolia: on any other network the token
  // addresses belong to unrelated contracts and transactions would revert.
  const wrongNetwork =
    isConnected && chainId !== undefined && chainId !== sepolia.id;
  const [tokenKey, setTokenKey] = useState("");
  const [txs, setTxs] = useState<TxRecord[]>([]);

  // All registered token pairs on Sepolia, straight from the on-chain
  // ConfidentialTokenWrappersRegistry (metadata: names, symbols, decimals).
  const pairs = useListPairs({ pageSize: 100, metadata: true });

  const tokens: TokenOption[] = useMemo(() => {
    if (!pairs.data) return [];
    return pairs.data.items
      .filter(
        (p): p is TokenWrapperPairWithMetadata =>
          "underlying" in p && p.isValid,
      )
      .map((p) => ({
        erc20Address: p.tokenAddress,
        confidentialAddress: p.confidentialTokenAddress,
        symbol: p.underlying.symbol,
        confidentialSymbol: p.confidential.symbol,
        name: p.underlying.name,
        decimals: p.underlying.decimals,
      }));
  }, [pairs.data]);

  // Selected token = the user's pick, or the first registered token until
  // the user picks one (no state-sync effect needed).
  const selectedToken =
    tokens.find((t) => t.erc20Address === tokenKey) ?? tokens[0] ?? null;

  const onTx = useCallback((hash: string, label: string) => {
    setTxs((prev) => {
      if (prev.some((t) => t.hash === hash)) return prev;
      return [{ hash, label, timestamp: Date.now() }, ...prev].slice(0, 100);
    });
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path
                d="M12 2 5 5v6c0 5 3.4 8.6 7 10 3.6-1.4 7-5 7-10V5l-7-3Zm-3 10a3 3 0 0 1 6 0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <h1>Confidential Token Dashboard</h1>
            <p className="subtitle">Sepolia · fhEVM · Zama SDK</p>
          </div>
        </div>
        <ConnectButton />
      </header>

      {wrongNetwork && <NetworkWarning />}

      <main className="layout">
        <aside className="sidebar">
          <TokenSelector
            tokens={tokens}
            selected={selectedToken}
            isLoading={pairs.isLoading}
            error={pairs.error}
            onSelect={setTokenKey}
          />

          {!isConnected && (
            <div className="card notice">
              <p className="dim small">
                Connect a wallet to read balances and shield, transfer, or
                unshield tokens.
              </p>
            </div>
          )}

          {wrongNetwork && (
            <div className="card notice">
              <p className="dim small">
                Switch your wallet to {sepolia.name} to use the dashboard —
                actions are disabled on other networks.
              </p>
            </div>
          )}

          {isConnected && !wrongNetwork && selectedToken && (
            <>
              <MintCard token={selectedToken} onTx={onTx} />
              <ShieldForm token={selectedToken} onTx={onTx} />
              <TransferForm token={selectedToken} onTx={onTx} />
              <UnshieldForm token={selectedToken} onTx={onTx} />
            </>
          )}
        </aside>

        <section className="content">
          {isConnected && !wrongNetwork && selectedToken ? (
            <>
              <BalancePanels token={selectedToken} />
              <TxHistory txs={txs} onClear={() => setTxs([])} />
            </>
          ) : (
            <div className="card empty-state">
              <h2>
                {wrongNetwork
                  ? `Switch your wallet to ${sepolia.name}`
                  : selectedToken
                    ? "Connect your wallet to get started"
                    : "Loading tokens…"}
              </h2>
              <p className="dim">
                Shield public ERC-20 tokens into their encrypted form, transfer
                them privately, and unshield them back — all on {sepolia.name}.
              </p>
            </div>
          )}
        </section>
      </main>

      <footer className="app-footer">
        <p className="dim small">
          Amounts of shielded transfers are FHE-encrypted on-chain. Built with{" "}
          <a
            href="https://docs.zama.org/protocol"
            target="_blank"
            rel="noreferrer"
          >
            Zama Protocol
          </a>{" "}
          — transactions on{" "}
          <a
            href="https://sepolia.etherscan.io"
            target="_blank"
            rel="noreferrer"
          >
            Sepolia
          </a>
        </p>
      </footer>
    </div>
  );
}

export default App;
