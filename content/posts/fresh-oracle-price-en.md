---
title: "The price just updated. Why did the system approve too much borrowing?"
summary: "Testing a simple lending model with an AI agent: a fresh price passes both checks but still approves too much borrowing."
date: "2026-09-16"
draft: false
lang: en
translation_key: fresh-oracle-price
series: "DeFi Risk Lab"
series_order: 1
tags: [DeFi, Oracles, Build Notes]
---

I've been working on a project that combines AI agents with DeFi. The idea is to let an agent generate test cases for a simplified lending system and see whether it can find a loan that the system approves even though it should not.

I'm still learning this area, so I started with an example I could work through myself. This post focuses on that example. I'll write more about the implementation and testing as I continue building it.

The question is simple: if a price just updated and hasn't changed much from the previous price, is it safe to use it to calculate how much someone can borrow?

## How much should the user be able to borrow?

In my model, the user has collateral worth $150. Collateral is the asset they put up to back their loan. The system lets them borrow up to 70% of its value. This is the loan-to-value limit, or [LTV limit](https://aave.com/help/borrowing/borrow-tokens).

That gives a total borrowing limit of:

```text
150 × 70% = 105
```

If the user already owes $100, they can only borrow another $5. The $105 is the total limit, not the amount they can still borrow.

But how does the system know the collateral is worth $150? In this model, it reads a price from an [oracle](https://ethereum.org/developers/docs/oracles/) and uses that number to calculate the limit. For this example, think of the oracle as the mechanism that supplies a price to the program.

To test what happens when that price is wrong, I keep two separate values: the price reported by the oracle and a reference price set by the experiment. The lending logic only sees the reported price. The reference price is used separately to check the result.

There is no live market data or real money here. I'm using dollars to make the test numbers easier to follow.

## Why didn't the checks catch it?

This version has two checks. It rejects a price if it is more than 60 seconds old, or if it differs by more than 15% from the previously accepted price. These are settings in my experiment, not rules that every lending platform uses.

Now suppose the reference price is still $150, and the previously accepted price was also $150. But the new oracle price is $158. It has just updated, and the user asks to borrow another $10.

The system checks the age first. The price is 0 seconds old, so it passes.

Then it checks how much the price changed:

```text
(158 - 150) ÷ 150 ≈ 5.33%
```

That's below 15%, so it passes too.

Finally, the system calculates the borrowing limit using $158:

```text
Total borrowing limit: 158 × 70% = 110.6
Debt after borrowing: 100 + 10 = 110
```

The debt is below $110.60, so the system approves the loan.

But the reference price is still $150. Based on that price, the limit should only be $105. The user should have been able to borrow another $5, but the system allowed $10. It approved $5 more than it should have.

| Price used to calculate the limit | Total borrowing limit | Is $110 of debt over the limit? |
| --- | ---: | --- |
| Reference price of $150 | $105 | Yes, by $5 |
| Oracle price of $158 | $110.60 | No |

This is the problem I wanted to test. Both checks ran and passed as designed, but the price could still be wrong.

The age check tells us how recent the price is. The change check tells us how far it moved from the previous price. Neither tells us whether the price matches the reference value in the experiment.

## Does that mean the system already lost money?

No. This is an important distinction.

The collateral is still worth $150, and the debt is $110. The debt has not exceeded the collateral's value, so bad debt in this model is zero.

The borrowing limit and [liquidation threshold](https://aave.com/help/borrowing/liquidations) are also separate. I set the borrowing limit at 70% and the liquidation threshold at 80%. The debt is now about 73.3% of the collateral's reference value. It is over the borrowing limit, but it has not reached the liquidation threshold.

So the result is that the system approved borrowing beyond the limit calculated from the reference price. It does not show a financial loss, and it is not a finding about a real lending platform.

## What did the agent actually do?

The agent proposed the inputs: a reported price of 158, a reference price of 150, and an additional loan of 10. The program then executed the scenario, and separate checking logic evaluated whether the limit had been exceeded.

I don't want to rely only on a model saying that something might be risky. I want to be able to take its inputs, run them through the program again, and get the same result.

This case is saved as JSON and can be replayed without calling the model again. I also ran the compiled Solidity contract in a local [EVM](https://ethereum.org/developers/docs/evm/) environment. It approved the same loan, and the external check found the same limit violation. This was still a local test, not a mainnet transaction.

So far, the live model test only involved three calls, and two returned the same scenario. That is not enough to say the agent is better than other testing methods. The repeated case also does not count as two separate findings.

## What I want to try next

This example confirms one thing: a recently updated price with a small change can still produce the wrong borrowing limit.

Next, I want to vary the two numbers in the example. I'll try reported prices from 150 to 160 and additional borrowing amounts from 1 to 12. Then I can check which combinations get approved and which of those exceed the limit based on the reference price.

That should help me understand the range where this happens, instead of only looking at one case.

That part is not finished yet. I'll cover the results in a later post, along with how I check whether the Python model and Solidity contract behave consistently.

---

## Look at the test files

[Download the test files (ZIP)](/static/downloads/oracle-case-evidence.zip), including the input, saved result, and a short guide to the numbers. You can also view the [test case (JSON)](/static/downloads/oracle-case/case-0001.json) and [local contract replay summary (JSON)](/static/downloads/oracle-case/evm-replay-summary.json) separately.

These files let you inspect the recorded result and check the arithmetic. They do not include the code needed to run the experiment yourself; the source is not public yet. A replay status of `passed` means the Python and Solidity results agreed, not that the loan was safe.

This is a simplified experiment with one position and a controllable oracle. It does not model a full market, transaction costs, or interactions between multiple users.
