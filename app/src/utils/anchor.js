import { Connection, PublicKey } from '@solana/web3.js';
import { AnchorProvider, Program } from '@coral-xyz/anchor';

// Replace with your actual program ID after deployment
export const PROGRAM_ID = new PublicKey('4kLQvMneURB7WB8q1DFWtSEtiCYbgxzmKVS6Tx6br3LX');

export const getProvider = (wallet) => {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  return new AnchorProvider(connection, wallet, { commitment: 'confirmed' });
};

export const getProgram = (provider) => {
  const idl = {
    "version": "0.1.0",
    "name": "time_locked_wallet",
    "instructions": [
      {
        "name": "initializeLock",
        "accounts": [
          { "name": "lockAccount", "isMut": true, "isSigner": false },
          { "name": "user", "isMut": true, "isSigner": true },
          { "name": "systemProgram", "isMut": false, "isSigner": false }
        ],
        "args": [
          { "name": "amount", "type": "u64" },
          { "name": "unlockTimestamp", "type": "i64" }
        ]
      },
      {
        "name": "withdraw",
        "accounts": [
          { "name": "lockAccount", "isMut": true, "isSigner": false },
          { "name": "user", "isMut": true, "isSigner": true },
          { "name": "systemProgram", "isMut": false, "isSigner": false }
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
            { "name": "owner", "type": "publicKey" },
            { "name": "amount", "type": "u64" },
            { "name": "unlockTimestamp", "type": "i64" },
            { "name": "isWithdrawn", "type": "bool" },
            { "name": "bump", "type": "u8" }
          ]
        }
      }
    ],
    "events": [
      {
        "name": "LockCreated",
        "fields": [
          { "name": "owner", "type": "publicKey" },
          { "name": "amount", "type": "u64" },
          { "name": "unlockTimestamp", "type": "i64" }
        ]
      },
      {
        "name": "FundsWithdrawn",
        "fields": [
          { "name": "owner", "type": "publicKey" },
          { "name": "amount", "type": "u64" }
        ]
      }
    ],
    "errors": [
      { "code": 6000, "name": "InvalidUnlockTime", "msg": "Unlock timestamp must be in the future" },
      { "code": 6001, "name": "InvalidAmount", "msg": "Amount must be greater than 0" },
      { "code": 6002, "name": "AlreadyWithdrawn", "msg": "Funds have already been withdrawn" },
      { "code": 6003, "name": "StillLocked", "msg": "Funds are still locked" },
      { "code": 6004, "name": "Unauthorized", "msg": "Unauthorized access" }
    ]
  };

  return new Program(idl, PROGRAM_ID, provider);
};

export const getLockAccountPDA = (userPublicKey) => {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('lock'), userPublicKey.toBuffer()],
    PROGRAM_ID
  );
};