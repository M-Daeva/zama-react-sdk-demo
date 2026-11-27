import { useEffect, useMemo, useRef, useState } from "react";
import {
  useAccount,
  useConnect,
  useConnectors,
  useDisconnect,
  type Connector,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { shortAddress } from "../format";
import { ErrorMessage } from "./ErrorMessage";

/**
 * Connect / disconnect button with a dropdown listing every available wallet
 * (MetaMask connector + all EIP-6963 injected wallets discovered by wagmi).
 */
export function ConnectButton() {
  const { address, isConnected, chain } = useAccount();
  const { mutate: connect, isPending, error, reset } = useConnect();
  const { disconnect } = useDisconnect();
  const connectors = useConnectors();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Deduplicate connectors (a wallet can appear both as its dedicated
  // connector and as a discovered injected provider).
  const unique = useMemo(() => {
    const seen = new Set<string>();
    const out: Connector[] = [];
    for (const c of connectors) {
      const key = `${c.id}:${c.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(c);
    }
    return out;
  }, [connectors]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (isConnected && address) {
    return (
      <div className="connect-area">
        <div className="account-pill" title={address}>
          <span className="account-dot" aria-hidden="true" />
          <span className="account-address">{shortAddress(address, 5)}</span>
        </div>
        <span className="badge badge-network">
          {chain?.name ?? "Unknown network"}
        </span>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => disconnect()}
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="connect-area" ref={rootRef}>
      <div className="connect-menu-wrap">
        <button
          type="button"
          className="btn btn-primary"
          disabled={isPending}
          onClick={() => {
            setOpen((o) => !o);
            reset();
          }}
        >
          {isPending ? "Connecting…" : "Connect Wallet"}
        </button>
        {open && (
          <div className="connect-menu">
            {unique.length === 0 && (
              <p className="connect-empty">
                No wallet found. Install a browser wallet (e.g. MetaMask) and
                reload the page.
              </p>
            )}
            {unique.map((connector) => (
              <button
                key={connector.id + connector.name}
                type="button"
                className="connect-option"
                onClick={() => {
                  // Ask the wallet to switch to Sepolia as part of connect,
                  // so a stale network can't cause confusing reverts later.
                  connect({ connector, chainId: sepolia.id });
                  setOpen(false);
                }}
              >
                {connector.icon && (
                  <img
                    src={connector.icon}
                    alt=""
                    className="connector-icon"
                  />
                )}
                <span>{connector.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <ErrorMessage error={error} />
    </div>
  );
}
