# Member 5 — Patient Independent-Use, Comprehension Check & Voice Support

**Primary owner:** Member 5 — Patient experience, accessibility and QA  
**Primary implementation file:** `frontend/src/features/patient-guide/PatientIndependentUse.tsx`  
**Product:** PictaDose  
**Track:** VIT Unscripted — Track 02, *Care for Patients Who Can't Read*

## 1. Your mission

Build the patient-facing experience that demonstrates whether a person who cannot read can use the approved PictaDose plan independently.

The official outcome is not simply that a chart can be generated. The patient must be able to identify **which medicine, how much and when** without reading a single word. Your feature must help the team test this claim instead of assuming it is true.

## 2. Ownership and boundaries

You own:

- `frontend/src/features/patient-guide/PatientIndependentUse.tsx`
- Patient-side interaction, visual comprehension/teach-back flow, optional voice playback and feature-level testing.

Member 4 owns the visual chart and package identity rendering. Reuse the visual identity data from Member 4; do not create a second, different symbol mapping. Member 2 owns the backend API and persistence.

## 3. Patient-facing requirements

Create a simple, low-literacy experience with:

- Large visual controls.
- Minimal steps.
- Clear visual feedback.
- No unnecessary menus.
- No dependence on reading.
- No requirement to create a patient account for the demo.

Display the approved, text-free medication plan and allow the patient/caregiver to interact with it.

Do not add text to the chart. Keep staff-facing reports separate from the patient-facing view.

## 4. Independent-use / teach-back demonstration

Build a demonstration flow called `Can You Follow This Plan?` in the staff/demo environment. The actual patient interaction should use pictures and matching symbols rather than written questions.

Test three core tasks:

1. **Which medicine?** Given a package with its PictaDose marker, can the participant match it to the correct chart row?
2. **How much?** Can the participant identify the number of whole medicine units shown by repeated pictograms?
3. **When?** Can the participant identify the correct visual time cue?

Also test food relationship only when a food instruction is explicitly present in the sample prescription.

Record:

- First-attempt answer for each task.
- Correct/incorrect result by task.
- Whether help or voice support was used.
- Completion time, if practical.
- Any task the participant could not complete.

Do not coach the participant before recording the first attempt. If staff explain a symbol, record that assistance separately. This helps the team distinguish independent comprehension from comprehension after explanation.

The test must not imply that a click-through quiz proves medical safety or clinical effectiveness. Report only what was observed in the small prototype test.

## 5. Visual-only interaction

Use the package identity data from the approved visual plan. A participant should be able to select a package marker, match it to a chart marker, choose a quantity by selecting repeated unit icons, and select a time pictogram.

Avoid written questions, numbered options or text-only instructions in the patient interaction. Staff may see labels and results in a separate staff-facing summary.

Do not introduce a symbol or meaning that is not present in the approved plan. Do not independently calculate or alter a dose.

## 6. Optional Tamil and English voice support

Voice is supplementary. The plan must remain understandable without audio.

Implement:

- Tamil (`ta-IN`) and English (`en-IN`) selection where device voices are available.
- Play, pause/stop and replay controls.
- Graceful message when the selected voice is unavailable.
- Spoken instructions generated only from pharmacist-approved prescription fields.
- No additional advice, interpretation or recommendations in the spoken output.

For the hackathon, browser Speech Synthesis may be used if supported. Keep the voice layer isolated so a dedicated TTS provider can be connected later. Do not promise that every device has Tamil voice support.

## 7. Backend integration

Use Member 2's agreed endpoint:

`POST /api/comprehension/submit`

Submit a result containing:

- `plan_id` and plan version.
- Demo session identifier (avoid unnecessary identity data).
- First-attempt medicine-match result.
- First-attempt quantity result.
- First-attempt timing result.
- Food-relation result if applicable.
- Whether voice or staff assistance was used.
- Completion time if available.

Use the backend response as the source of truth for saved status. Show a clear error if the result cannot be saved; do not silently pretend it was recorded.

## 8. Accessibility and safety

- Large touch targets and clear icons.
- Do not use colour as the only distinguishing feature.
- Provide shape and pattern cues matching Member 4's identity system.
- Do not use real patient data in demo sessions.
- Do not give treatment advice or change medicine schedules.
- Never mark a participant as “safe” or “clinically compliant” based on a prototype quiz.
- Label all test data as demonstration/usability observations, not clinical evidence.

## 9. Acceptance checklist

- [ ] Approved text-free plan can be displayed.
- [ ] Patient can attempt package-to-chart matching.
- [ ] Patient can identify whole-unit quantity from pictograms.
- [ ] Patient can identify time from pictograms.
- [ ] Food relation is tested only when applicable.
- [ ] First attempt is recorded before assistance.
- [ ] Assistance and optional voice usage are recorded separately.
- [ ] Staff can view the comprehension summary.
- [ ] Tamil/English voice works where supported and fails gracefully otherwise.
- [ ] Patient-facing chart remains completely text-free.
- [ ] No medicine/dose/timing advice is invented or changed.

## 10. Demo contribution

Run a short independent-use test with a team member acting as a participant who has not been taught the symbols. Give them the synthetic labelled packages and text-free chart. Observe whether they can match the package, identify the quantity and identify the time. Report the actual result honestly, including any confusion. Do not claim that one demonstration proves clinical effectiveness.
