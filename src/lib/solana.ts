// All @solana/web3.js imports are dynamic to avoid blocking page load
// This file is imported by Home.tsx, Swap.tsx, etc. — must stay lightweight at module level

export const createSolanaWallet = async () => {
  const { Keypair } = await import('@solana/web3.js');
  const keypair = Keypair.generate();
  const secretKeyArray = Array.from(keypair.secretKey);
  
  return {
    publicKey: keypair.publicKey.toString(),
    secretKey: JSON.stringify(secretKeyArray)
  };
};

export const getBalance = async (address: string) => {
  try {
    const { Connection, PublicKey, clusterApiUrl, LAMPORTS_PER_SOL } = await import('@solana/web3.js');
    const rpcUrl = import.meta.env.VITE_HELIUS_RPC_URL || clusterApiUrl('mainnet-beta');
    const connection = new Connection(rpcUrl, 'confirmed');
    const balance = await connection.getBalance(new PublicKey(address));
    return balance / LAMPORTS_PER_SOL;
  } catch (error) {
    console.error("Error fetching balance:", error);
    return 0;
  }
};

export const sendSol = async (recipientAddress: string, amount: number) => {
  try {
    const { Connection, PublicKey, clusterApiUrl, LAMPORTS_PER_SOL, Transaction, SystemProgram, Keypair } = await import('@solana/web3.js');
    
    const secretKeyString = localStorage.getItem('mc_sk');
    if (!secretKeyString) throw new Error('Wallet session expired. Please re-login.');
    
    const secretKey = Uint8Array.from(JSON.parse(secretKeyString));
    const senderKeypair = Keypair.fromSecretKey(secretKey);
    
    const rpcUrl = import.meta.env.VITE_HELIUS_RPC_URL || clusterApiUrl('mainnet-beta');
    const connection = new Connection(rpcUrl, 'confirmed');
    
    let toPubkey: InstanceType<typeof PublicKey>;
    try {
      toPubkey = new PublicKey(recipientAddress);
    } catch (e) {
      throw new Error('Invalid recipient wallet address');
    }
    
    const balance = await connection.getBalance(senderKeypair.publicKey);
    const amountLamports = Math.floor(amount * LAMPORTS_PER_SOL);
    const estimatedFee = 5000; 
    
    if (balance < (amountLamports + estimatedFee)) {
      throw new Error(`Insufficient balance. Available: ${(balance/LAMPORTS_PER_SOL).toFixed(4)} SOL`);
    }
    
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: senderKeypair.publicKey,
        toPubkey: toPubkey,
        lamports: amountLamports,
      })
    );
    
    const { blockhash } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = senderKeypair.publicKey;
    
    const signature = await connection.sendTransaction(transaction, [senderKeypair]);
    
    await connection.confirmTransaction(signature, 'processed');
    
    return { success: true, signature };
    
  } catch (error: any) {
    console.error("Transfer failed:", error);
    return { success: false, error: error.message || 'Transaction failed' };
  }
};