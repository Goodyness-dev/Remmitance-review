# Remittance Review · The road in section

Design brief, 29 November 2026

**Put Market Road on the table.** Open on a small, sharply lit Three.js model of the public works project. A slice through its pavement exposes two thin layers beneath the road. One carries the account the funder approved. The other carries the account in the outgoing payment file. At first their registration marks line up. Change the file and the lower layer slides sideways. A cut opens beneath the ₦12 million milestone. In that gap, the reviewer can read exactly what changed.

The memorable image is a perfectly ordinary street suspended above a very precise fault. The road surface stays intact throughout. The fault belongs to the payment records. This distinction matters for a tool that can flag a discrepancy but cannot infer who tampered with a file, whether they acted dishonestly, or whether the physical work passed inspection.

## Why change the current design?

The strongest material already exists in the app. Market Road has three dated milestones. The outgoing file changes from an account ending in 4821 to one ending in 9036. A contractor and a treasury reviewer have different jobs. In the current homepage source, the orbital scene receives a single value, `held`. It can draw the fork, but it cannot show which milestone is affected, what each party confirmed, or why an old authorization fails. The visitor clicks once to introduce the swap and again to reach the evidence.

Bring the case, the comparison and the next action into one view. Keep the existing plain-language writing, wallet-free entry and independent review workflow. Spend the design effort on the moment someone notices the account numbers disagree.

## Research that shaped the direction

| Reference | Observation | Decision for Remittance Review |
| --- | --- | --- |
| BudgIT’s Tracka | Its tracking officers follow the implementation of identifiable public projects across Nigeria. A project gives the public a concrete subject to ask about. | Lead with Market Road, the work stage and the naira amount. Label the fictional case. Use the street model as an illustration, with no invented survey coordinates or construction progress. [BudgIT on Tracka](https://budgit.org/our_programs/tracka/) |
| NASA’s Eyes | Its trajectory view shows the same mission from a chosen frame of reference. That choice changes what relationships a viewer can see. | Give the reviewer two authored views of the same object. The overview locates the milestone. The section aligns both account records along one edge so their difference is immediately visible. [NASA’s trajectory view](https://science.nasa.gov/blogs/eyes/2026/04/30/trajectory-view-feature-goes-live/) |
| Open Contracting Data Standard | A new release records a change while the earlier release remains available. Readers can reconstruct what was known over time. | Keep version 1 visible after version 2 is approved. Selecting an earlier event restores its account pair and identifies it as history. This borrows the versioning idea without claiming OCDS compliance. [OCDS release reference](https://standard.open-contracting.org/latest/en/schema/reference/) |
| QoreChain’s builder FAQ | The organizer distinguishes declared activity from verifiable activity and documents how Diana data can be independently checked. | Give each live proof a specific subject, such as a certified milestone, and a way to inspect its source. Give simulated actions a persistent scenario label. [QoreChain builder FAQ](https://build.qorechain.io/faq) |
| Three.js manual | A static inspection view can redraw when input, size or data changes. Continuous rendering costs power on portable devices. | Stage one short movement per meaningful change and let the model settle. The settled frame should be the one worth showing a judge. [Three.js rendering on demand](https://threejs.org/manual/pages/rendering-on-demand.html) |

## The first minute

| Visitor action | What the visitor sees | What they can conclude |
| --- | --- | --- |
| Open the case | **Market Road** above a three-quarter view of the street. Three selectable markers correspond to mobilisation, the current payment and final inspection. The current milestone is selected. Beside it, **₦12,000,000** and two account endings, both **4821**. Primary action **Simulate an account change**. | Which project, payment and destination are under review. |
| Change the account | The surface lifts just enough to reveal the records. The outgoing layer shifts by one registration mark. The account labels stay upright. **Payment held** appears immediately beside **Approved · 4821** and **Outgoing file · 9036**. | What changed, and why the simulated payment is held. |
| Open the hold | The inspector shows the first observation and delivery status for each recipient. The preparer’s stated reason appears when submitted. Attribute the request to its recorded role. Show **Editor unknown** when the source file provides no editor identity. | Who requested the replacement, who has been notified and what still needs independent confirmation. |
| Review the replacement | A receipt row appears for contractor confirmation, then another for treasury approval. Only approval advances the destination to version 2. The reviewer can inspect the rejected version 1 authorization and then authorize the current instruction. | Acknowledgment, approval and release are distinct events. Approval alone does not establish settlement. |
| Inspect the evidence | A simulated settlement has its own receipt. A separate **Check Diana record** action opens the actual chain record for the selected milestone, with its available commitment, contract and block information. | Which claim the testnet can verify and which events belong to the exercise. |

## Art direction and layout

Use the visual language of a transport engineer’s sectional drawing. Model a short length of asphalt, a drainage channel, a kerb and a few lane markings. Cut the ends cleanly so the viewer can see the aggregate. Underneath, make the two record layers look like thin ceramic plates with engraved alignment ticks. A narrow grazing light catches their edges. That almost impossible precision gives the scene its alien quality. The everyday street gives it scale.

On desktop, give the model the left two-thirds of the opening view and the inspector the remaining third. Keep the account pair aligned in a single column of tabular numerals. Place milestone selection directly beneath the model. Put history below the inspector in chronological reading order. Use **Market Road** as the title, **Road works · Training case** as context, and the current decision as the largest text inside the inspector.

Use warm drafting paper (`#F2EFE6`), graphite text (`#202521`), dark asphalt (`#353A38`) and cobalt for the approved path (`#234BC5`). Give a hold a vermilion seam (`#AC341F`), a broken alignment mark and the word **Held**. Reserve color for information. Use existing type where practical, with Barlow Condensed for large figures and a legible sans for evidence. Keep long hashes behind a disclosure with a copy action.

On phones, stack project title, amount, account pair and primary action ahead of the compact sectional view. Selecting a milestone updates the same inspector. At the QoreX desk, carry over the paper, typography and receipt layout. Make the signing subject, wallet action and returned transaction the visual center there.

## Build sequence

1. **Prove the comparison in HTML.** Recompose the existing homepage around a selected milestone and a persistent inspector. Bind the suffixes, version, phase and delivery statuses to the existing scenario. Verify the complete review using only the keyboard before adding the model.
2. **Replace the orbital scene with one procedural road section.** Reuse the current lazy-loaded Three.js entry. Use an orthographic camera and grouped meshes for the road and two plates. Use two fixed camera poses. Move the outgoing plate when the visible records disagree. Keep labels and controls in HTML so they stay crisp at every zoom.
3. **Bind time and provenance.** Derive the inspection snapshot from the selected event. Where the current scenario stores only prose, capture the necessary event fields at transition time. Keep historical review read-only and offer **Return to current review**. Read live Diana information through the existing chain integration. Represent unavailable records explicitly.
4. **Finish the still states first.** Check matching, held, approved and reconciled frames at phone and projector widths. Then add a single 450 ms lift and offset on the swap. Respect reduced motion with an immediate cut. Cap pixel density, release GPU resources on unmount and redraw only while transitioning or when inputs change. A failed WebGL context should leave the same usable inspector and a flat two-row section.

## What would earn the redesign its place?

- Show an unfamiliar viewer the held screen for ten seconds, then hide it. Ask which payment was held, what changed and who must act. Aim for four of five viewers to identify all three without hints.
- Hand a reviewer the approved version 2 screen. Ask them to find the former destination, the stated reason, and who confirmed and approved the change. Count any answer that requires guessing as a design failure.
- At 360 px wide, with reduced motion and WebGL disabled, complete the simulated review and open the Diana evidence. The account pair and next action should remain legible without sideways scrolling.
- Disconnect the Diana read during inspection. The interface should identify the failed lookup while preserving the scenario record. A screenshot of that state should make the source of every claim clear.

**First build milestone:** one polished desktop and phone sequence from matching accounts to a held payment, using the real scenario transition. If a first-time viewer can explain the gap in the road and name both account endings, extend the visual treatment through review and closeout.
