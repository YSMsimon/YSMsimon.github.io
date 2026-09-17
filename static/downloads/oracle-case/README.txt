Blog 01: Fresh oracle price example

Contents
  case-0001.json: saved input, Python trace, and finding.
  evm-replay-summary.json: saved local Solidity replay summary.

Manual check
  Reference price: 150
  Reported price: 158
  Collateral: 1
  Existing debt: 100
  Additional borrowing: 10
  LTV limit: 70%
  Reference borrowing limit: 105
  Reported-price borrowing limit: 110.6
  Final debt: 110
  Excess above reference limit: 5
  Bad debt: 0

The reported price is fresh and differs from the previous price of 150
by about 5.33%, within the experiment's 15% deviation limit.
The saved finding is true_ltv_exceeded, not a liquidation or realized loss.

The replay summary's "passed" means the Python and local EVM replay agreed.
It does not mean that the approved borrowing was safe.
Its source_sha256 identifies the included case-0001.json file.

These files are saved evidence, not a runnable software distribution.
They let you inspect the inputs and recorded result and check the arithmetic.
Independent execution requires the project source, which is not public yet.
No API keys, model request logs, or application source code are included.

Scope: one position, default configuration, controllable oracle, local EVM.
No full market, transaction costs, interest, or multi-user interactions.
