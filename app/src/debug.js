import React, { useState, useEffect } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { 
  getProvider, 
  getProgram, 
  getLockAccountPDA, 
  createTimeLock, 
  withdrawFunds, 
  getLockInfo,
  solToLamports,
  lamportsToSol,
  formatTimestamp,
  isLockExpired,
  PROGRAM_ID 
} from '../utils/anchor';

const DebugComponent = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [status, setStatus] = useState([]);
  const [walletBalance, setWalletBalance] = useState(null);
  const [lockInfo, setLockInfo] = useState(null);

  const addStatus = (message, type = 'info') => {
    setStatus(prev => [...prev, { message, type, timestamp: new Date().toLocaleTimeString() }]);
  };

  const testSetup = async () => {
    try {
      setStatus([]);
      addStatus('Starting setup test...', 'info');

      // Test 1: Connection
      const slot = await connection.getSlot();
      addStatus(`✅ Connection successful - Current slot: ${slot}`, 'success');

      // Test 2: Wallet
      if (!wallet.connected) {
        addStatus('❌ Wallet not connected', 'error');
        return;
      }
      addStatus(`✅ Wallet connected: ${wallet.publicKey.toString()}`, 'success');

      // Test 3: Program ID
      addStatus(`✅ Program ID: ${PROGRAM_ID.toString()}`, 'success');

      // Test 4: Get Provider and Program
      const provider = getProvider(wallet);
      const program = getProgram(provider);
      addStatus(`✅ Program instance created`, 'success');

      // Test 5: Get Lock Account PDA
      const [lockAccount] = getLockAccountPDA(wallet.publicKey);
      addStatus(`✅ PDA calculated: ${lockAccount.toString()}`, 'success');

      // Test 6: Check if lock account exists
      const lockInfo = await getLockInfo(program, wallet.publicKey);
      if (lockInfo) {
        setLockInfo(lockInfo);
        addStatus(`✅ Lock account exists:`, 'success');
        addStatus(`   Owner: ${lockInfo.owner.toString()}`, 'info');
        addStatus(`   Amount: ${lamportsToSol(lockInfo.amount)} SOL`, 'info');
        addStatus(`   Unlock time: ${formatTimestamp(lockInfo.unlockTimestamp)}`, 'info');
        addStatus(`   Is withdrawn: ${lockInfo.isWithdrawn}`, 'info');
        addStatus(`   Is expired: ${isLockExpired(lockInfo.unlockTimestamp)}`, 'info');
      } else {
        setLockInfo(null);
        addStatus(`ℹ️ Lock account doesn't exist yet`, 'info');
      }

      // Test 7: Check user's SOL balance
      const balance = await connection.getBalance(wallet.publicKey);
      const solBalance = balance / LAMPORTS_PER_SOL;
      setWalletBalance(solBalance);
      addStatus(`✅ Your SOL balance: ${solBalance.toFixed(4)} SOL`, 'success');

    } catch (error) {
      addStatus(`❌ Error: ${error.message}`, 'error');
      console.error('Detailed error:', error);
    }
  };

  const createLock = async () => {
    try {
      addStatus('Creating time lock...', 'info');
      
      const provider = getProvider(wallet);
      const program = getProgram(provider);
      
      // Lock 0.1 SOL for 2 minutes from now (for testing)
      const amount = solToLamports(0.1).toNumber();
      const unlockTimestamp = Math.floor(Date.now() / 1000) + 120; // 2 minutes from now
      
      addStatus(`Locking 0.1 SOL until ${formatTimestamp(unlockTimestamp)}`, 'info');
      
      const tx = await createTimeLock(program, wallet.publicKey, amount, unlockTimestamp);
      
      addStatus(`✅ Lock created! Transaction: ${tx}`, 'success');
      
      // Re-test to show the new state
      setTimeout(() => testSetup(), 2000);
      
    } catch (error) {
      addStatus(`❌ Create lock error: ${error.message}`, 'error');
      console.error('Detailed error:', error);
    }
  };

  const withdraw = async () => {
    try {
      addStatus('Attempting withdrawal...', 'info');
      
      if (!lockInfo) {
        addStatus('❌ No lock account found', 'error');
        return;
      }

      if (!isLockExpired(lockInfo.unlockTimestamp)) {
        addStatus('⚠️ Lock is still active, but trying anyway...', 'warning');
      }

      if (lockInfo.isWithdrawn) {
        addStatus('❌ Funds already withdrawn', 'error');
        return;
      }
      
      const provider = getProvider(wallet);
      const program = getProgram(provider);
      
      const tx = await withdrawFunds(program, wallet.publicKey);
      
      addStatus(`✅ Withdrawal successful! Transaction: ${tx}`, 'success');
      
      // Re-test to show the new state
      setTimeout(() => testSetup(), 2000);
      
    } catch (error) {
      addStatus(`❌ Withdrawal error: ${error.message}`, 'error');
      console.error('Detailed error:', error);
    }
  };

  useEffect(() => {
    if (wallet.connected) {
      testSetup();
    }
  }, [wallet.connected]);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="bg-white shadow-lg rounded-lg p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4">Time-Locked Wallet Debug</h2>
        
        <div className="mb-4">
          <WalletMultiButton className="bg-purple-600 hover:bg-purple-700" />
        </div>

        {wallet.connected && (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              <button 
                onClick={testSetup}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Test Setup
              </button>
              <button 
                onClick={createLock}
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                disabled={lockInfo !== null}
              >
                Create Lock (0.1 SOL, 2min)
              </button>
              <button 
                onClick={withdraw}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                disabled={!lockInfo || lockInfo.isWithdrawn}
              >
                Withdraw
              </button>
            </div>

            {walletBalance !== null && (
              <div className="bg-gray-100 p-3 rounded">
                <strong>Your Balance:</strong> {walletBalance.toFixed(4)} SOL
              </div>
            )}

            {lockInfo && (
              <div className="bg-blue-50 p-4 rounded border-l-4 border-blue-400">
                <h3 className="font-bold mb-2">Current Lock Info:</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><strong>Amount:</strong> {lamportsToSol(lockInfo.amount).toFixed(4)} SOL</div>
                  <div><strong>Unlock Time:</strong> {formatTimestamp(lockInfo.unlockTimestamp)}</div>
                  <div><strong>Status:</strong> {lockInfo.isWithdrawn ? 'Withdrawn' : (isLockExpired(lockInfo.unlockTimestamp) ? 'Ready to withdraw' : 'Still locked')}</div>
                  <div><strong>Expired:</strong> {isLockExpired(lockInfo.unlockTimestamp) ? 'Yes' : 'No'}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {status.length > 0 && (
        <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
          <h3 className="text-white mb-2">Debug Log:</h3>
          {status.map((item, index) => (
            <div 
              key={index} 
              className={`mb-1 ${
                item.type === 'error' ? 'text-red-400' : 
                item.type === 'warning' ? 'text-yellow-400' : 
                item.type === 'success' ? 'text-green-400' : 
                'text-blue-400'
              }`}
            >
              [{item.timestamp}] {item.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DebugComponent;