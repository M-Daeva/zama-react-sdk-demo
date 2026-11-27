# Confidential Token Dashboard (Zama SDK)

A single-page React dashboard for confidential ERC-20 tokens on **Sepolia**
built with the [Zama SDK](https://docs.zama.org/protocol) (`@zama-fhe/sdk`,
`@zama-fhe/react-sdk`), wagmi, and TanStack Query.

> **Working on this project?** Read [`KNOWLEDGE.md`](KNOWLEDGE.md) first — it
> documents the SDK API, on-chain registry data, RPC behavior, and the browser
> test harness so you don't have to rediscover them.

## Features

- **Wallet connect/disconnect** — MetaMask plus every injected browser wallet
  (Rabby, Frame, Coinbase Wallet, Brave…) discovered automatically via
  EIP-6963. To add WalletConnect, add a `walletConnect` connector with a
  WalletConnect Cloud project ID in `src/config.ts`.
- **Token selector** — populated live from the on-chain
  `ConfidentialTokenWrappersRegistry` on Sepolia (11 registered pairs at the
  time of writing: mock USDC, USDT, WETH, BRON, ZAMA, tGBP, XAUt, LINK, …).
- **Two balance windows** — the default (public) ERC-20 balance and the
  shielded (FHE-encrypted) balance, decrypted via a wallet-signed permit
  (the signature is gated behind an explicit "Decrypt balance" button, so no
  wallet popup fires on page render).
- **Shield** — convert public tokens into their encrypted form. The SDK
  routes `approve` + `wrap` or `transferAndCall` automatically and handles
  the ERC-20 approval.
- **Transfer privately** — send encrypted tokens to any address. The amount
  is FHE-encrypted on-chain; only sender and recipient can see it.
- **Unshield** — convert encrypted tokens back to public ERC-20. The SDK
  orchestrates the two-step unwrap → decryption proof → finalize flow and
  reports progress.
- **Transaction history** — every submitted tx hash (including intermediate
  approve/unwrap/finalize steps) is shown as a clickable link to the
  [Sepolia explorer](https://sepolia.etherscan.io).
- **Mint mock tokens (dev tool)** — the Mock ERC-20s registered on Sepolia
  (USDCMock, USDTMock, WETHMock, BRONMock, ZAMAMock, tGBPMock, XAUtMock)
  expose an open `mint` function. A "Dev tools" card mints 100 tokens per
  click straight into your wallet so you can test the full flow without a
  faucet. The card appears only for mock tokens.
- **Wrong-network guard** — connecting asks the wallet to switch to Sepolia,
  and if the wallet is on any other chain, all actions are disabled and a
  banner offers a one-click switch. (The token addresses only mean anything
  on Sepolia; on other networks transactions would hit unrelated contracts
  and revert.)

## Getting started

```sh
bun install
bun run dev
```

Open http://localhost:5173, connect a wallet (MetaMask or any injected
wallet), and switch it to **Sepolia**. You need testnet ETH on Sepolia —
get some from a [Sepolia faucet](https://faucets.chain.link/sepolia). The
mock ERC-20 tokens themselves are minted in the app (Dev tools card), no
faucet required.

### Prerequisites

- Node.js 18+ (or Bun)
- A browser wallet with Sepolia testnet ETH
- FHE decryption requires approving an EIP-712 signature the first time you
  read a shielded balance for a token (this is the FHE permit)

## Supported tokens (Sepolia registry)

| Public token | Confidential token | Decimals |
|---|---|---|
| USDCMock | cUSDCMock | 6 |
| USDTMock | cUSDTMock | 6 |
| WETHMock | cWETHMock | 18 |
| BRONMock | cBRONMock | 18 |
| ZAMAMock | cZAMAMock | 18 |
| tGBPMock | ctGBPMock | 18 |
| XAUtMock | cXAUtMock | 6 |
| tGBP | ctGBP | 18 |
| steakcUSDC | csteakcUSDC (Mock) | 18 |
| gtusdcf | cgtusdcf | 18 |
| LINK | cLINK | 18 |

The app does not hardcode this list — the selector is driven by the registry
(`0x2f0750Bbb0A246059d80e94c454586a7F27a128e`), so new pairs appear
automatically. Full addresses are in `KNOWLEDGE.md` §6.

## How it works

```
src/
├── config.ts                  # wagmi + Zama SDK config (Sepolia, public testnet relayer)
├── main.tsx                   # WagmiProvider → QueryClientProvider → ZamaProvider
├── App.tsx                    # layout + registry-driven token list + tx history state
├── types.ts                   # TokenOption, TxRecord
├── format.ts                  # amount formatting/parsing helpers
└── components/
    ├── ConnectButton.tsx      # connect/disconnect with multi-wallet dropdown
    ├── TokenSelector.tsx      # token dropdown from the wrappers registry
    ├── NetworkWarning.tsx     # wrong-network banner + one-click switch to Sepolia
    ├── MintCard.tsx           # dev tool: mint mock tokens (open mint, testnet only)
    ├── BalancePanels.tsx      # public + shielded balance windows
    ├── ShieldForm.tsx         # shield public → encrypted
    ├── TransferForm.tsx       # confidential transfer
    ├── UnshieldForm.tsx       # unshield encrypted → public
    ├── TxHistory.tsx          # clickable tx links to the Sepolia explorer
    └── ErrorMessage.tsx       # user-friendly Zama SDK errors
```

### Confidential token model

Each token has two sides: the public ERC-20 and its **confidential wrapper**,
which *is* the confidential token. One wrapper address serves shield,
unshield, private transfer, and shielded-balance reads. Shielding may take
one transaction (`transferAndCall`, for ERC-1363 tokens) or two (`approve` +
`wrap`) — the SDK detects and routes automatically. Unshielding is always a
two-step on-chain process (unwrap request, then finalize with a public
decryption proof) orchestrated by the SDK in a single `useUnshield` call.

### Minting mock tokens

The seven Mock tokens (USDCMock, USDTMock, WETHMock, BRONMock, ZAMAMock,
tGBPMock, XAUtMock) expose an open `mint(address,uint256)` — anyone can mint
testnet tokens. The "Dev tools" card (shown only when the selected token is a
mock) mints 100 tokens per click to the connected wallet, records the tx in
the history, and refreshes the balance windows as soon as the tx confirms.
The real tokens (tGBP, steakcUSDC, gtusdcf, LINK) have no mint function, so
the card is hidden for them.

### Balance decryption & permits

Confidential balances are FHE-encrypted on-chain. To decrypt them, the app
needs a permit: an EIP-712 signature from your wallet that authorizes
decryption for the token contract (cached; one signature covers up to 10
contracts). Decrypted values are cached keyed by token + owner + encrypted
value, so the relayer is only hit when the on-chain value changes. The first
signature is triggered by an explicit "Decrypt balance" button, never on page
render. A `NoCiphertextError` means the account has never shielded that token.

### Network

The Zama config uses the built-in Sepolia chain preset, which points at the
public fhEVM testnet relayer (`https://relayer.testnet.zama.org`). For
production deployments you would bring your own relayer proxy — see the
[Authentication guide](https://docs.zama.org/protocol/sdk/guides/authentication).

Reads use three public Sepolia RPCs with automatic failover
(publicnode → rpc.sepolia.org → Tenderly gateway) — public endpoints
rate-limit, and failover keeps the app usable.

## Development

```sh
bun run dev      # dev server on :5173
bun run build    # tsc -b && vite build (large chunks are the SDK's FHE WASM — expected)
bun run lint     # eslint (react-hooks v7 rules; no setState in effects)
```

Adding a connector (e.g. WalletConnect):

```ts
// src/config.ts — install @walletconnect/ethereum-provider first
import { walletConnect } from "wagmi/connectors";
// add to connectors: walletConnect({ projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID })
```

## Testing

The app was verified end-to-end in headless Chromium with a mock EIP-6963
wallet: app boot (zero console errors), registry-driven token selector
(11 tokens), wallet connect/disconnect UI, real public balance reads,
permit signing, and shielded-balance decryption through the real fhEVM
relayer. Actual shield/transfer/unshield transactions require a funded
Sepolia wallet and are exercised through your own wallet.

The harness (drivers, mock-wallet injection, in-page EIP-712 signer, and the
system-library setup for headless Chromium on WSL2) is documented in
`KNOWLEDGE.md` §10.

## Troubleshooting

- **Transaction reverted with an unexpected error** — check that your wallet
  is switched to **Sepolia**. The app disables actions and shows a warning
  banner on any other network (with a one-click switch button), but if you
  see an unexpected revert while on Sepolia, look at the red error box or
  the tx link in the history for details.
- **"Could not load tokens from the registry"** — the RPC endpoints are rate
  limited; wait a few minutes or add another RPC to `SEPOLIA_RPC_URLS` in
  `src/config.ts`.
- **"Wallet signing failed"** after clicking "Decrypt balance" — you rejected
  or dismissed the EIP-712 signature prompt; click the button again.
- **Balance shows "Decrypting…" for a long time** — the relayer decrypt takes
  2–5 s the first time; afterwards cached values are instant.
- **Wrong network** — the app only configures Sepolia; switch your wallet to
  Sepolia and it reconnects automatically.

## Useful docs

- [First confidential dApp](https://docs.zama.org/protocol/sdk/getting-started/first-confidential-dapp)
- [Shield tokens](https://docs.zama.org/protocol/sdk/guides/shield-tokens)
- [Transfer privately](https://docs.zama.org/protocol/sdk/guides/transfer-privately)
- [Unshield tokens](https://docs.zama.org/protocol/sdk/guides/unshield-tokens)
- [Check balances](https://docs.zama.org/protocol/sdk/guides/check-balances)
- [Handle errors](https://docs.zama.org/protocol/sdk/guides/handle-errors)
