const { ethers } = require('hardhat');
const assert = require('node:assert/strict');
const { deployLocal } = require('../scripts/deploy_local');
const { runDeposit } = require('../scripts/flow_local');

describe('POC1 - fee mint accounting', () => {
  it('fee recipient gets zTokens but no uAsset credit', async () => {
    const d = await deployLocal();
    await runDeposit(d);
    const { fundingAccount } = d.contracts;
    const { user, feeRecipient } = d.accounts;

    const userU = await fundingAccount.accountUBalances(user.address, d.uAssetId);
    const feeU  = await fundingAccount.accountUBalances(feeRecipient.address, d.uAssetId);
    const poolU = await fundingAccount.poolUBalances(d.uAssetId);
    const zInFa = await d.zToken.balanceOf(fundingAccount.target);
    const zFee  = await d.zToken.balanceOf(feeRecipient.address);

    console.log('user uAsset      :', ethers.formatUnits(userU));
    console.log('feeRecipient uAsset:', ethers.formatUnits(feeU));
    console.log('pool uAsset      :', ethers.formatUnits(poolU));
    console.log('fundingAccount z :', ethers.formatUnits(zInFa));
    console.log('feeRecipient z   :', ethers.formatUnits(zFee));

    assert.equal(userU + feeU, poolU, 'credits must equal pool');
    assert.equal(zInFa + zFee, await d.zToken.totalSupply(), 'zTokens must be conserved');
  });
});