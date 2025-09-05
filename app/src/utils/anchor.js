import { Connection, PublicKey, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { AnchorProvider, Program, BN } from '@coral-xyz/anchor';

// Your actual deployed program ID
export const PROGRAM_ID = new PublicKey('4kLQvMneURB7WB8q1DFWtSEtiCYbgxzmKVS6Tx6br3LX');

// Your actual generated IDL
const IDL = {
  "version": "0.1.0",
  "name": "time_locked_wallet",
  "instructions": [
    {
      "name": "initializeLock",
      "accounts": [
        {
          "name": "lockAccount",
          "isMut": true,
          "isSigner": false
        },
        {
          "name": "user",
          "isMut": true,
          "isSigner": true
        },
        {
          "name": "systemProgram",
          "isMut": false,
          "isSigner": false
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "unlockTimestamp",
          "type": "i64"
        }
      ]
    },
    {
      "name": "withdraw",
      "accounts": [
        {
          "name": "lockAccount",
          "isMut": true,
          "isSigner": false
        },
        {
          "name": "user",
          "isMut": true,
          "isSigner": true
        },
        {
          "name": "systemProgram",
          "isMut": false,
          "isSigner": false
        }
      ],
      "args": []
    },
    {
      "name": "getLockInfo",
      "accounts": [
        {
          "name": "lockAccount",
          "isMut": false,
          "isSigner": false
        },
        {
          "name": "user",
          "isMut": false,
          "isSigner": true
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "LockAccount",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "publicKey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "unlockTimestamp",
            "type": "i64"
          },
          {
            "name": "isWithdrawn",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ],
  "events": [
    {
      "name": "LockCreated",
      "fields": [
        {
          "name": "owner",
          "type": "publicKey",
          "index": false
        },
        {
          "name": "amount",
          "type": "u64",
          "index": false
        },
        {
          "name": "unlockTimestamp",
          "type": "i64",
          "index": false
        }
      ]
    },
    {
      "name": "FundsWithdrawn",
      "fields": [
        {
          "name": "owner",
          "type": "publicKey",
          "index": false
        },
        {
          "name": "amount",
          "type": "u64",
          "index": false
        }
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "InvalidUnlockTime",
      "msg": "Unlock timestamp must be in the future"
    },
    {
      "code": 6001,
      "name": "InvalidAmount",
      "msg": "Amount must be greater than 0"
    },
    {
      "code": 6002,
      "name": "AlreadyWithdrawn",
      "msg": "Funds have already been withdrawn"
    },
    {
      "code": 6003,
      "name": "StillLocked",
      "msg": "Funds are still locked"
    },
    {
      "code": 6004,
      "name": "Unauthorized",
      "msg": "Unauthorized access"
    }
  ],
  "metadata": {
    "address": "4kLQvMneURB7WB8q1DFWtSEtiCYbgxzmKVS6Tx6br3LX"
  }
};

export const getProvider = (wallet) => {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  return new AnchorProvider(connection, wallet, { 
    commitment: 'confirmed',
    skipPreflight: false,
    preflightCommitment: 'confirmed'
  });
};

export const getProgram = (provider) => {
  return new Program(IDL, provider);
};

export const getLockAccountPDA = (userPublicKey) => {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('lock'), userPublicKey.toBuffer()],
    PROGRAM_ID
  );
};

// Helper functions for easier use
export const createTimeLock = async (program, userPublicKey, amount, unlockTimestamp) => {
  const [lockAccount] = getLockAccountPDA(userPublicKey);
  
  const amountBN = new BN(amount);
  const unlockTimestampBN = new BN(unlockTimestamp);
  
  return await program.methods
    .initializeLock(amountBN, unlockTimestampBN)
    .accounts({
      lockAccount: lockAccount,
      user: userPublicKey,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
};

export const withdrawFunds = async (program, userPublicKey) => {
  const [lockAccount] = getLockAccountPDA(userPublicKey);
  
  return await program.methods
    .withdraw()
    .accounts({
      lockAccount: lockAccount,
      user: userPublicKey,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
};

export const getLockInfo = async (program, userPublicKey) => {
  const [lockAccount] = getLockAccountPDA(userPublicKey);
  
  try {
    return await program.account.lockAccount.fetch(lockAccount);
  } catch (error) {
    // Account doesn't exist yet
    return null;
  }
};

// Utility functions
export const solToLamports = (sol) => new BN(sol * LAMPORTS_PER_SOL);
export const lamportsToSol = (lamports) => {
  if (BN.isBN(lamports)) {
    return lamports.toNumber() / LAMPORTS_PER_SOL;
  }
  return Number(lamports) / LAMPORTS_PER_SOL;
};

export const formatTimestamp = (timestamp) => {
  if (BN.isBN(timestamp)) {
    return new Date(timestamp.toNumber() * 1000).toLocaleString();
  }
  return new Date(Number(timestamp) * 1000).toLocaleString();
};

export const isLockExpired = (unlockTimestamp) => {
  const now = Math.floor(Date.now() / 1000);
  if (BN.isBN(unlockTimestamp)) {
    return unlockTimestamp.toNumber() <= now;
  }
  return Number(unlockTimestamp) <= now;
};

// Export BN for use in components
export { BN };