# Magic Cash 🪄

A next-generation Web3 Neobank built on the Solana blockchain. Magic Cash combines the seamless user experience of modern digital banking with the power and speed of decentralized finance.

## Features

- **Decentralized Wallet**: Secure, non-custodial Solana wallet generation and import.
- **Fast Swaps**: Instant, low-fee token swaps powered by Jupiter aggregator and Helius RPC.
- **Virtual Cards (Beta)**: Issue virtual cards for global spending. 
  - *Note: The current card issuance system utilizes a simulated Luhn algorithm for demonstration purposes. This system will be upgraded to a live banking partner integration once platform volume targets are met.*
- **Staking**: Earn yield by staking SOL directly within the app.
- **Social Payments**: Send and receive crypto instantly to friends via usernames.
- **Transaction History**: Comprehensive real-time tracking of all on-chain interactions.

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Framer Motion
- **Blockchain**: `@solana/web3.js`, Jupiter API (v6), DexScreener API
- **Backend & Auth**: Supabase (PostgreSQL, Auth, Edge Functions)
- **Deployment**: Vercel

## Running Locally

1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables:
   Create a `.env` file with the following:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   VITE_HELIUS_RPC_URL=your_helius_rpc_url
   ```
4. Start the development server: `npm run dev`

## License

Proprietary Software - All Rights Reserved by Magic Cash Inc.
