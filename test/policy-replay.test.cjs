const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readWorkflow, generateScenarios, evaluatePolicy } = require('../scripts/replay-policy.cjs');

const workflow = readWorkflow();
const scenarios = generateScenarios(workflow);
const incidents = evaluatePolicy(workflow, scenarios);
const valueReason = 'Transaction value exceeds the configured native-asset threshold.';
const delegatecallReason = 'The Safe transaction uses DELEGATECALL operation. This requires specialist review.';

test('the four original demo cases retain their severity and order', () => {
  assert.equal(scenarios.length, 5);
  assert.equal(incidents.length, scenarios.length);
  assert.deepEqual(Array.from(incidents.slice(0, 4), ({ json }) => [
    JSON.parse(json.rawEvent).id, json.severity,
  ]), [
    ['demo-001', 'HIGH'],
    ['demo-002', 'CRITICAL'],
    ['demo-003', 'INFO'],
    ['demo-004', 'HIGH'],
  ]);
});

test('the approved high-value pending DELEGATECALL stays critical and retains both reasons', () => {
  const { json: input } = scenarios[4];
  const { json: incident } = incidents[4];
  assert.equal(input.event.id, 'demo-005');
  assert.ok(input.approvedRecipients.includes(input.event.to));
  assert.ok(BigInt(input.event.value) > BigInt(input.maxNativeTransferWei));
  assert.equal(incident.operation, '1');
  assert.equal(incident.riskScore, '99');
  assert.equal(incident.summary, `${delegatecallReason} ${valueReason}`);
  assert.equal(incident.reviewRequired, 'true');
  assert.equal(incident.severity, 'CRITICAL');
});

for (const { name, offset, severity, score, summary } of [
  {
    name: 'at',
    offset: 0n,
    severity: 'MEDIUM',
    score: '58',
    summary: 'No configured high-risk rule was triggered by the available event fields.',
  },
  { name: 'one wei above', offset: 1n, severity: 'HIGH', score: '88', summary: valueReason },
]) {
  test(`a pending CALL to an approved destination ${name} the configured threshold is ${severity}`, () => {
    const { json: input } = scenarios[0];
    const event = {
      ...input.event,
      to: input.approvedRecipients[0],
      value: (BigInt(input.maxNativeTransferWei) + offset).toString(),
    };
    const [{ json: incident }] = evaluatePolicy(workflow, [
      { json: { ...input, event, rawEvent: JSON.stringify(event) } },
    ]);

    assert.equal(incident.operation, '0');
    assert.equal(incident.severity, severity);
    assert.equal(incident.riskScore, score);
    assert.equal(incident.summary, summary);
    assert.equal(incident.reviewRequired, 'true');
  });
}
