import React, { useState, useEffect } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { LAMPORTS_PER_SOL, SystemProgram } from '@solana/web3.js';
import { BN } from '@coral-xyz/anchor';
import { getProvider, getProgram, getLockAccountPDA } from '../utils/anchor';

export default function TimeLockWallet() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [amount, setAmount] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [lockInfo, setLockInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);

  // Update countdown timer
  useEffect(() => {
    if (!lockInfo || lockInfo.isWithdrawn) return;

    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const unlockTime = lockInfo.unlockTimestamp.toNumber();
      const remaining = unlockTime - now;

      if (remaining <= 0) {
        setTimeLeft('Ready to withdraw!');
      } else {
        const days = Math.floor(remaining / 86400);
        const hours = Math.floor((remaining % 86400) / 3600);
        const minutes = Math.floor((remaining % 3600) / 60);
        const seconds = remaining % 60;
        setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lockInfo]);

  // Load existing lock info
  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      loadLockInfo();
    }
  }, [wallet.connected, wallet.publicKey]);

  const loadLockInfo = async () => {
    if (!wallet.connected || !wallet.publicKey) return;

    try {
      const provider = getProvider(wallet);
      const program = getProgram(provider);
      const [lockAccountPDA] = getLockAccountPDA(wallet.publicKey);

      const lockAccount = await program.account.lockAccount.fetchNullable(lockAccountPDA);
      setLockInfo(lockAccount);
    } catch (error) {
      console.log('No existing lock found or error loading:', error);
      setLockInfo(null);
    }
  };

  const createLock = async () => {
    // Add comprehensive wallet validation
    if (!wallet.connected) {
      alert('Please connect your wallet first');
      return;
    }
    
    if (!wallet.publicKey) {
      alert('Wallet public key not available');
      return;
    }

    if (!amount || !unlockDate) {
      alert('Please fill in all fields');
      return;
    }

    // Validate amount
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid amount greater than 0');
      return;
    }

    // Validate unlock date
    const unlockTime = new Date(unlockDate).getTime();
    if (unlockTime <= Date.now()) {
      alert('Unlock date must be in the future');
      return;
    }

    setLoading(true);
    try {
      console.log('=== Creating Lock ===');
      console.log('Wallet connected:', wallet.connected);
      console.log('Wallet publicKey:', wallet.publicKey?.toString());
      console.log('Amount:', amountNum);
      console.log('Unlock date:', unlockDate);

      const provider = getProvider(wallet);
      console.log('Provider created successfully');
      
      const program = getProgram(provider);
      console.log('Program created successfully');
      
      const [lockAccountPDA] = getLockAccountPDA(wallet.publicKey);
      console.log('PDA created:', lockAccountPDA.toString());

      const unlockTimestamp = Math.floor(unlockTime / 1000);
      const amountLamports = Math.floor(amountNum * LAMPORTS_PER_SOL);

      console.log('Creating lock with:', {
        amount: amountLamports,
        unlockTimestamp,
        lockAccountPDA: lockAccountPDA.toString(),
        user: wallet.publicKey.toString()
      });

      await program.methods
        .initializeLock(new BN(amountLamports), new BN(unlockTimestamp))
        .accounts({
          lockAccount: lockAccountPDA,
          user: wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      alert('Time-locked wallet created successfully!');
      await loadLockInfo();
      setAmount('');
      setUnlockDate('');
    } catch (error) {
      console.error('Error creating lock:', error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      alert('Failed to create lock: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const withdrawFunds = async () => {
    if (!wallet.connected || !wallet.publicKey || !lockInfo) {
      alert('Wallet not connected or no lock info available');
      return;
    }

    setLoading(true);
    try {
      const provider = getProvider(wallet);
      const program = getProgram(provider);
      const [lockAccountPDA] = getLockAccountPDA(wallet.publicKey);

      await program.methods
        .withdraw()
        .accounts({
          lockAccount: lockAccountPDA,
          user: wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      alert('Funds withdrawn successfully!');
      await loadLockInfo();
    } catch (error) {
      console.error('Error withdrawing:', error);
      alert('Failed to withdraw: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const canWithdraw = () => {
    if (!lockInfo || lockInfo.isWithdrawn) return false;
    const now = Math.floor(Date.now() / 1000);
    return now >= lockInfo.unlockTimestamp.toNumber();
  };

  const formatSOL = (lamports) => {
    return (lamports / LAMPORTS_PER_SOL).toFixed(4);
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
        Time-Locked Wallet
      </h1>

      <div className="mb-6 text-center">
        <WalletMultiButton className="!bg-purple-600 hover:!bg-purple-700" />
      </div>

      {!wallet.connected ? (
        <div className="text-center text-gray-600">
          Please connect your wallet to continue
        </div>
      ) : !wallet.publicKey ? (
        <div className="text-center text-red-600">
          Wallet connected but public key not available. Please try reconnecting.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Display wallet info */}
          <div className="text-sm text-gray-600 text-center">
            Connected: {wallet.publicKey.toString().slice(0, 8)}...{wallet.publicKey.toString().slice(-8)}
          </div>

          {/* Existing Lock Display */}
          {lockInfo && !lockInfo.isWithdrawn && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="text-lg font-semibold text-blue-800 mb-3">
                Active Time Lock
              </h3>
              <div className="space-y-2 text-sm">
                <p><strong>Amount:</strong> {formatSOL(lockInfo.amount)} SOL</p>
                <p><strong>Unlock Date:</strong> {formatDate(lockInfo.unlockTimestamp.toNumber())}</p>
                <p><strong>Status:</strong> 
                  <span className={canWithdraw() ? 'text-green-600' : 'text-red-600'}>
                    {canWithdraw() ? 'Ready to withdraw' : 'Locked'}
                  </span>
                </p>
                {timeLeft && !canWithdraw() && (
                  <p><strong>Time Remaining:</strong> 
                    <span className="font-mono text-red-600">{timeLeft}</span>
                  </p>
                )}
                {timeLeft && canWithdraw() && (
                  <p className="text-green-600 font-semibold">{timeLeft}</p>
                )}
              </div>
              <button
                onClick={withdrawFunds}
                disabled={!canWithdraw() || loading}
                className={`mt-4 w-full py-2 px-4 rounded font-medium ${
                  canWithdraw() 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {loading ? 'Processing...' : 'Withdraw Funds'}
              </button>
            </div>
          )}

          {/* Create New Lock Form */}
          {(!lockInfo || lockInfo.isWithdrawn) && (
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Create New Time Lock
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount (SOL)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.1"
                    step="0.001"
                    min="0.001"
                    className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unlock Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={unlockDate}
                    onChange={(e) => setUnlockDate(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={createLock}
                  disabled={!amount || !unlockDate || loading}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded"
                >
                  {loading ? 'Creating Lock...' : 'Create Time Lock'}
                </button>
              </div>
            </div>
          )}

          {/* Withdrawn Status */}
          {lockInfo && lockInfo.isWithdrawn && (
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <h3 className="text-lg font-semibold text-green-800 mb-2">
                Lock Completed
              </h3>
              <p className="text-sm text-green-700">
                You have successfully withdrawn {formatSOL(lockInfo.amount)} SOL from your time-locked wallet.
              </p>
              <button
                onClick={() => setLockInfo(null)}
                className="mt-3 bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded"
              >
                Create New Lock
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}