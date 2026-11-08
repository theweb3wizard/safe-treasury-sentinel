# Security, trust boundaries, and limitations

## Security boundary

The Safe & Treasury Sentinel is a read-only monitoring and explanation workflow. It does not contain a transaction signer, private-key wallet, Safe transaction execution node, or fund-transfer action.

Do not add signing authority casually. If a future project requires transaction execution, design it as a separate security review with explicit human approvals, isolated permissions, and independent testing.

## Secrets and credentials

- Keep OpenAI, Safe service, webhook, and Telegram credentials in n8n Credentials.
- Do not put secrets in Code node constants, workflow notes, README files, screenshots, or Git commits.
- Limit who can view the n8n project, workflow executions, and Data Tables.
- Use read-only and least-privilege access wherever possible.
- Rotate any credential that is accidentally exposed.

## Approved baseline

The baseline is a reference point, not a verdict. Capturing a compromised or incorrect Safe configuration would make later comparisons misleading. An authorised human must verify the Safe before running baseline capture and must review future changes to that baseline.

## Rule-based alerts

The policy engine checks only the conditions explicitly implemented in the workflow. It does not understand every business context or every possible smart-contract behaviour. Unapproved does not mean malicious, and approved does not mean permanently safe.

Risk scores and severity labels are workflow rule outputs. They are not statistically calibrated probabilities of compromise.

## AI explanation

The AI Agent should only explain supplied evidence. The system prompt tells it not to invent transaction details, override deterministic severity, or take financial actions. Model output can still be wrong or unavailable; an operator must check the underlying data.

## Data coverage limitations

- The starter is configured for one Safe on Ethereum mainnet.
- Token balance entries are retrieved during scheduled checks, but historical balance deltas and fiat portfolio valuation are not currently analysed.
- The approved-recipient list must be maintained by the organisation.
- The workflow cannot prove that a payment is commercially legitimate.
- The workflow cannot guarantee detection of every malicious transaction or compromise.

## Webhook and replay limitation

In the current flow, the webhook delivery is recorded and acknowledged before all downstream enrichment and AI analysis is complete. If a later node fails, the sender may consider the event delivered even though the incident was not fully written. The delivery ledger and n8n execution history help investigation, but the current JSON does not provide a complete dead-letter queue and automatic replay design.

For production use, implement explicit processing states (received, processing, completed, failed), retry/replay controls, alerting on stalled deliveries, and a reconciliation process that can recover missed event analysis.

## Not an audit or guarantee

This public repository is not:

- a Safe smart-contract audit;
- a cybersecurity certification;
- a guarantee that funds cannot be stolen;
- a replacement for signers, incident response, accounting, or treasury governance; or
- evidence of a tested service-level agreement.

The workflow should be treated as a proof of capability until it has passed testing in an environment representative of the intended deployment.
