const { ethers, network } = require('hardhat');
const assert = require('node:assert/strict');
const { deployLocal } = require('../scripts/deploy_local');
const { runDeposit } = require('../scripts/flow_local');

describe('POC4 - deposit fee double settlement', () => {
  it('a settled deposit fee cannot be settled twice', async () => {
    const d = await deployLocal();
    await runDeposit(d);            // request 0 executed, fee settled

    const { factoryFee, endpoint } = d.contracts;
    const requestId = 0;

    const state = await factoryFee.depositFees(requestId);
    console.log('  fee status after execution :', state.status.toString());
    console.log('  fee amount                 :', ethers.formatUnits(state.feeZAmount));
    console.log('  fee recipient              :', state.feeRecipient);
    assert.equal(state.status, 2n, 'status must be SETTLED(2)');

    // impersonate the endpoint, the only ENDPOINT_ROLE holder
    await network.provider.request({ method: 'hardhat_impersonateAccount', params: [endpoint.target] });
    await network.provider.send('hardhat_setBalance', [endpoint.target, '0x56BC75E2D63100000']);
    const ep = await ethers.getSigner(endpoint.target);

    const ret = await factoryFee.connect(ep).settleDepositFee.staticCall(requestId);
    console.log('  second settle returns      :', ret[0].toString(), ret[1]);
    assert.equal(ret[0], 0n, 'second settle must return 0 amount');
    assert.equal(ret[1], '0x0000000000000000000000000000000000000000', 'second settle must return zero address');

    // balance of the fee recipient must not move
    const before = await d.zToken.balanceOf(d.accounts.feeRecipient.address);
    await (await factoryFee.connect(ep).settleDepositFee(requestId)).wait();
    const after = await d.zToken.balanceOf(d.accounts.feeRecipient.address);
    console.log('  feeRecipient z before/after:', ethers.formatUnits(before), '/', ethers.formatUnits(after));
    assert.equal(before, after, 'no extra payout');
  });
});