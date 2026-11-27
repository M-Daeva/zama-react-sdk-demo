import { matchZamaError } from "@zama-fhe/sdk";

/** Renders a user-friendly message for Zama SDK errors (and any other error). */
export function ErrorMessage({ error }: { error: Error | null | undefined }) {
  if (!error) return null;
  const message = matchZamaError(error, {
    SIGNING_REJECTED: () =>
      "Transaction cancelled — the signature was rejected in your wallet.",
    SIGNING_FAILED: () => "Wallet signing failed — please try again.",
    ENCRYPTION_FAILED: () => "FHE encryption failed — please try again.",
    DECRYPTION_FAILED: () => "FHE decryption failed — please try again.",
    TRANSACTION_REVERTED: () =>
      "The transaction reverted on-chain — check your balance and try again.",
    KEYPAIR_EXPIRED: () =>
      "Your decryption key pair expired — approve the new signature to continue.",
    INSUFFICIENT_ERC20_BALANCE: () =>
      "Not enough public tokens to shield.",
    INSUFFICIENT_CONFIDENTIAL_BALANCE: () =>
      "Not enough shielded tokens for this operation.",
    INSUFFICIENT_ALLOWANCE: () =>
      "The wrapper contract does not have enough allowance.",
    NO_CIPHERTEXT: () =>
      "No shielded balance yet — shield tokens to get started.",
    UNSHIELD_ALREADY_FINALIZED: () =>
      "This unshield was already finalized — balances have been refreshed.",
    UNWRAP_NOT_MINED: () =>
      "The unwrap transaction is not mined yet — retry in a moment.",
    RPC_RATE_LIMITED: () =>
      "The RPC endpoint is rate limited — retry in a moment.",
    SIGNER_NOT_CONFIGURED: () => "Connect a wallet first.",
    _: (e) => (e instanceof Error ? e.message : String(e)),
  });
  return (
    <div className="error-message" role="alert">
      {message}
    </div>
  );
}
