# Safe & Treasury Sentinel

**A Web3 treasury monitoring and Safe multisig security-operations proof built with n8n.**

The Safe & Treasury Sentinel is an n8n workflow designed to help DAO, protocol, and Web3 finance teams keep track of important Safe multisig activity without asking a person to watch wallets, pending proposals, configuration changes, and alerts all day.

It receives Safe events, enriches them with transaction information, checks activity against a manually approved treasury baseline and configurable rules, asks an AI model to explain the evidence, records incidents in n8n Data Tables, and can send alerts to Telegram.

> **Important:** This repository is a proof of capability and a reference implementation. The workflow has been imported into an n8n canvas and structurally reviewed, but this public version has not been verified against a live Safe, live webhook delivery, or live notification credentials. It is not a security audit, a guarantee against treasury loss, or a production-readiness certification. Read [Current limitations](#current-limitations) before relying on it.

---

## At a glance

| | Details |
|---|---|
| **Project** | Safe & Treasury Sentinel |
| **Category** | Web3 treasury monitoring, multisig monitoring, blockchain operations automation |
| **Workflow platform** | [n8n](https://n8n.io/) |
| **Blockchain integration** | [Safe Infrastructure / Safe Transaction Service](https://docs.safe.global/core-api/transaction-service-overview) |
| **AI layer** | n8n AI Agent node connected to an OpenAI Chat Model |
| **Persistent workflow records** | n8n Data Tables |
| **Optional notifications** | Telegram |
| **Current configuration** | One Safe on Ethereum mainnet (`chainId: 1`) |
| **Schedule** | Treasury reconciliation every 15 minutes |
| **Signing authority** | None — the workflow does not sign or execute transactions |
| **Maintained by** | [The Web3 Wizard](https://www.theweb3wizard.xyz/) · [Spellbook](https://spellbook.theweb3wizard.xyz/) |

## The problem this project is designed to solve

A multisig treasury is supposed to distribute control. But the day-to-day work of watching it can still depend on a small number of people paying constant attention.

A treasury operator may have to open Safe, inspect pending proposals, check who owns the wallet, compare the signing threshold with the expected setup, review unfamiliar destinations, follow incoming and outgoing transfers, check whether a delegate or module changed, and then explain important activity to the rest of the team.

That work is easy to underestimate. It is also easy for important context to become scattered across Safe, block explorers, team chats, spreadsheets, and someone's memory.

The problem is not simply that teams need another notification. They need a repeatable way to:

- notice relevant treasury activity;
- retrieve enough information to understand what happened;
- compare the activity with rules the organisation has approved;
- distinguish routine activity from something that deserves attention;
- preserve an incident record; and
- send a useful explanation to the people responsible for review.

A treasury manager should not have to spend the whole day refreshing pages and manually copying transaction details just to maintain basic visibility.

## What the Sentinel does

The Safe & Treasury Sentinel automates a defined part of treasury operations: **continuous Safe multisig activity monitoring, basic policy checks, incident recording, and operator notification.**

It combines ordinary n8n workflow logic with an AI Agent. The workflow performs event intake, API requests, configuration comparisons, policy checks, and record-keeping. The AI Agent receives the structured findings and explains them in plain language for a treasury operator.

### 1. Receives Safe events

The workflow exposes a webhook intended to receive Safe Infrastructure event notifications. It checks the configured Safe address and chain, normalises the event, and uses a delivery identifier to recognise repeat deliveries.

The workflow includes handling paths for event types such as:

- pending multisig transactions;
- transaction confirmations and executions;
- incoming and outgoing ETH transfers;
- incoming and outgoing token transfers;
- delegate additions, updates, and removals;
- module transactions; and
- blockchain reorganisation notices.

The exact fields available depend on the event type. Where a notification does not include enough information, the workflow requests additional details from the Safe Transaction Service.

### 2. Checks the treasury on a schedule

A scheduled trigger runs every 15 minutes. It retrieves the configured Safe state, pending multisig transactions, delegate information, and current token-balance entries from the Safe Transaction Service.

The workflow compares selected Safe configuration values against a baseline captured by a human operator. The comparison covers:

- Safe owners;
- signing threshold;
- enabled modules;
- delegate registry;
- guard;
- module guard;
- fallback handler; and
- Safe implementation / master copy.

It also checks configured pending-transaction rules, including destination allow-list status, `DELEGATECALL` operation, transaction age, and a configured native-asset value threshold.

### 3. Applies deterministic rules first

The workflow does not ask an LLM to decide whether every event is suspicious. It uses explicit rules to assign an initial severity and risk score.

The current rule set can flag examples such as:

- an owner or threshold change relative to the approved baseline;
- a changed delegate or module configuration;
- a pending transaction to a destination not in the approved-recipient list;
- a pending or executed `DELEGATECALL` transaction;
- a native-value transaction above the configured threshold;
- a failed execution;
- a long-pending proposal; or
- a detected chain reorganisation.

An alert is an **indicator that needs the appropriate review**, not proof that a person or transaction is malicious. A policy rule can also generate false positives when the organisation has not kept its approved configuration or recipient list up to date.

### 4. Uses an AI Agent to explain the evidence

The n8n AI Agent receives the structured facts and the severity assigned by the deterministic policy engine. It is instructed to:

- explain what the available evidence shows;
- point out information that is missing;
- suggest a short human-review checklist; and
- avoid inventing facts or downgrading the deterministic severity.

The AI layer is an explanation assistant. It does not authorise transactions, move funds, sign messages, change Safe configuration, or replace the treasury signers.

### 5. Records incidents and can notify the team

The workflow creates and updates incident records in an n8n Data Table. The record can include the Safe address, chain, event type, severity, risk score, summary, AI explanation, transaction hash, recipient, raw event, timestamp, and review-required flag.

Telegram notification is included as an optional output. It is disabled in the starter configuration and must be connected and explicitly enabled before alerts are sent.

---

## How the workflow runs

There are three ways to start parts of the workflow:

| Trigger | Purpose | When it runs |
|---|---|---|
| **Safe Infrastructure Webhook** | Process a new Safe event | When Safe sends an event to the configured webhook URL |
| **15-minute Schedule Trigger** | Reconcile the treasury's current state | Automatically every 15 minutes while the workflow is active |
| **Manual baseline / demo triggers** | Capture a reference configuration or run synthetic examples | When an operator starts the relevant manual trigger |

### End-to-end flow

```mermaid
flowchart TD
    A[Safe event webhook] --> B[Validate and normalise event]
    B --> C[Check delivery identifier]
    C --> D[Retrieve Safe and transaction details]
    D --> E[Deterministic policy engine]
    E --> G[Prepare evidence-led brief]

    F[15-minute schedule] --> H[Retrieve Safe state, pending proposals, delegates and balances]
    H --> I[Compare configuration with approved baseline]
    I --> G

    J[Manual demo trigger] --> K[Generate synthetic scenarios]
    K --> E

    G --> L[AI incident analyst]
    L --> M[Compose operator alert]
    M --> N[Write incident to n8n Data Table]
    N --> O{Notifications enabled?}
    O -->|Yes| P[Send Telegram alert]
    O -->|No| Q[End]
    P --> Q
```

### What happens from the first event to the final alert?

1. **An event arrives.** Safe sends a POST request to the n8n webhook endpoint.
2. **The workflow checks its scope.** It validates the event type, configured Safe address, and chain ID.
3. **It prevents simple duplicate processing.** A delivery ledger is used to identify a delivery that has already been recorded.
4. **It retrieves missing context.** The workflow calls Safe Transaction Service endpoints to obtain current Safe state, pending proposals, and full transaction or transfer details where applicable.
5. **Rules evaluate the evidence.** The deterministic policy engine checks the event against configured rules and assigns a severity.
6. **The AI Agent writes an explanation.** It receives the evidence and policy result and produces a concise operator briefing.
7. **The incident is stored.** The workflow writes or updates a structured incident record in n8n Data Tables.
8. **The team can be notified.** If Telegram notifications have been configured and enabled, the workflow sends the alert to the configured chat.

The scheduled path follows the same general analysis and recording process, but begins by retrieving the current Safe state and comparing it with the saved baseline.

---

## What a treasury operator sees

This repository does **not** include a separate web dashboard. The current operator-facing outputs are:

1. **n8n execution history** — to inspect whether a workflow execution succeeded or failed and inspect the node outputs available in n8n.
2. **n8n Data Tables** — to review saved baseline, delivery, and incident records.
3. **Telegram alerts** — optional messages containing the severity, Safe address, event details, rule findings, AI briefing, and transaction explorer link where available.

A dedicated dashboard could be built as a separate user interface later. It could read the incident records and show wallet status, balances, pending transactions, alerts, incident history, and monitoring health in one place. That dashboard is a future enhancement, not a feature of the current JSON workflow.

The current workflow also creates structured incident records rather than polished PDF or email reports. Daily digest reports, downloadable incident reports, and a dashboard are not included in this version.

---

## What it can automate — and what stays human

The goal is to reduce manual monitoring work, not to give an AI model control over treasury funds.

| Work | Sentinel | Human |
|---|---|---|
| Receive configured Safe event notifications | Automates | Oversees integration health |
| Retrieve Safe and transaction data | Automates | Investigates provider/data gaps |
| Compare selected Safe configuration with a baseline | Automates | Verifies and approves the baseline |
| Apply configured recipient and transaction rules | Automates | Maintains approved recipients and policy thresholds |
| Create incident records | Automates | Reviews and closes incidents outside the current workflow |
| Explain evidence and missing information | AI-assisted | Makes the final interpretation |
| Decide whether a transaction is legitimate | Does not decide | Responsible signers / treasury team |
| Approve, sign, cancel, or execute a transaction | Does not do this | Authorised Safe owners |
| Change security policy or access permissions | Does not do this | Authorised organisation personnel |

The intended benefit is that the team spends less time collecting and formatting information and more time reviewing the exceptions that need judgement.

**No percentage of work saved or detection accuracy is claimed here.** The amount of automation and its reliability must be measured in a configured environment using representative events and an agreed test plan.

---

## Who this is for

The project is relevant to teams that use Safe multisig wallets and need clearer operational visibility:

- DAO treasury managers and multisig signers;
- Web3 protocol finance and operations leads;
- founders responsible for a protocol treasury;
- ecosystem and grants teams overseeing treasury activity;
- Web3 security and operations teams; and
- organisations that need a repeatable record of treasury events and exceptions.

It is especially relevant when several people share responsibility for a treasury and important activity is currently reviewed manually across Safe, block explorers, chat messages, and spreadsheets.

### If this sounds familiar

Maybe your team has a multisig precisely because you do not want one person to control the treasury. But that does not automatically solve the monitoring problem.

Someone still has to notice a new proposal, understand its destination, compare the transaction with the team's expectations, follow a configuration change, and tell the right people what happened. When that person is busy, offline, or relying on scattered notifications, the process becomes harder to manage consistently.

The Sentinel demonstrates one way to make that monitoring process more systematic: collect the evidence, apply the rules, create a record, and deliver a readable alert — while leaving financial authority with your team.

If your organisation needs a version tailored to its Safe setup, chains, policies, alert channels, or internal systems, contact [Spellbook by The Web3 Wizard](https://spellbook.theweb3wizard.xyz/) to discuss a custom Web3 automation build.

---

## Repository contents

```text
safe-treasury-sentinel/
├── README.md
├── LICENSE
├── .gitignore
├── workflow/
│   └── safe-treasury-sentinel.json
└── docs/
    ├── ARCHITECTURE.md
    ├── SETUP.md
    ├── TESTING.md
    └── SECURITY-AND-LIMITATIONS.md
```

The only workflow JSON you need to import is:

**`workflow/safe-treasury-sentinel.json`**

The other files are documentation. There are no additional workflow JSON files or linked sub-workflows in this repository.

---

## Installation: import the workflow into n8n

### Requirements

- An n8n instance with the required built-in nodes available.
- Access to a Safe supported by the configured Safe Transaction Service network.
- A publicly reachable HTTPS URL for the n8n webhook if you want to receive live Safe webhook events. Safe webhooks are a paid Safe Infrastructure feature and require a plan/API key that includes them.
- An OpenAI API credential for the AI incident explanation node.
- A Telegram bot and chat ID only if you want Telegram notifications.
- Permission to configure webhook and HTTP Header Auth credentials in your n8n instance.

### Import steps

1. Clone or download this repository.
2. Open your n8n instance.
3. Create a new workflow or open the workflow menu in the editor.
4. Choose **Import from File**.
5. Select `workflow/safe-treasury-sentinel.json`.
6. Save the imported workflow.
7. Open `docs/SETUP.md` and complete the configuration steps before activating it.

n8n documents workflow JSON import in its [Export and import guide](https://docs.n8n.io/workflows/export-import/).

> Importing the JSON creates the workflow definition. It does not create external accounts, supply API credentials, configure a Safe webhook subscription, or verify that the workflow can reach your services.

---

## Configuration overview

The main configuration is centralised in the node named:

**`Configuration & Input Router - EDIT SAFE SETTINGS HERE`**

The starter JSON contains placeholders and an Ethereum mainnet-oriented configuration. Before enabling live processing, review at least these values:

| Setting | What it controls | Starter value / action |
|---|---|---|
| `safeAddress` | Safe to monitor | Replace `REPLACE_WITH_YOUR_SAFE_ADDRESS` with the verified Safe address |
| `chainId` | EVM network identifier | `1` for Ethereum mainnet; update consistently for another supported network |
| `serviceBaseUrl` | Safe Transaction Service API base | Ethereum mainnet path is prefilled; verify the correct service URL for the selected network |
| `explorerBaseUrl` | Transaction explorer links | Ethereum mainnet Etherscan URL is prefilled; change for another network |
| `approvedRecipients` | Known destinations | Add only addresses that the organisation has independently verified |
| `maxNativeTransferWei` | Native-asset value threshold | Starter value is `1 ETH` expressed in wei; set a policy that fits the organisation |
| `pendingAgeHours` | Age after which a pending transaction is flagged | Starter value is 24 hours |
| `notificationsEnabled` | Turns Telegram alert output on or off | `false` by default |
| `telegramChatId` | Destination Telegram chat | Replace only when Telegram is configured |

Do not simply change the chain ID and assume the workflow supports every EVM network. Confirm that Safe Infrastructure supports the network and that the matching service URL, explorer URL, API behaviour, and event configuration are correct.

More detailed instructions are in [`docs/SETUP.md`](docs/SETUP.md).

---

## First-run checklist

Before activating live monitoring:

- [ ] Import the workflow and confirm the nodes load without missing-node warnings.
- [ ] Review the configuration node and set the correct Safe address and network.
- [ ] Create or assign the required n8n credentials.
- [ ] Verify that the Safe API requests return the expected Safe and transaction data.
- [ ] Run **Capture Approved Treasury Baseline** only after an authorised person has independently checked the Safe's current owners, threshold, modules, guards, and delegates.
- [ ] Review the baseline row created in the `SafeSentinelBaselines` Data Table.
- [ ] Run the synthetic demo trigger and inspect the outputs.
- [ ] Configure and test Telegram separately if alerts are required.
- [ ] Configure Safe's webhook subscription and verify that a real event reaches the n8n webhook.
- [ ] Test failure, duplicate delivery, and recovery behaviour before relying on the workflow.
- [ ] Only activate live scheduled monitoring after the above checks have passed.

See [`docs/TESTING.md`](docs/TESTING.md) for the test checklist and demo expectations.

---

## Current limitations

This section is deliberately explicit. It is important to understand what this proof does not yet do.

1. **One configured Safe:** the current configuration is designed around one Safe address at a time. It is not a multi-tenant treasury dashboard.
2. **One configured network:** the starter settings target Ethereum mainnet. Other networks require configuration and compatibility verification.
3. **No signing or execution:** the workflow cannot approve, cancel, sign, or execute Safe transactions.
4. **No dedicated dashboard:** operators use n8n executions, Data Tables, and optional Telegram messages.
5. **No PDF or daily digest report:** incident records and alert messages are created, but polished reports are not generated.
6. **No historic balance-delta policy:** the scheduled branch retrieves token-balance entries, but the current policy logic does not compare historical balances or calculate fiat portfolio value and alert on balance movement thresholds.
7. **Recipient allow-list must be maintained:** the starter list is empty, so configured outgoing/pending destinations will be treated as unapproved until verified recipients are added. An outdated list can generate noisy alerts.
8. **Rule coverage is finite:** an unrecognised event is flagged for review, but the workflow cannot detect every possible attack or malicious transaction pattern.
9. **AI explanations depend on the configured model:** the deterministic finding is the primary rule result. The model can be incomplete or unavailable and must not be treated as an authority.
10. **Webhook delivery recovery needs hardening:** the current flow records and acknowledges a delivery before all downstream analysis is complete. A later enrichment or AI failure can leave a recorded delivery without a completed incident; production deployment should add processing states, replay/reconciliation, and an operator-visible dead-letter path.
11. **The 15-minute schedule is not a guarantee of real-time detection:** event webhooks are intended for prompt notification, while scheduled reconciliation is a backstop with a polling interval.
12. **No production audit is included:** no independent smart-contract audit, penetration test, operational resilience review, or live uptime test is claimed.

A client deployment should add the controls appropriate to its assets, chain, service plan, incident response process, and reliability requirements.

---

## Security principles

- The workflow is designed for read-only monitoring.
- It does not request a Safe owner's private key or seed phrase.
- It does not connect a wallet signer or submit transactions.
- Webhook authentication and API credentials must be configured securely in n8n Credentials, not pasted into public code or committed to Git.
- Only grant the minimum permissions needed for each integration.
- Keep webhook URLs, API keys, bot tokens, chat identifiers, and internal operational details out of screenshots and public execution logs.
- Restrict access to the n8n project, workflow execution history, and Data Tables because they may contain treasury addresses and transaction metadata.
- Review and rotate credentials if they are exposed.

See [`docs/SECURITY-AND-LIMITATIONS.md`](docs/SECURITY-AND-LIMITATIONS.md).

---

## How to test the proof

The workflow contains a manual trigger named **`Run Demo Scenarios (No Blockchain Credentials Needed)`**. It creates five synthetic cases for the policy engine.

| Demo case | Expected policy result |
|---|---|
| Pending transaction to an unapproved destination, above the configured native-value limit | High severity |
| New delegate event | Critical severity |
| Incoming ETH transfer | Informational severity |
| Chain reorganisation notice | High severity |
| Pending `DELEGATECALL` to an approved destination, above the configured native-value limit | Critical severity (99), with both reasons recorded |

From the repository root, use Node.js 20 or later to run the dependency-free policy replay and tests.

```sh
node --test test/policy-replay.test.cjs
node scripts/replay-policy.cjs
```

The replay runs the workflow's embedded scenario generator and deterministic event policy. It checks the same two Code nodes used by the n8n manual demo. See the [saved synthetic incident](docs/policy-replay-output.txt) and the [test scope and rollback steps](docs/TESTING.md#a-synthetic-demonstration).

---

## FAQ

### What is the Safe & Treasury Sentinel?

The Safe & Treasury Sentinel is an n8n-based Web3 treasury monitoring workflow. It monitors a configured Safe multisig, checks selected transaction and configuration events against rules and an approved baseline, records incidents, and can send Telegram alerts.

### What problem does it solve?

It reduces the manual work of watching Safe activity, retrieving transaction context, checking selected treasury policies, recording exceptions, and notifying the responsible team.

### Does it replace a DAO treasury manager?

No. It automates a defined monitoring and reporting workload. It does not own treasury policy, approve transactions, make final legitimacy decisions, or execute financial actions.

### Does it move funds or sign Safe transactions?

No. This workflow is designed for read-only monitoring. It has no transaction-signing or transaction-execution step.

### Does it need my private key or seed phrase?

No. Do not provide private keys or seed phrases. The workflow uses Safe event notifications and read-oriented API requests. Configure service credentials using n8n's credential manager.

### Does it work with every EVM chain?

Not automatically. The included configuration targets Ethereum mainnet. Another chain must be supported by Safe Infrastructure and correctly configured and tested before use.

### Does the repository include a dashboard?

No. It includes the n8n workflow. Current outputs are n8n execution data, Data Tables, and optional Telegram alerts. A dashboard can be built as a separate interface later.

### Does it generate a PDF report?

No. It creates structured incident records and optional alert messages. PDF reports and scheduled executive digests are not part of this version.

### Is the workflow production-ready?

This repository is a proof of capability, not a production certification. It has not been verified against a live Safe and customer credentials. Test the integration, failure handling, event recovery, policy rules, and alert delivery before relying on it.

### Why use both normal n8n nodes and an AI Agent?

Normal workflow nodes handle predictable operations such as API calls, event validation, data storage, and explicit policy checks. The AI Agent explains the evidence in natural language. This keeps critical decisions tied to inspectable rules rather than asking a language model to make treasury security decisions on its own.

### Can my team customise it?

Yes. The workflow JSON is included so builders can inspect and adapt the configuration, policy logic, integrations, and alerting. Any customisation should be tested before it is used to monitor a real treasury.

### Can The Web3 Wizard build a version for our protocol?

Yes. [Spellbook](https://spellbook.theweb3wizard.xyz/) is The Web3 Wizard's Web3 agent and automation offering. A client implementation can be scoped around the organisation's chains, Safe setup, policies, data sources, security requirements, and preferred deployment architecture. The n8n proof in this repository should not be assumed to be the exact architecture used for every client delivery.

---

## About The Web3 Wizard and Spellbook

**The Web3 Wizard** is an AI-native Web3 product studio focused on turning real Web3 problems into working products, including AI agents, dApps, and automation tools. [Visit The Web3 Wizard](https://www.theweb3wizard.xyz/).

**Spellbook** is The Web3 Wizard's Web3 AI-agent and automation offering for protocols, DAOs, and crypto teams. The Safe & Treasury Sentinel is documented here as a proof of how a treasury monitoring problem can be translated into an agent workflow. [Explore Spellbook](https://spellbook.theweb3wizard.xyz/).

If your treasury or operations team is spending too much time manually monitoring multisig activity, [request a conversation about a custom build](https://spellbook.theweb3wizard.xyz/requests/new).

---

## Documentation and references

- [n8n documentation](https://docs.n8n.io/)
- [n8n workflow import and export](https://docs.n8n.io/workflows/export-import/)
- [n8n Data Tables](https://docs.n8n.io/data/data-tables/)
- [n8n AI Agent node](https://docs.n8n.io/integrations/builtin/cluster-nodes/root-nodes/n8n-nodes-langchain.agent/)
- [Safe Infrastructure overview](https://docs.safe.global/core-api/api-overview)
- [Safe Transaction Service API overview](https://docs.safe.global/core-api/transaction-service-overview)
- [Safe webhooks overview](https://docs.safe.global/core-api/webhooks-overview)
- [Safe webhook setup](https://docs.safe.global/core-api/webhooks-setup)

---

## GitHub repository metadata

Suggested repository description:

> n8n-based Web3 treasury monitoring agent for Safe multisigs. Detects selected transaction and configuration changes, applies deterministic policy checks, explains incidents with AI, records findings, and can notify operators.

Suggested GitHub topics:

`web3` · `n8n` · `safe-global` · `safe-multisig` · `gnosis-safe` · `treasury-monitoring` · `dao-operations` · `blockchain-security` · `ai-agent` · `workflow-automation`

Suggested social preview title:

**Safe & Treasury Sentinel — Web3 Multisig Monitoring with n8n | The Web3 Wizard**

---

## License

This repository is released under the MIT License. See [`LICENSE`](LICENSE). Third-party services, APIs, trademarks, and integrations remain subject to their respective terms.

---

**Built and documented by [The Web3 Wizard](https://www.theweb3wizard.xyz/) · [Spellbook](https://spellbook.theweb3wizard.xyz/).**
