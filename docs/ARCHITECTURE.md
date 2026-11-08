# Architecture — Safe & Treasury Sentinel

This document describes the imported n8n workflow at a practical level. The workflow is a single exported JSON file; this repository does not depend on linked sub-workflows.

## Main building blocks

| Block | n8n node(s) | Responsibility |
|---|---|---|
| Event intake | `Safe Infrastructure Webhook` | Receives Safe event POST requests using header authentication |
| Manual operations | `Capture Approved Treasury Baseline`; `Run Demo Scenarios...` | Captures the current reference configuration or creates synthetic test events |
| Scheduled monitoring | `Every 15 Minutes - Treasury Reconciliation` | Starts periodic state and pending-transaction checks |
| Configuration | `Configuration & Input Router - EDIT SAFE SETTINGS HERE` | Central settings for Safe, network, API URLs, policy values, and alert preferences |
| Event de-duplication | Delivery ledger Data Table nodes | Records delivery identifiers and detects repeat webhook deliveries |
| Data enrichment | Safe API HTTP Request nodes | Retrieves Safe state, pending multisig transactions, full transaction/transfer details, delegates, and balance entries |
| Deterministic evaluation | `Deterministic Event Policy Engine`; `Reconcile Safe State, Pending Proposals & Balances` | Applies explicit policy rules and compares the current configuration with the saved baseline |
| AI explanation | `Treasury Incident Analyst - AI Agent`; `OpenAI Chat Model...`; `Treasury Policy Reference Tool` | Explains existing findings; does not set or downgrade the deterministic severity |
| Incident output | Compose / Data Table nodes | Builds and saves an incident record |
| Notification | `Telegram - Send Treasury Alert (Optional)` | Sends an optional operator alert when enabled |

## Trigger paths

### A. Safe event webhook

1. Receive the event.
2. Validate event type, Safe address, and chain ID against the central configuration.
3. Normalise a delivery ID.
4. Check and record the delivery in `SafeSentinelDeliveries`.
5. Retrieve current Safe state and pending transactions.
6. Retrieve full transaction or transfer details when the event requires enrichment.
7. Build an enriched event context and pass it to the deterministic policy engine.
8. Prepare an evidence-led brief for the AI Agent.
9. Compose and persist the incident.
10. Send Telegram output only when notifications are enabled and configured.

### B. Scheduled reconciliation

1. Start every 15 minutes.
2. Retrieve Safe state, pending transactions, delegate information, and token-balance entries.
3. Load `SafeSentinelBaselines`.
4. Compare configured Safe settings with the stored baseline.
5. Apply pending-transaction policies.
6. Pass findings to the AI and incident-recording path.

### C. Baseline capture

1. An operator manually starts the baseline capture trigger.
2. The workflow retrieves Safe configuration and delegates.
3. It stores owners, threshold, modules, delegate records, guard, module guard, fallback handler, master copy, chain, and capture time in `SafeSentinelBaselines`.
4. An authorised person must independently verify that the captured state is trusted before the baseline is relied on.

### D. Synthetic demonstration

The manual demo trigger generates four synthetic examples and routes them through the deterministic policy engine. It is intended to demonstrate the policy and incident explanation path without connecting to a real Safe. The AI stage still needs a working model credential.

## Data tables

The workflow creates or uses these tables:

- `SafeSentinelBaselines` — approved reference configuration for the monitored Safe.
- `SafeSentinelDeliveries` — webhook delivery identifiers and received payload metadata.
- `SafeSentinelIncidents` — structured incident records and AI explanation.

These are n8n Data Tables, not a standalone treasury database. Review n8n's current Data Table storage and access limits before using this approach at production scale.

## Severity model

The deterministic rules assign a severity from the available event data and configured policy values. The exact rules live in the `Deterministic Event Policy Engine` and scheduled reconciliation Code nodes in the workflow.

The AI Agent is not the risk engine. It explains rule findings, identifies missing context, and suggests a short review checklist. Human operators remain responsible for deciding what the alert means for their organisation.

## Operational boundary

The workflow is read-only. It does not contain Safe signing, transaction execution, fund transfer, owner management, delegate management, or emergency intervention actions.
