import { useAccount, useSwitchChain } from "wagmi";
import { sepolia } from "wagmi/chains";
import { ErrorMessage } from "./ErrorMessage";

/**
 * Full-width warning shown when the wallet is connected to a chain other
 * than Sepolia. Without this guard, transactions are submitted to whatever
 * network the wallet is on, where the token addresses are different
 * contracts and the calls revert confusingly.
 */
export function NetworkWarning() {
  const { chain } = useAccount();
  const { mutate: switchChain, isPending, error } = useSwitchChain();

  return (
    <div className="network-warning" role="alert">
      <span className="network-warning-icon" aria-hidden="true">
        ⚠
      </span>
      <div className="network-warning-text">
        <strong>
          Your wallet is on {chain?.name ?? "an unsupported network"}.
        </strong>
        <span>
          This dapp only works on {sepolia.name}. Transactions sent from other
          networks will fail.
        </span>
        <ErrorMessage error={error} />
      </div>
      <button
        type="button"
        className="btn btn-warn"
        disabled={isPending}
        onClick={() => switchChain({ chainId: sepolia.id })}
      >
        {isPending ? "Switching…" : `Switch to ${sepolia.name}`}
      </button>
    </div>
  );
}
