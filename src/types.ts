import type { Address } from "@zama-fhe/sdk";

/** One selectable token, resolved from the on-chain wrappers registry. */
export interface TokenOption {
  /** Underlying public ERC-20 token address. */
  erc20Address: Address;
  /**
   * Confidential (ERC-7984) token address. The wrapper IS the confidential
   * token, so this single address is used for shield, unshield, transfer,
   * and confidential balance reads.
   */
  confidentialAddress: Address;
  /** Symbol of the public ERC-20 (e.g. "USDCMock"). */
  symbol: string;
  /** Symbol of the confidential token (e.g. "cUSDCMock"). */
  confidentialSymbol: string;
  /** Human-readable name of the public token. */
  name: string;
  decimals: number;
}

/** A transaction submitted through the app, shown as an explorer link. */
export interface TxRecord {
  hash: string;
  label: string;
  timestamp: number;
}

/** Callback used by forms to record submitted transactions. */
export type OnTx = (hash: string, label: string) => void;
