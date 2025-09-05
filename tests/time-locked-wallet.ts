import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { TimeLockedWallet } from "../target/types/time_locked_wallet";
import { expect } from "chai";

describe("time-locked-wallet", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.TimeLockedWallet as Program<TimeLockedWallet>;
  const user = provider.wallet.publicKey;

  it("Creates a time lock", async () => {
    const [lockAccountPDA] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("lock"), user.toBuffer()],
      program.programId
    );

    const amount = new anchor.BN(1000000000); // 1 SOL
    const unlockTimestamp = new anchor.BN(Math.floor(Date.now() / 1000) + 3600); // 1 hour from now

    await program.methods
      .initializeLock(amount, unlockTimestamp)  
      .accounts({
        lockAccount: lockAccountPDA,
        user: user,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    const lockAccount = await program.account.lockAccount.fetch(lockAccountPDA);
    expect(lockAccount.owner.toString()).to.equal(user.toString());
    expect(lockAccount.amount.toString()).to.equal(amount.toString());
    expect(lockAccount.isWithdrawn).to.be.false;
  });

  it("Prevents early withdrawal", async () => {
    const [lockAccountPDA] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("lock"), user.toBuffer()],
      program.programId
    );

    try {
      await program.methods
        .withdraw()
        .accounts({
          lockAccount: lockAccountPDA,
          user: user,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .rpc();
      
      expect.fail("Should have failed");
    } catch (error) {
      expect(error.error.errorMessage).to.include("still locked");
    }
  });
});