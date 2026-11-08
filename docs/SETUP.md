# Setup and configuration

Use this guide after importing `workflow/safe-treasury-sentinel.json` into n8n.

## 1. Import the workflow

In the n8n editor, use the workflow menu and choose **Import from File**. Select `workflow/safe-treasury-sentinel.json`, then save the imported workflow.

The JSON defines the nodes and connections. Credentials are not embedded and must be assigned in your own n8n instance.

## 2. Review the central configuration node

Open:

`Configuration & Input Router - EDIT SAFE SETTINGS HERE`

Review these fields:

- `safeAddress`: replace the placeholder with the Safe address you intend to monitor.
- `chainId`: starter configuration is Ethereum mainnet (`1`).
- `serviceBaseUrl`: starter value points to the Safe Ethereum Transaction Service path.
- `explorerBaseUrl`: starter value points to Etherscan.
- `approvedRecipients`: addresses that your organisation has independently verified as approved destinations.
- `maxNativeTransferWei`: starter value is 1 ETH in wei.
- `pendingAgeHours`: starter value is 24 hours.
- `notificationsEnabled`: remains `false` until Telegram is configured and tested.
- `telegramChatId`: replace only if Telegram notifications are enabled.

If you select another network, verify Safe Infrastructure support and update the network ID, service URL, and explorer URL together. Do not assume that changing `chainId` alone is enough.

## 3. Assign n8n credentials

The workflow expects credentials to be assigned to the relevant nodes after import:

### OpenAI Chat Model

Open `OpenAI Chat Model - Connect Your Credential` and select an OpenAI credential. The workflow currently selects `gpt-4.1-mini` with a low temperature and a bounded output length. The model selection can be changed to one supported by your n8n node and account.

### Safe API HTTP Header Auth

The Safe API HTTP Request nodes are configured to use n8n's HTTP Header Auth credential type. Assign the credential expected by the Safe API plan or service endpoint you use. Confirm the exact header name and value against the current Safe API documentation and your plan. Do not paste an API key directly into a Code node or commit it to Git.

### Webhook Header Auth

The `Safe Infrastructure Webhook` node uses header authentication. Create/assign the matching n8n Header Auth credential and verify that the webhook sender or an approved gateway can provide the matching header. Test an actual delivery before activating live monitoring. If your webhook provider cannot send the required header, use an appropriate authenticated gateway or revise the webhook authentication design before production use.

### Telegram (optional)

If you want Telegram alerts:

1. Create a Telegram bot and connect its credential to `Telegram - Send Treasury Alert (Optional)`.
2. Set the correct `telegramChatId` in the central configuration node.
3. Set `notificationsEnabled` to `true`.
4. Run a controlled test and confirm the message reaches the intended chat.

Leave Telegram disabled if you do not need it for the proof.

## 4. Capture the approved baseline

Do this only after an authorised treasury owner has independently checked the Safe's current state.

1. Confirm the Safe address and network in the configuration node.
2. Ensure the Safe API requests can retrieve the correct Safe.
3. Start the manual trigger named `Capture Approved Treasury Baseline`.
4. Review the output and the `SafeSentinelBaselines` Data Table.
5. Confirm the stored owners, threshold, modules, delegates, guard, module guard, fallback handler, and master copy are accurate and approved.

The workflow captures the current state; it cannot determine whether the state is legitimate. The human verification step is essential.

## 5. Configure the Safe webhook

Safe webhooks are a paid Safe Infrastructure feature. They require an account/plan and API key that include webhooks, plus a publicly accessible HTTPS endpoint. Local n8n installations are not automatically reachable from Safe's cloud service.

1. Activate or otherwise expose the n8n webhook in the way appropriate for your instance.
2. Copy the production webhook URL from the `Safe Infrastructure Webhook` node.
3. Configure the endpoint and relevant event types in Safe's developer dashboard.
4. Configure compatible webhook authentication or an authenticated gateway.
5. Deliver a controlled test event and confirm it appears in n8n execution history.

Safe's official documentation: [Webhooks overview](https://docs.safe.global/core-api/webhooks-overview) and [Setup & configuration](https://docs.safe.global/core-api/webhooks-setup).

## 6. Activate and monitor

Only activate scheduled monitoring and live event intake after the baseline, credentials, webhook, policies, and alert channel have been tested. Review execution failures and Data Table rows during the initial observation period.

## Important

Do not provide private keys or seed phrases. This workflow does not need them. If a setup step appears to request a signing key, stop and review the architecture.
