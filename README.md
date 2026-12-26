# Safe & Treasury Sentinel | Safe multisig monitoring with n8n

A proposal appears in the Safe queue. The destination is familiar, but the operation is unusual and the amount is above the review limit. If the reason to pause lives in a chat thread, the next signer may only see another pending transaction.

I built Safe & Treasury Sentinel to put those reasons in an incident record a signer can review. It's an open-source n8n workflow for Safe multisig treasury monitoring. It reads Safe events and configuration, applies explicit rules, and records the findings in n8n Data Tables. An OpenAI model can explain the evidence, and Telegram alerts are optional. Signers keep control of approvals and execution.

The starter focuses on **one Safe on Ethereum mainnet**. It is a reference implementation, with reproducible offline policy tests. [Read the limits before using it with a live treasury](#what-has-been-verified).

## Try it in one minute

Clone the repository, or download and extract it from GitHub. From the repository root, run these commands with **Node.js 20 or later**. The replay uses Node's built-in modules and needs no n8n instance, wallet, or API credentials.

```sh
node --test test/policy-replay.test.cjs
node scripts/replay-policy.cjs
```

The commands run the embedded scenario generator and deterministic policy engine from the [workflow export](workflow/safe-treasury-sentinel.json). A fixed clock makes the replay repeatable. The test command runs four checks. The replay prints five results and an incident summary for the fifth case.

| Synthetic scenario | Result |
| --- | --- |
| Pending transfer above the value limit, to an unapproved destination | HIGH (90) |
| New delegate | CRITICAL (98) |
| Incoming ETH | INFO (10) |
| Chain reorganisation notice | HIGH (88) |
| High-value pending `DELEGATECALL` to an approved destination | CRITICAL (99) |

[Read the saved command output](docs/policy-replay-output.txt) and [inspect the four tests](test/policy-replay.test.cjs).

### Why does the fifth case matter?

The demo proposes a synthetic `DELEGATECALL` with a value of 2.5 ETH against a 1 ETH review threshold. The destination is on the approved list, so the operation and the value are the two reasons flagged. Before the fix, the value rule ran after the operation rule and changed the severity from `CRITICAL` to `HIGH` while leaving the score at 99. Both reasons were present, but someone scanning severity labels could miss the most urgent signal.

The same input now produces **CRITICAL (99)** and keeps both reasons. The sample next action is to pause signing and execution and ask a Safe specialist to check the target contract, decoded calldata and intended effects against the approved proposal. The replay also checks that a regular `CALL` to an approved destination is MEDIUM (58) at the exact threshold and HIGH (88) one wei above it. [See the regression fix and before-and-after test evidence](https://github.com/theweb3wizard/safe-treasury-sentinel/pull/1).

## How does the workflow make a finding?

| Entry point | What happens |
| --- | --- |
| Safe Infrastructure webhook | n8n authenticates the request, scopes it to the configured Safe and network, records the delivery ID to identify repeats, and uses the Safe Transaction Service to enrich the event where relevant. |
| 15-minute reconciliation | The workflow compares current Safe settings and delegate records with the saved baseline and checks pending proposals. It also retrieves token-balance entries. |
| Manual baseline capture | An authorised operator starts the capture after verifying the Safe's current configuration. n8n stores a reference copy for later comparisons. |
| Manual demo | `Run Demo Scenarios (No Blockchain Credentials Needed)` generates the five synthetic inputs and sends them through the same event policy node used by the offline replay. |

The deterministic rules set severity from the available evidence. Examples include an unapproved recipient, a native-value threshold breach, a pending `DELEGATECALL`, and changes to the Safe's owners or threshold. An incident can include the source, event or proposal details, the rule findings and, when available, a transaction explorer link. After the AI step, the workflow composes the incident for n8n Data Tables and can send a Telegram alert. [See the architecture and data tables](docs/ARCHITECTURE.md#data-tables).

### Where does human review begin?

An authorised treasury operator verifies the baseline before capture. The captured state is a snapshot, so its value depends on what the operator verified. The model receives a brief containing rule findings and event evidence, which can include treasury addresses, transaction fields and a raw event excerpt. The alert uses the policy node's severity and score. Model text can be wrong or unavailable. Review the underlying evidence before acting.

A severity label indicates that a configured rule fired. A score of 99 is a rule output, with no probabilistic interpretation. The workflow has no wallet signer and never needs a private key or seed phrase. [Read the trust boundaries and data access guidance](docs/SECURITY-AND-LIMITATIONS.md).

## How do I import and configure it in n8n?

Use an n8n instance with Code, HTTP Request, Data Tables and AI Agent nodes available, plus permission to configure workflows and credentials. For live reads, you also need access to a supported Safe Transaction Service network.

1. In the n8n editor, open the workflow menu and choose **Import JSON** or **Import from File**, depending on your version. Select [`workflow/safe-treasury-sentinel.json`](workflow/safe-treasury-sentinel.json), save it and leave it inactive while you configure it. [n8n import and export guide](https://docs.n8n.io/workflows/export-import/)
2. Open **Configuration & Input Router - EDIT SAFE SETTINGS HERE**. Replace the Safe address placeholder, verify the network, service URL and explorer URL, and set your approved recipients, native-value limit and pending-proposal age. The starter uses chain ID `1`, a 1 ETH limit in wei and a 24-hour age. The recipient list starts empty. For another network, verify Safe support and update the chain ID and both URLs together.
3. Assign the Safe API HTTP Header Auth credential for your endpoint and plan. Assign an OpenAI credential to **OpenAI Chat Model - Connect Your Credential** if you are testing the full demo or incident path. Configure Telegram credentials and the chat ID only if you need that channel. Notifications start disabled.
4. Verify that the Safe API reads return data for the intended Safe. Have an authorised operator independently check the owners, threshold, modules, guards, delegates, fallback handler and master copy. Then run **Capture Approved Treasury Baseline** and inspect the row in `SafeSentinelBaselines`.
5. If you need live events, configure the **Safe Infrastructure Webhook** header credential and test that Safe or your approved gateway sends the expected header. Safe's webhook feature requires a paid plan, an API key and a publicly reachable HTTPS endpoint. [Safe webhook overview](https://docs.safe.global/core-api/webhooks-overview) · [Safe webhook setup](https://docs.safe.global/core-api/webhooks-setup)
6. Run the synthetic demo and inspect its outputs. In a controlled environment, verify event delivery, duplicate handling, failure recovery and any Telegram destination you enable. Use the [setup guide](docs/SETUP.md) and [testing checklist](docs/TESTING.md) before activating live monitoring.

Keep keys and tokens in n8n Credentials. Restrict access to executions and Data Tables because they can contain treasury data. Use least-privilege access, keep secrets and private operational details out of Git, screenshots and public logs, and rotate exposed credentials.

## What has been verified?

The merged change passed **four offline tests**. The replay runs the two embedded Code nodes, and the workflow JSON was checked against the prior export for node IDs and connections. The full n8n demo continues to the AI Agent and needs a model credential. The offline result covers neither that stage nor live Safe API calls, webhook delivery, Data Tables or Telegram. [See the test scope and rollback instructions](docs/TESTING.md#a-synthetic-demonstration).

### Current limitations

The current webhook path acknowledges a delivery before all downstream work finishes. A later failure can leave a recorded delivery without a completed incident. The delivery ledger and execution history help trace it, but automatic replay and recovery are incomplete. The 15-minute poll provides a scheduled check, with no guarantee of detection within that interval. Recipient lists need maintenance, and the rules cover selected cases. Historical balance deltas, fiat valuation, a standalone dashboard and PDF reports are outside this version's scope. This is a reference implementation. Live integration testing, an independent security audit and an operational readiness review are separate steps. [Read the security and limitations guide](docs/SECURITY-AND-LIMITATIONS.md#webhook-and-replay-limitation).

## Who is this useful for?

- **DAO treasury operators** who want a review trail for unusual payment proposals or a new delegate.
- **Protocol operations teams** that need to check for changes to owners, thresholds, modules or guards against a reference they approved.
- **n8n builders** who want to see how deterministic policy, AI-written explanations and human review fit together in a Web3 workflow.

## Documentation and contributions

- [Setup and configuration](docs/SETUP.md) · [Workflow architecture](docs/ARCHITECTURE.md) · [Testing checklist](docs/TESTING.md) · [Security and limitations](docs/SECURITY-AND-LIMITATIONS.md)
- [n8n documentation](https://docs.n8n.io/) · [n8n Data Tables](https://docs.n8n.io/data/data-tables/) · [n8n AI Agent](https://docs.n8n.io/integrations/builtin/cluster-nodes/root-nodes/n8n-nodes-langchain.agent/)
- [Safe Infrastructure](https://docs.safe.global/core-api/api-overview) · [Safe Transaction Service](https://docs.safe.global/core-api/transaction-service-overview)

If you report a policy issue or propose a rule change, include a synthetic event, the expected severity and reasons, and the actual output. A reproducible example lets others check the behavior without access to your treasury. Remove credentials, private webhook URLs and treasury identifiers before sharing.

## License

[MIT License](LICENSE). Copyright 2026 The Web3 Wizard. Third-party APIs, services and trademarks are subject to their own terms.

## About Khalid | The Web3 Wizard

I'm **Khalid Murtala Abdullahi**, also known as **Khalid | The Web3 Wizard**. I build Web3 automation for protocol and DAO operations. I built and documented this project as part of Spellbook.

[Website](https://www.theweb3wizard.xyz/) · [GitHub](https://github.com/theweb3wizard) · [LinkedIn](https://www.linkedin.com/in/theweb3wizard00)

If your team is working through a similar Safe monitoring problem, you can find me on my [services page](https://www.theweb3wizard.xyz/services).
