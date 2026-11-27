import { QueryClient } from "@tanstack/react-query";
import { web } from "@zama-fhe/sdk/web";
import { createConfig as createZamaConfig } from "@zama-fhe/react-sdk/wagmi";
import { sepolia as sepoliaFhe } from "@zama-fhe/sdk/chains";
import { createConfig, fallback, http } from "wagmi";
import { metaMask } from "wagmi/connectors";
import { sepolia } from "wagmi/chains";

/** Public Sepolia RPCs, with automatic failover between them. */
export const SEPOLIA_RPC_URLS = [
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://rpc.sepolia.org",
  "https://sepolia.gateway.tenderly.co",
] as const;
export const SEPOLIA_EXPLORER_URL = "https://sepolia.etherscan.io";

/**
 * Wagmi config.
 *
 * Wallet support:
 * - `metaMask()` gives MetaMask its dedicated connector (SDK deep-links).
 * - `multiInjectedProviderDiscovery` (wagmi default) discovers every other
 *   injected wallet via EIP-6963 (Rabby, Frame, Coinbase Wallet, Brave, …),
 *   so all of them appear in the connect menu with zero configuration.
 */
export const wagmiConfig = createConfig({
  chains: [sepolia],
  connectors: [
    metaMask({ dappMetadata: { name: "Zama Confidential Dapp" } }),
  ],
  transports: {
    [sepolia.id]: fallback(SEPOLIA_RPC_URLS.map((url) => http(url))),
  },
});

/**
 * Zama config: derives the signer from `wagmiConfig` and uses the public
 * fhEVM testnet relayer built into the `sepolia` chain preset.
 */
export const zamaConfig = createZamaConfig({
  chains: [sepoliaFhe],
  wagmiConfig,
  relayers: { [sepoliaFhe.id]: web() },
});

export const queryClient = new QueryClient();
