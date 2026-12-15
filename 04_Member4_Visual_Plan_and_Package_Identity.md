# Member 4 — Text-Free Visual Medication Plan & Package Identity

**Primary owner:** Member 4 — UI/UX and visual-system developer  
**Primary implementation file:** `frontend/src/features/visual-plan/VisualMedicationPlan.tsx`  
**Product:** PictaDose  
**Track:** VIT Unscripted — Track 02, *Care for Patients Who Can't Read*

## 1. Your mission

Build PictaDose's most important patient-facing feature: a medication plan that allows a person who cannot read to identify **which medicine, how much and when** without reading a single word.

The visual plan is the centre of the product. It is not a decorative dashboard widget. The chart and its matching package stickers must form one consistent visual system.

## 2. Ownership and boundaries

You own:

- `frontend/src/features/visual-plan/VisualMedicationPlan.tsx`
- Visual layout, SVG/pictogram rendering, medicine identity assignment, sticker rendering and export logic for this feature.

Coordinate the plan data and generation gate with Member 2. Coordinate the approved prescription fields with Member 3. Member 5 uses the plan's visual identifiers in the patient independent-use flow.

Do not independently change the extraction schema or backend endpoints.

## 3. Personalised medicine-package identity

For every medicine in an approved prescription, assign a unique, stable visual identity made from a combination of:

- Geometric shape (circle, triangle, square, diamond, etc.).
- Colour.
- Internal pattern (dots, stripes, crosshatch, rings, etc.).

Requirements:

- The same identity appears in the medication chart and on the corresponding medicine-package sticker.
- Identities must be distinct within one prescription.
- Use more than colour; colour-blind users must have shape/pattern cues.
- Keep the assignment stable for a given prescription version.
- If a prescription is changed and re-approved, version the plan and regenerate labels consistently.
- Provide a visual-only package sticker sheet for printing.

**Critical safety distinction:** these are newly assigned matching markers for the patient's packages. They are not medicine identifiers. Never infer a medicine from the actual tablet/capsule colour, shape, imprint or appearance. The medicine name remains available to staff in the staff portal and on the legitimate pharmacy label; the PictaDose marker is an additional matching aid.

## 4. Representing medicine, quantity and timing

### Which medicine

Show the medicine's assigned package marker prominently in its chart row. Repeat the same marker on the package sticker.

### How much

For the supported MVP, show whole-unit quantities using repeated, consistent tablet/capsule pictograms. Example: one unit is shown by one unit icon; two units by two icons. Do not display numeric dose labels.

Do not represent fractional, split-tablet or complex liquid quantities. Those schedules must be blocked by the safety gate.

### When

Use clear visual time-of-day symbols only when supported by the verified prescription:

- Morning — sunrise.
- Midday — sun high in the sky.
- Evening — sunset.
- Bedtime — moon/stars.

Do not assume that “once daily” means morning or that a vague instruction maps to a particular symbol. If the prescription does not establish a safe visual timing, do not generate the plan.

### Food relationship

When explicitly prescribed, use a tested pictorial sequence to represent before food, with food or after food. Do not add a food symbol if the prescription does not state a relationship. Do not invent food advice.

### Duration

Represent duration only when the verified duration can be represented unambiguously using visual day markers. If the duration representation would be unclear, block generation rather than make the patient guess.

## 5. Strict zero-text patient plan

The exported patient-facing chart must contain:

- No words.
- No letters.
- No numbers or digits.
- No medicine names.
- No patient name.
- No title or heading.
- No textual legend.
- No dates or written instructions.
- No watermark or explanatory footer.

It may contain only pictograms, shapes, patterns, lines and visual sequences.

Staff-facing controls and surrounding staff dashboard may contain text. Keep those separate from the exported patient artwork.

## 6. Export and zero-text validation

Prefer rendering the chart using SVG geometry and paths rather than text nodes. Generate:

- Text-free SVG source.
- PNG export.
- PDF export if the available library can preserve a text-free vector/image output.
- Matching visual-only package stickers.

Implement structural validation before export:

- Reject SVG containing `<text>`, `<tspan>`, `<textPath>` or other textual elements.
- Do not include textual labels in the SVG title/description or visible artwork.
- Ensure PDF generation embeds the chart as vector paths or a raster image and does not add text.
- OCR may be used as an additional check, but it is not a substitute for checking the generated source structure.
- If validation fails, block export and show the reason to staff outside the patient artwork.

Do not simply strip text after generation if that would remove essential meaning. Fix the visual design instead.

## 7. Accessibility and comprehension-oriented design

- Symbols should be large and visually distinct.
- Avoid relying on colour alone.
- Use consistent placement and reading direction.
- Minimise clutter and avoid tiny details.
- Do not assume pictograms are universally understood; they must be tested with representative users.
- The patient should not need to read a legend to interpret the chart.

The visual system must distinguish at least the medicine identity, dose quantity and administration time. Food and duration indicators must be added only when needed and clearly represented.

## 8. Shared input contract

Consume only an approved, current prescription/plan. Each medication item should provide:

- `medicine_id`
- `dose_units` (positive whole integer for supported MVP)
- `dose_unit` (`tablet` or `capsule`)
- `schedule[]` with explicit `time_of_day` and `food_relation`
- `duration_days` when safely representable
- prescription/plan version identifier

The component must not decide clinical meaning from medicine names. It converts approved structured data into visual elements using deterministic rules.

## 9. Acceptance checklist

- [ ] Plan cannot be generated from an unapproved or outdated prescription.
- [ ] Each medicine has a unique shape + colour + pattern identity.
- [ ] Package stickers use exactly the same identity as the chart.
- [ ] Dose quantity is shown using repeated unit icons, not numbers.
- [ ] Timing is shown with correct visual time cues.
- [ ] Food cues appear only when explicitly prescribed.
- [ ] Unsupported schedules are blocked, not approximated.
- [ ] Exported plan has no text or numbers.
- [ ] SVG/source structural validation runs before export.
- [ ] PNG export works; PDF is provided only if safely supported.
- [ ] Staff can print the matching package sticker sheet.
- [ ] Symbols are clear at normal print size.

## 10. Demo contribution

Demonstrate the physical matching concept: show two synthetic medicine packages with different PictaDose stickers, then show the text-free chart with the same two symbols. Explain that the marker is assigned by the system and attached by the pharmacist/caregiver; it is not based on pill appearance. Show dose quantity and time using pictograms only.
