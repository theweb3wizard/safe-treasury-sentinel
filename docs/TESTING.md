# Testing checklist

This checklist distinguishes the included synthetic demonstration from live integration testing.

## A. Synthetic demonstration

Run the manual trigger:

`Run Demo Scenarios (No Blockchain Credentials Needed)`

It generates five synthetic cases. The table shows the expected policy outcomes.

| Scenario | Expected severity | Why |
|---|---|---|
| Pending transaction to an unapproved destination, with value above the configured limit | HIGH | Destination is not in the approved-recipient list and the native value exceeds the configured threshold |
| New delegate event | CRITICAL | A Safe delegate change requires human verification |
| Incoming ETH transfer | INFO | Incoming transfer is recorded as informational activity |
| Reorganisation notice | HIGH | A chain reorganisation requires affected event reconciliation |
| Pending `DELEGATECALL` to an approved destination, with value above the configured limit | CRITICAL (99) | Both the operation and the value require review |

### Offline policy replay

From the repository root, use Node.js 20 or later.

```sh
node --test test/policy-replay.test.cjs
node scripts/replay-policy.cjs
```

The replay parses the workflow JSON, checks the two connections from the demo trigger through the event policy, and runs the same two embedded Code nodes. It supplies a fixed clock and the policy node's `$input.all()`. The [saved output](policy-replay-output.txt) includes a synthetic incident and a human next action supplied by the replay script.

With the same fifth input, the previous policy returned **HIGH 99** because the value rule overwrote the severity. The fixed policy returns **CRITICAL 99**. Both policy reasons appear in both runs. All four tests pass with the fix, including the approved-destination `CALL` at the configured limit (MEDIUM, score 58) and one wei above it (HIGH, score 88).

The offline replay covers those two Code nodes only. Workflow import and execution in n8n, live Safe data and API access, webhook handling, Data Tables, AI output, and Telegram delivery remain unverified. The complete n8n demo path uses the AI Agent and needs a working OpenAI credential for that stage.

### Rollback

Before merge, close the pull request to discard the proposed change. After merge, revert the policy replay change through a new pull request. If an operator later imports the updated workflow into n8n, use the prior approved export to roll back that deployment.

## B. Structural checks before live testing

- [ ] Workflow imports without missing-node warnings.
- [ ] All required node types are available in this n8n instance.
- [ ] Credentials are assigned to the correct nodes.
- [ ] No real credentials appear in workflow parameters or public execution data.
- [ ] The central configuration points to the intended Safe and network.
- [ ] Data Tables are created successfully.

## C. Safe API checks

- [ ] Safe state request returns the expected Safe address.
- [ ] Owners and threshold match the Safe UI/on-chain state.
- [ ] Module, guard, module guard, fallback handler, and implementation fields are checked where returned.
- [ ] Delegate request returns the expected Safe-specific delegate records.
- [ ] Pending transaction request returns the expected current proposals.
- [ ] Balance request returns the expected token-balance entries.
- [ ] Full transaction and transfer enrichment paths work for representative events.

## D. Baseline checks

- [ ] An authorised human verifies the live Safe configuration before baseline capture.
- [ ] Baseline is captured.
- [ ] Baseline Data Table row is accurate.
- [ ] A controlled owner or threshold change in a test environment is detected.
- [ ] A controlled module, guard, or delegate change in a test environment is detected.

Never alter a production treasury's configuration just to test an alert. Use a separate test Safe for controlled change tests.

## E. Event checks

Use a test Safe and controlled transactions where possible:

- [ ] Pending transaction event.
- [ ] New confirmation event.
- [ ] Executed transaction event.
- [ ] Incoming and outgoing native-asset transfer.
- [ ] Incoming and outgoing token transfer.
- [ ] New, updated, and deleted delegate events.
- [ ] Module transaction event.
- [ ] Reorganisation event or safe fixture that exercises the reorg branch.
- [ ] Unknown event type is safely flagged for review.
- [ ] Duplicate delivery is recognised.

## F. Notifications and resilience

- [ ] Telegram notification disabled means no message is sent.
- [ ] Telegram notification enabled sends one correctly formatted message.
- [ ] The alert points to the correct Safe and transaction explorer URL.
- [ ] API timeout and rate-limit cases are visible in n8n execution history.
- [ ] Missing event fields do not silently become fabricated facts.
- [ ] Duplicate and retry behaviour is documented.
- [ ] Downstream failure after webhook acknowledgement is recovered through an operator-approved replay process.

## Evidence to publish

Record actual evidence rather than claiming tests that were not performed:

- n8n version and deployment mode;
- date and test environment;
- screenshot of imported workflow canvas;
- screenshot of synthetic demo execution;
- screenshot of one example incident record;
- screenshot of a Telegram alert, if enabled and tested;
- list of passed, failed, and not-yet-tested cases.

Do not include API keys, bot tokens, private endpoints, private team information, or real treasury addresses in public screenshots.
