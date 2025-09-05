use anchor_lang::prelude::*;

declare_id!("4kLQvMneURB7WB8q1DFWtSEtiCYbgxzmKVS6Tx6br3LX");

#[program]
pub mod time_locked_wallet {
    use super::*;

    pub fn initialize_lock(
        ctx: Context<InitializeLock>,
        amount: u64,
        unlock_timestamp: i64,
    ) -> Result<()> {
        let lock_account = &mut ctx.accounts.lock_account;
        let clock = Clock::get()?;

        require!(unlock_timestamp > clock.unix_timestamp, ErrorCode::InvalidUnlockTime);
        require!(amount > 0, ErrorCode::InvalidAmount);

        lock_account.owner = ctx.accounts.user.key();
        lock_account.amount = amount;
        lock_account.unlock_timestamp = unlock_timestamp;
        lock_account.is_withdrawn = false;
        lock_account.bump = ctx.bumps.lock_account;

        // Transfer SOL to the PDA
        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            anchor_lang::system_program::Transfer {
                from: ctx.accounts.user.to_account_info(),
                to: ctx.accounts.lock_account.to_account_info(),
            },
        );
        anchor_lang::system_program::transfer(cpi_context, amount)?;

        emit!(LockCreated {
            owner: ctx.accounts.user.key(),
            amount,
            unlock_timestamp,
        });

        Ok(())
    }

    pub fn withdraw(ctx: Context<Withdraw>) -> Result<()> {
        let lock_account = &mut ctx.accounts.lock_account;
        let clock = Clock::get()?;

        require!(!lock_account.is_withdrawn, ErrorCode::AlreadyWithdrawn);
        require!(clock.unix_timestamp >= lock_account.unlock_timestamp, ErrorCode::StillLocked);
        require!(lock_account.owner == ctx.accounts.user.key(), ErrorCode::Unauthorized);

        let amount = lock_account.amount;
        lock_account.is_withdrawn = true;

        // Transfer SOL back to user
        **ctx.accounts.lock_account.to_account_info().try_borrow_mut_lamports()? -= amount;
        **ctx.accounts.user.to_account_info().try_borrow_mut_lamports()? += amount;

        emit!(FundsWithdrawn {
            owner: ctx.accounts.user.key(),
            amount,
        });

        Ok(())
    }

    pub fn get_lock_info(ctx: Context<GetLockInfo>) -> Result<()> {
        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(amount: u64, unlock_timestamp: i64)]
pub struct InitializeLock<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + LockAccount::INIT_SPACE,
        seeds = [b"lock", user.key().as_ref()],
        bump
    )]
    pub lock_account: Account<'info, LockAccount>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(
        mut,
        seeds = [b"lock", user.key().as_ref()],
        bump = lock_account.bump
    )]
    pub lock_account: Account<'info, LockAccount>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct GetLockInfo<'info> {
    #[account(
        seeds = [b"lock", user.key().as_ref()],
        bump = lock_account.bump
    )]
    pub lock_account: Account<'info, LockAccount>,
    pub user: Signer<'info>,
}

#[account]
#[derive(InitSpace)]
pub struct LockAccount {
    pub owner: Pubkey,
    pub amount: u64,
    pub unlock_timestamp: i64,
    pub is_withdrawn: bool,
    pub bump: u8,
}

#[event]
pub struct LockCreated {
    pub owner: Pubkey,
    pub amount: u64,
    pub unlock_timestamp: i64,
}

#[event]
pub struct FundsWithdrawn {
    pub owner: Pubkey,
    pub amount: u64,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Unlock timestamp must be in the future")]
    InvalidUnlockTime,
    #[msg("Amount must be greater than 0")]
    InvalidAmount,
    #[msg("Funds have already been withdrawn")]
    AlreadyWithdrawn,
    #[msg("Funds are still locked")]
    StillLocked,
    #[msg("Unauthorized access")]
    Unauthorized,
}