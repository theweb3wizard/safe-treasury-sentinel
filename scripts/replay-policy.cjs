const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const workflowPath = join(__dirname, '..', 'workflow', 'safe-treasury-sentinel.json');
const generatorName = 'Generate Synthetic Treasury Scenarios';
const policyName = 'Deterministic Event Policy Engine';
const demoTriggerName = 'Run Demo Scenarios (No Blockchain Credentials Needed)';
const replayTime = Date.parse('2026-01-01T00:00:00Z');

class ReplayDate extends Date {
  constructor(...args) {
    super(...(args.length ? args : [replayTime]));
  }

  static now() {
    return replayTime;
  }
}

function readWorkflow(path = workflowPath) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function runCodeNode(workflow, name, globals = {}) {
  const node = workflow.nodes.find((node) => node.name === name);
  if (node?.type !== 'n8n-nodes-base.code' ||
      node.parameters.mode !== 'runOnceForAllItems') {
    throw new Error(`Expected an n8n all-items Code node named "${name}"`);
  }

  return runInNewContext(`(() => {\n${node.parameters.jsCode}\n})()`, {
    ...globals,
    Date: ReplayDate,
  }, { filename: name, timeout: 1000 });
}

function generateScenarios(workflow) {
  for (const [from, to] of [[demoTriggerName, generatorName], [generatorName, policyName]]) {
    const outputs = workflow.connections[from]?.main?.[0] ?? [];
    if (!outputs.some((link) => link.node === to && link.type === 'main' && link.index === 0)) {
      throw new Error(`Expected the demo path to connect "${from}" to "${to}"`);
    }
  }

  return runCodeNode(workflow, generatorName);
}

function evaluatePolicy(workflow, items) {
  return runCodeNode(workflow, policyName, { $input: { all: () => items } });
}

if (require.main === module) {
  const workflow = readWorkflow(process.argv[2]);
  const incidents = evaluatePolicy(workflow, generateScenarios(workflow));
  for (const { json } of incidents) {
    console.log(`${json.incidentKey} | ${json.severity} ${json.riskScore} | ${json.title}`);
  }

  const incident = incidents.find(({ json }) =>
    json.eventType === 'PENDING_MULTISIG_TRANSACTION' && json.operation === '1'
  )?.json;
  if (incident) {
    console.log([
      '',
      'Synthetic incident',
      `Incident: ${incident.incidentKey}`,
      `Observed at: ${incident.createdAt}`,
      `Severity and score: ${incident.severity} ${incident.riskScore}`,
      `Proposed destination: ${incident.recipient}`,
      `Proposed value (wei): ${incident.amountWei}`,
      `Evidence: ${incident.summary}`,
      `Review required: ${incident.reviewRequired}`,
      'Operator next action: Pause signing and execution. Ask a Safe specialist to verify the target contract, decoded calldata and intended effects against the approved proposal before proceeding.',
    ].join('\n'));
  }
}

module.exports = { readWorkflow, generateScenarios, evaluatePolicy };
