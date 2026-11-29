import React, { lazy, Suspense, useEffect, useReducer, useState } from 'react';
import { initialScenario, transition } from './scenario.mjs';
import { ProjectApproval } from './ProjectApproval.jsx';
import { ProjectHistory } from './ProjectHistory.jsx';
import './project.css';

const RoadSection = lazy(() => import('./RoadSection.jsx'));
const milestones = [
  { reference: 'ROAD-01', name: 'Mobilisation', day: '07 November', amount: '₦4,000,000' },
  { reference: 'ROAD-02', name: 'Drainage and grading', day: '22 November', amount: '₦12,000,000' },
  { reference: 'ROAD-03', name: 'Final inspection', day: '30 November', amount: '₦8,000,000' },
];
const watTime = new Intl.DateTimeFormat('en-NG', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' });
const grouping = new Intl.NumberFormat('en-NG');
function naira(amountKobo) {
  const kobo = BigInt(amountKobo);
  return '₦' + grouping.format(kobo / 100n) + '.' + (kobo % 100n).toString().padStart(2, '0');
}
const actions = {
  ready: ['swap', 'Simulate an account change'],
  held: ['request', 'Open a documented change request'],
  requested: ['confirm', 'Confirm as the contractor'],
  confirmed: ['approve', 'Approve as the treasury reviewer'],
  approved: ['retry', 'Try the old approval'],
  rejected: ['authorize', 'Authorize the current instruction'],
  authorized: ['settle', 'Release and reconcile in simulator'],
  settled: ['finish', 'Reconcile final milestone and close'],
  closed: ['reset', 'Replay the review'],
};
const statuses = {
  ready: 'Scheduled',
  held: 'Payment held',
  requested: 'Awaiting contractor confirmation',
  confirmed: 'Awaiting independent approval',
  approved: 'Destination updated',
  rejected: 'Old approval rejected',
  authorized: 'Authorized in simulation',
  settled: 'Settled by simulator',
  closed: 'Settled by simulator',
};

function alertStillApplies(alert, chain) {
  const milestone = chain.payments.find(item => item.reference === alert.reference);
  if (!milestone || chain.closed || ['Settled', 'Cancelled', 'Unscheduled'].includes(milestone.state)) return false;
  return alert.version === (milestone.state === 'Claimed' ? milestone.approvedVersion : chain.version);
}

function ProjectInbox({ inbox, chain }) {
  const alerts = inbox?.alerts ?? [];
  const escalated = alerts.filter(alert => alert.reviewOverdue && alertStillApplies(alert, chain));
  return <>
    {escalated.length > 0 && <section aria-labelledby="supervisor-queue-title">
      <h3 id="supervisor-queue-title">Supervisor queue</h3>
      <ul>{escalated.map(alert => <li key={alert.id}><a href={'#alert-' + alert.id}>
        {alert.reference} · Version {alert.version} · {naira(alert.amountKobo)}
      </a></li>)}</ul>
    </section>}
    <section aria-labelledby="mismatch-alerts-title">
      <h3 id="mismatch-alerts-title">Rejected instruction reports</h3>
      {inbox?.status === 'unavailable' && <p>The reviewer inbox is unavailable.</p>}
      {inbox?.status === 'ready' && (alerts.length ? <ul className="project-history">
        {alerts.map(alert => <li id={'alert-' + alert.id} key={alert.id} tabIndex={-1}>
          <strong>{alert.reference} · Version {alert.version}</strong>
          {' · '}{({ destination: 'Bank or account could not be verified', amount: 'Amount differs from the approved record',
            instruction: 'File does not match the Diana claim' })[alert.kind]}
          <br />{naira(alert.amountKobo)} · {!alertStillApplies(alert, chain) ? 'Historical report' :
            alert.reviewOverdue ? 'Supervisor review due' : 'Treasury review'} · Editor unknown
          <br />First seen {watTime.format(new Date(alert.firstObserved))} WAT
          {alert.reviewBy && <> · Review by {watTime.format(new Date(alert.reviewBy))} WAT</>}
          {alert.dueAt > 0 && alert.dueAt <= 8640000000000 && <> · Payment due {watTime.format(new Date(alert.dueAt * 1000))} WAT</>}
        </li>)}
      </ul> : <p>No rejected instructions reported.</p>)}
    </section>
  </>;
}

function ClaimedPayout({ payments }) {
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [evidence, setEvidence] = useState(null);
  if (!payments.some(payment => ['Claimed', 'Settled'].includes(payment.state))) return null;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    setReceipt(null);
    setEvidence(null);
    try {
      const file = form.get('csv');
      if (!file?.size || file.size > 3000) throw new Error('Choose a fictional CSV under 3 KB.');
      const csv = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
      const input = { csv, salt: form.get('salt').trim(), destinationSalt: form.get('destinationSalt').trim() };
      const response = await fetch('/api/project-payout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The simulator could not verify the claim.');
      setReceipt(data);
      setEvidence({ format: 'remittance-review/project-evidence/v1', ...input, receipt: data });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function downloadEvidence() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(evidence, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'restricted-training-project-evidence.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <form className="project-payout" onSubmit={submit}>
    <h3>Simulate a claimed payout</h3>
    <p>Use the exact fictional CSV, its instruction salt and the salt for the approved destination version.</p>
    <label>Payment CSV <input name="csv" type="file" accept=".csv,text/csv" required /></label>
    <label>Instruction salt <input name="salt" pattern="[A-Fa-f0-9]{64}" maxLength="64" spellCheck={false} required /></label>
    <label>Approved destination salt <input name="destinationSalt" pattern="[A-Fa-f0-9]{64}" maxLength="64" spellCheck={false} required /></label>
    <button type="submit" disabled={busy}>{busy ? 'Checking Diana…' : 'Verify claim and simulate payout'}</button>
    <div role="status">
      {error && <p>{error}</p>}
      {receipt && <><strong>Settled by simulator</strong><p>{receipt.reconciledOnDiana ? 'Receipt reconciled on Diana.' : 'Awaiting receipt reconciliation on Diana.'}</p><dl className="project-contract">
        <dt>Milestone</dt><dd>{receipt.reference}</dd>
        <dt>Diana block checked</dt><dd>{receipt.checkedAtBlock}</dd>
        <dt>Provider reference commitment</dt><dd>{receipt.providerReference}</dd>
        <dt>Receipt commitment</dt><dd>{receipt.receiptCommitment}</dd>
      </dl></>}
    </div>
    {evidence && <div>
      <button type="button" onClick={downloadEvidence}>Download restricted evidence</button>
      <p>The file contains the original fictional CSV and both salts. Share it with the reviewer who checks the claim.</p>
    </div>}
  </form>;
}

function DianaValue({ label, value }) {
  const [status, setStatus] = useState('');
  return <div className="diana-value">
    <strong>{label}</strong>
    <code className="project-contract">{value}</code>
    <button type="button" className="project-secondary" onClick={async () => {
      try {
        await navigator.clipboard.writeText(value);
        setStatus('Copied');
      } catch {
        setStatus('Select the value to copy it manually.');
      }
    }}>Copy {label.toLowerCase()}</button>
    <span role="status">{status}</span>
  </div>;
}

export function Project() {
  const [state, dispatch] = useReducer(transition, initialScenario);
  const [selected, setSelected] = useState(1);
  const [past, setPast] = useState(null);
  const [section, setSection] = useState(false);
  const [chain, setChain] = useState(null);
  const [inbox, setInbox] = useState(null);
  const [action, label] = state.phase === 'held' && state.notifications.contractor === 'failed'
    ? ['retry-delivery', 'Retry contractor alert']
    : state.phase === 'held' && state.notifications.treasury === 'delivered'
      ? ['acknowledge', 'Acknowledge as treasury reviewer']
      : actions[state.phase];
  const snapshot = past === null ? state : state.snapshots[past];
  const milestone = milestones[selected];
  const incident = selected === 1;
  const mismatch = incident && snapshot.approved !== snapshot.outgoing;
  const status = incident ? statuses[snapshot.phase] :
    selected === 0 || state.phase === 'closed' ? 'Settled in scenario' : 'Scheduled';
  const proof = chain?.payments?.find(payment => payment.reference === milestone.reference);

  useEffect(() => {
    const storage = new AbortController();
    let timer;
    async function refresh() {
      try {
        const response = await fetch('/api/project-chain', { signal: storage.signal });
        const next = await response.json();
        if (!storage.signal.aborted) setChain(next);
        if (next.status === 'unconfigured') return;
        if (next.status === 'confirmed') {
          try {
            const inboxResponse = await fetch('/api/project-alerts', { signal: storage.signal });
            const nextInbox = await inboxResponse.json();
            if (!storage.signal.aborted) setInbox(inboxResponse.ok ? nextInbox : { status: 'unavailable' });
          } catch {
            if (!storage.signal.aborted) setInbox({ status: 'unavailable' });
          }
        }
      } catch {
        if (!storage.signal.aborted) setChain({ status: 'unavailable' });
      }
      if (!storage.signal.aborted) timer = setTimeout(refresh, 30000);
    }
    void refresh();
    return () => { storage.abort(); clearTimeout(timer); };
  }, []);

  function advance() {
    dispatch(action);
    if (action === 'swap') setSection(true);
    if (action === 'reset') setSection(false);
  }

  function selectMilestone(index) {
    setSelected(index);
    setPast(null);
    setSection(index === 1 && state.approved !== state.outgoing);
  }

  function inspectEvent(index) {
    setSelected(1);
    setPast(index);
    setSection(true);
  }

  function returnToReview() {
    selectMilestone(1);
    document.getElementById('payment-title').focus();
  }

  return <div className="project-app" data-held={mismatch}>
    <header className="project-header">
      <a className="intercept-brand" href="/"><span className="intercept-mark" aria-hidden="true" />Remittance Review</a>
      <nav aria-label="Main navigation"><a href="#diana">Diana evidence</a><a href="/desk">QoreX desk ↗</a></nav>
    </header>
    <main className="project-body">
      <section className="road-heading" aria-labelledby="road-title">
        <p className="project-eyebrow">Road works / Training case</p>
        <h1 id="road-title">Market Road</h1>
        <p>Kola Civil Works <span>·</span> {state.phase === 'closed' ? 'Project closed' : 'Project active'}</p>
      </section>
      <div className="road-layout">
        <section className="project-card road-inspector" aria-labelledby="payment-title">
        <p className="project-eyebrow">{milestone.reference} / {past === null ? 'Training case' : 'Historical record'}</p>
        {past !== null && <p className="road-event">{state.events[past]}</p>}
          <h2 id="payment-title" tabIndex={-1} aria-live="polite">{status}</h2>
          <div className="project-amount">{milestone.amount}</div>
          {incident && <>
            <dl className="project-accounts" aria-live="polite">
              <div><dt>Approved account <small>V{snapshot.version}</small></dt><dd>••{snapshot.approved}</dd></div>
              <div><dt>Outgoing file</dt><dd>••{snapshot.outgoing}</dd></div>
            </dl>
            {mismatch && <p>The outgoing file names a different account. Editor unknown.</p>}
            {snapshot.phase === 'rejected' && <p>Version 1 authorization has expired. Release requires a new decision for version 2.</p>}
            {['settled', 'closed'].includes(snapshot.phase) && <p>Simulator receipt verified for {milestone.reference}.</p>}
            {past === null ? <button type="button" onClick={advance}>{label}</button> :
              <button type="button" onClick={returnToReview}>Return to current review</button>}
          </>}
          <a className="road-proof-link" href="#diana">Check Diana record ↘</a>
          {incident && snapshot.notifications && <div className="road-notice">
            <h3>Alert delivery</h3>
            <p>First observed 11:47 WAT · Payment due 12:00 WAT</p>
            <dl aria-label="Simulated alert delivery">
              <dt>Treasury reviewer</dt><dd>{snapshot.notifications.treasury}</dd>
              <dt>Enrolled contractor contact</dt><dd>{snapshot.notifications.contractor}</dd>
            </dl>
            {snapshot.reason && <p><strong>Training preparer</strong><br />Stated reason · {snapshot.reason}</p>}
          </div>}
        </section>
        <div className="road-diagram">
          <div className="road-figure" data-section={section}>
            <div className="road-view-controls" aria-label="Road view">
              <button type="button" aria-pressed={!section} onClick={() => setSection(false)}>Overview</button>
              <button type="button" aria-pressed={section} onClick={() => setSection(true)}>Section</button>
            </div>
            <div className="road-flat" aria-hidden="true"><i /><i /><i /></div>
            <div className="road-art" aria-hidden="true"><Suspense fallback={null}>
              <RoadSection selected={selected} section={section} mismatch={mismatch} />
            </Suspense></div>
            <div className="road-caption"><span>{milestone.reference} / {milestone.name}</span><span>{section ? 'Payment record layers' : 'Illustrated project section'}</span></div>
          </div>
          <ol className="road-milestones" aria-label="Milestone payment timeline">
            {milestones.map((item, index) => <li key={item.reference}>
              <button type="button" aria-pressed={index === selected} onClick={() => selectMilestone(index)}>
                <small>{item.day} <span>·</span> {item.amount}</small>
                <strong>{item.name}</strong>
                <small>{index === 1 ? statuses[state.phase] : index === 0 || state.phase === 'closed' ? 'Settled in scenario' : 'Scheduled'}</small>
              </button>
            </li>)}
          </ol>
        </div>
      </div>
      {state.events.length > 0 && <section className="project-card road-history" aria-labelledby="scenario-history">
        <p className="project-eyebrow">Training case / ROAD-02</p>
        <h2 id="scenario-history">Payment history</h2>
        <ol className="project-history">{state.events.map((event, index) => <li key={event}>
          <button type="button" aria-pressed={past === index} onClick={() => {
            inspectEvent(index);
            document.getElementById('payment-title').focus();
          }}>{event}</button>
        </li>)}</ol>
      </section>}
      <section className="project-card road-evidence" id="diana" aria-labelledby="diana-title">
        <p className="project-eyebrow">Live evidence / QoreChain testnet</p>
        <h2 id="diana-title">Diana record · {milestone.reference}</h2>
        {proof ? <>
          <p>{proof.certified ? 'Certified milestone' : 'Certification pending'} · {proof.state} · Block {grouping.format(BigInt(chain.block))}</p>
          <details className="project-approval">
            <summary>Inspect contract and recorded commitments</summary>
            <DianaValue label="Contract" value={chain.contract} />
            {proof.certified && proof.certificate && <DianaValue label="Certification commitment" value={proof.certificate} />}
            {BigInt(proof.instruction) !== 0n && <DianaValue label="Instruction commitment" value={proof.instruction} />}
            {BigInt(proof.receipt) !== 0n && <DianaValue label="Receipt commitment" value={proof.receipt} />}
          </details>
        </> : <p role="status">{chain?.status === 'unavailable' ? 'Live Diana verification unavailable.' :
          chain?.status === 'unconfigured' ? 'Diana contract connection unconfigured.' : 'Reading Diana contract…'}</p>}
      </section>
      {chain?.status === 'confirmed' && <section className="project-card project-chain" aria-labelledby="chain-title">
        <p className="project-eyebrow">DIANA TESTNET · BLOCK {chain.block}</p>
        <h2 id="chain-title">Verified contract state</h2>
        <p>{chain.closed ? 'Closed' : chain.hold ? 'Account-change hold active' : 'No account-change hold'} · Destination version {chain.version}</p>
        <div aria-live="polite">{chain.hold && <p><strong>Funder inbox · Destination change on hold</strong><br />
          {chain.changeConfirmed ? 'The contractor confirmed the change. Treasury review is pending.'
            : 'The enrolled contractor must confirm the destination before treasury can approve it.'}</p>}</div>
        <ProjectInbox inbox={inbox} chain={chain} />
        <p className="project-contract">{chain.contract}</p>
        <ul>{chain.payments.map(item => <li key={item.reference}>{item.reference} · {item.state}{item.certified ? ' · Certified' : ''}</li>)}</ul>
        <ProjectApproval />
        <ClaimedPayout payments={chain.payments} />
        <ProjectHistory />
      </section>}
    </main>
  </div>;
}
