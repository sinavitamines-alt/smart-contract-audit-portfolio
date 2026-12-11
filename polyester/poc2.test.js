const { ethers } = require('hardhat');
const assert = require('node:assert/strict');
const { deployLocal } = require('../scripts/deploy_local');
const { runDeposit, runWithdrawal } = require('../scripts/flow_local');

const fmt = (x) => ethers.formatUnits(x, 18);

async function snapshot(d, label) {
  const fa = d.contracts.fundingAccount;
  const poolZ = await fa.poolZBalances(d.zToken.target);
  const realZ = await d.zToken.balanceOf(fa.target);
  const poolU = await fa.poolUBalances(d.uAssetId);
  const uUser = await fa.accountUBalances(d.accounts.user.address, d.uAssetId);
  const uFee  = await fa.accountUBalances(d.accounts.feeRecipient.address, d.uAssetId);
  console.log(`[${label}] poolZ=${fmt(poolZ)} realZ=${fmt(realZ)} poolU=${fmt(poolU)} uUser=${fmt(uUser)} uFee=${fmt(uFee)}`);
  return { poolZ, realZ, poolU, uUser, uFee };
}

describe('POC2 - internal ledger vs real balance', () => {
  it('poolZBalances equals the real zToken balance through the whole lifecycle', async () => {
    const d = await deployLocal();
    await runDeposit(d);
    await runWithdrawal(d);

    let s = await snapshot(d, 'after flow');
    assert.equal(s.poolZ, s.realZ, 'after flow: poolZ != realZ');
    assert.equal(s.uUser + s.uFee, s.poolU, 'after flow: u credits != poolU');

    const fee = d.accounts.feeRecipient;
    const feeZ = await d.zToken.balanceOf(fee.address);
    await d.zToken.connect(fee).approve(d.contracts.fundingAccount.target, feeZ);
    await d.contracts.fundingAccount.connect(fee).deposit(d.zToken.target, feeZ);

    s = await snapshot(d, 'after fee deposit');
    assert.equal(s.poolZ, s.realZ, 'after fee deposit: poolZ != realZ');
    assert.equal(s.uUser + s.uFee, s.poolU, 'after fee deposit: u credits != poolU');

    const amount = ethers.parseUnits('40', 18);
    await d.contracts.fundingAccount.connect(d.accounts.user).withdraw(d.zToken.target, amount);

    s = await snapshot(d, 'after user withdraw');
    assert.equal(s.poolZ, s.realZ, 'after withdraw: poolZ != realZ');
    assert.equal(s.uUser + s.uFee, s.poolU, 'after withdraw: u credits != poolU');
  });
});