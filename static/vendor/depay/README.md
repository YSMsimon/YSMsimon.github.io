# DePay Widgets

Vendored MIT-licensed browser bundle, version 13.0.45.
Source: https://github.com/DePayFi/widgets
Commit: f9856f3ff1163d52fd0084a37291a4312e67e5eb
Original file: dist/umd/index.bundle.js
The bundle is unmodified; LICENSE is included alongside it.

The Sponsor button loads this file on demand and calls `Payment` with an
unmanaged `accept` configuration. It does not use DePay account registration,
managed integration IDs, payment links, or configured platform fees.
Gas and any exchange fees/slippage still apply.

Only Base USDC is configured as the receiving asset: this address was verified
in Simon's OKX Wallet. Additional networks must have their receiving addresses
verified before being added. Other supported payment tokens may be converted
to USDC by the widget on Base; this is not cross-chain bridging.

The widget uses external RPC, token and pricing services at runtime. Vendoring
the JavaScript does not make payment routing offline or fully self-contained.
