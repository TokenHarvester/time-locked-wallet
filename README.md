# Time-Locked Wallet on Solana

A decentralized time-locked wallet built on Solana that allows users to lock SOL for a specified period. Funds are secured by a Program Derived Address (PDA) and can only be withdrawn after the unlock time has passed.

## Features

- **Secure Time Locking**: Lock SOL for any future date and time
- **On-chain Enforcement**: All validation happens on the blockchain
- **Real-time Countdown**: Live timer showing time until unlock
- **Wallet Integration**: Works with Phantom and Backpack wallets
- **Clean Interface**: Responsive design with Tailwind CSS

## Architecture

- **Smart Contract**: Anchor-based Solana program managing time locks
- **Frontend**: React application with Solana wallet adapters
- **Security**: PDA (Program Derived Address) ensures secure fund custody

## Prerequisites

- Node.js 16+
- Rust and Cargo
- Solana CLI
- Anchor CLI

## Setup Instructions

### 1. Clone and Install
```bash
git clone https://github.com/TokenHarvester/time-locked-wallet.git
cd time-locked-wallet
npm install
```

### 2. Setup Solana Environment
```bash
# Configure for devnet
solana config set --url https://api.devnet.solana.com

# Create/fund keypair (if needed)
solana-keygen new
solana airdrop 2
```

### 3. Build and Deploy Program
```bash
# Build the program
anchor build

# Get program ID
solana-keygen pubkey target/deploy/time_locked_wallet-keypair.json

# Update program ID in:
# - programs/time-locked-wallet/src/lib.rs (declare_id! macro)
# - app/src/utils/anchor.js (PROGRAM_ID constant)

# Deploy to devnet
anchor deploy --provider.cluster devnet
```

### 4. Run Frontend
```bash
cd app
npm install
npm run dev
```

### 5. Test the Program
```bash
anchor test --provider.cluster devnet
```

## How to Use

### Creating a Time Lock
1. Connect your wallet (Phantom or Backpack)
2. Enter the amount of SOL to lock (minimum 0.001 SOL)
3. Select the unlock date and time (must be in the future)
4. Click "Create Time Lock" and approve the transaction

### Withdrawing Funds
1. Wait until the unlock time has passed
2. The interface will show "Ready to withdraw!" with a green status
3. Click "Withdraw Funds" button
4. Approve the transaction to receive your locked SOL

## Program Instructions

### `initialize_lock(amount, unlock_timestamp)`
Creates a new time lock for the specified amount and unlock time.

**Parameters:**
- `amount`: Amount in lamports to lock
- `unlock_timestamp`: Unix timestamp when funds can be withdrawn

### `withdraw()`
Withdraws funds from an expired time lock.

**Requirements:**
- Current time must be >= unlock_timestamp
- Funds must not have been withdrawn already
- Must be called by the lock owner

## Security Features

- **Time Validation**: All timestamp checks happen on-chain
- **PDA Security**: Funds stored in Program Derived Address
- **Access Control**: Only lock owner can withdraw
- **Early Withdrawal Prevention**: Transactions fail before unlock time

## Testing

The program includes comprehensive tests covering:
- Lock creation with valid parameters
- Early withdrawal prevention
- Successful withdrawal after unlock time
- Error handling for edge cases

Run tests with:
```bash
anchor test --provider.cluster devnet
```

## Project Structure

```
time-locked-wallet/
├── programs/
│   └── time-locked-wallet/
│       └── src/
│           └── lib.rs              # Main program logic
├── app/
│   └── src/
│       ├── components/
│       │   └── TimeLockWallet.jsx  # Main React component
│       └── utils/
│           └── anchor.js           # Anchor/Solana utilities
├── tests/
│   └── time-locked-wallet.ts       # Program tests
└── Anchor.toml                     # Anchor configuration
```

## Demo

Visit the deployed application on devnet: [https://time-locked-wallet-lilac.vercel.app/]

**Test Instructions:**
1. Switch your wallet to Solana devnet
2. Get some devnet SOL from a faucet
3. Try creating a short-term lock (5 minutes) to test the full flow

## Common Issues

**Transaction fails**: Ensure you have enough SOL for the lock amount plus transaction fees

**"Account not found" error**: Make sure the program is deployed and the program ID is correctly updated in the code

**Wallet not connecting**: Try refreshing the page and ensuring your wallet is set to devnet

## License

MIT License
