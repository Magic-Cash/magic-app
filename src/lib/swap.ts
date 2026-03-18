// @solana/web3.js is dynamically imported inside executeJupiterSwap to avoid blocking page load

const JUPITER_API_URL = 'https://quote-api.jup.ag/v6';

export interface SwapQuote {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  platformFee: any;
  priceImpactPct: string;
  routePlan: any[];
  contextSlot: number;
  timeTaken: number;
  error?: string;
}

export const getJupiterQuote = async (
  inputMint: string,
  outputMint: string,
  amountLamports: number,
  slippageBps: number = 50
): Promise<SwapQuote | null> => {
  try {
    const url = `${JUPITER_API_URL}/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountLamports}&slippageBps=${slippageBps}`;
    const response = await fetch(url);
    const quoteResponse = await response.json();
    
    if (quoteResponse.error) {
       console.error("Jupiter Quote Error:", quoteResponse.error);
       return null;
    }
    return quoteResponse;
  } catch (error) {
    console.error("Failed to fetch Jupiter quote", error);
    return null;
  }
};

export const executeJupiterSwap = async (
  quoteResponse: SwapQuote,
  rpcUrl: string,
  secretKeyArray: number[]
) => {
  try {
    // Dynamic import — only loads the heavy Solana bundle when user actually executes a swap
    const { Connection, Keypair, VersionedTransaction } = await import('@solana/web3.js');

    const secretKey = Uint8Array.from(secretKeyArray);
    const wallet = Keypair.fromSecretKey(secretKey);
    const connection = new Connection(rpcUrl, 'confirmed');

    const swapReqBody = {
      quoteResponse,
      userPublicKey: wallet.publicKey.toString(),
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports: 'auto'
    };

    const response = await fetch(`${JUPITER_API_URL}/swap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(swapReqBody)
    });

    const { swapTransaction, error } = await response.json();
    
    if (error) throw new Error(error);

    const swapTransactionBuf = Buffer.from(swapTransaction, 'base64');
    const transaction = VersionedTransaction.deserialize(swapTransactionBuf);

    transaction.sign([wallet]);

    const latestBlockHash = await connection.getLatestBlockhash();
    
    const txid = await connection.sendRawTransaction(transaction.serialize(), {
      skipPreflight: true,
      maxRetries: 2
    });

    await connection.confirmTransaction({
      blockhash: latestBlockHash.blockhash,
      lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
      signature: txid
    }, 'confirmed');

    return { success: true, txid };

  } catch (error: any) {
    console.error("Swap execution failed:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Fetches the top 5 pump.fun tokens from DexScreener.
 * Pump.fun native tokens have contract addresses ending in "pump".
 * We use the DexScreener search API and filter by: chainId = solana, CA ends with "pump",
 * then sort by 24h volume descending.
 */
export const fetchPumpfunTrending = async () => {
  try {
    // DexScreener: search for trending boosted tokens on Solana
    const response = await fetch('https://api.dexscreener.com/token-boosts/top/v1');
    const data = await response.json();

    if (!Array.isArray(data)) return [];

    // Filter: Solana only, CA must end with "pump" (native pump.fun token format)
    const pumpTokens = data.filter((item: any) =>
      item.chainId === 'solana' &&
      typeof item.tokenAddress === 'string' &&
      item.tokenAddress.toLowerCase().endsWith('pump')
    );

    if (pumpTokens.length === 0) {
      // Fallback: fetch token profiles for individual addresses ending in pump
      return [];
    }

    // Fetch extra data (volume/mcap) for each token via pairs endpoint
    const enriched = await Promise.allSettled(
      pumpTokens.slice(0, 10).map(async (t: any) => {
        try {
          const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${t.tokenAddress}`);
          const json = await r.json();
          const pair = json.pairs?.[0];
          if (!pair) return null;
          return {
            symbol: pair.baseToken?.symbol || 'UNKNOWN',
            name: pair.baseToken?.name || 'Unknown',
            address: t.tokenAddress,
            price: parseFloat(pair.priceUsd || '0'),
            priceUsd: pair.priceUsd,
            change24h: parseFloat(pair.priceChange?.h24 || '0'),
            volume24h: parseFloat(pair.volume?.h24 || '0'),
            marketCap: parseFloat(pair.fdv || pair.marketCap || '0'),
            url: pair.url,
            icon: pair.info?.imageUrl || t.icon || `https://ui-avatars.com/api/?name=${pair.baseToken?.symbol}&background=random&color=fff&bold=true`,
          };
        } catch {
          return null;
        }
      })
    );

    const results = enriched
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled' && r.value !== null)
      .map(r => r.value)
      .sort((a, b) => b.volume24h - a.volume24h) // sort by volume desc
      .slice(0, 5);

    return results;
  } catch (e) {
    console.error("Failed to fetch pump.fun trending tokens", e);
    return [];
  }
};
