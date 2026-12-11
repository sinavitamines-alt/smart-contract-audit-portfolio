const { ethers } = require('hardhat');
const assert = require('node:assert/strict');
const { deployLocal, encodeText, send } = require('../scripts/deploy_local');
const { runDeposit } = require('../scripts/flow_local');

const ZERO = '0x0000000000000000000000000000000000000000';

async function expectRevert(fn, label) {
  try { await fn(); } catch (e) { console.log(`  revert OK -> ${label}`); return; }
  throw new Error(`NO REVERT: ${label}`);
}

describe('POC3 - retired deposit address', () => {
  it('a retired deposit address cannot be resolved nor used for a deposit', async () => {
    const d = await deployLocal();
    await runDeposit(d);   // creates the deposit key user -> depositWallet

    const { factoryKey, depositBatchRouter, endpoint } = d.contracts;
    const { user, relayer, retirer, depositWallet, sender, validators } = d.accounts;
    const depAddr = encodeText(depositWallet.address);

    const before = await factoryKey.resolveAccount(d.chainId, depAddr);
    console.log('  resolveAccount before retire:', before);
    assert.equal(before.toLowerCase(), user.address.toLowerCase());

    await factoryKey.connect(retirer).retireDepositAddress(d.chainId, depAddr);

    const after = await factoryKey.resolveAccount(d.chainId, depAddr);
    console.log('  resolveAccount after retire :', after);
    assert.equal(after, ZERO, 'retired address must resolve to 0');
    assert.equal(await factoryKey.isDepositAddressRetired(depAddr), true);

    // re-creating the same retired address must fail
    await expectRevert(
      () => factoryKey.createDepositAddress(d.chainId, user.address, depAddr),
      'createDepositAddress on a retired address'
    );

    // a deposit request to the retired address must fail
    const requestId = await endpoint.totalRequests();
    const request = {
      chainId: d.chainId,
      zToken: d.zToken.target,
      sourceAddress: encodeText(sender.address),
      depositAddress: depAddr,
      zAmount: ethers.parseUnits('10', 18),
      sourceHashTx: encodeText('0x' + '11'.repeat(32)),
      sourceHashIndex: 0,
    };
    await expectRevert(
      () => depositBatchRouter.connect(relayer).reqDepositZTokens([request], true),
      'reqDepositZTokens to a retired address'
    );
  });
});