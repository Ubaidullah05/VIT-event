import { useMemo, useRef, useState } from 'react';
import { demoApproved, demoScenarios } from './demo';
import { exportSvgElement, printSvgElement, type ExportFormat } from './export';
import { computeChartLayout, computeStickerSheetLayout } from './layout';
import { MedicationChartSvg } from './MedicationChartSvg';
import { buildPlan } from './plan';
import { StickerSheetSvg, StickerTileSvg } from './StickerSheetSvg';
import type { PrescriptionInput } from './types';
import './visual-plan.css';

export interface VisualMedicationPlanProps {
  initialPrescription?: PrescriptionInput;
  showHeader?: boolean;
}

interface ExportStatus {
  tone: 'idle' | 'pending' | 'success' | 'error';
  message: string;
}

const TIME_LABELS: Record<string, string> = {
  morning: 'Morning',
  midday: 'Midday',
  evening: 'Evening',
  bedtime: 'Bedtime',
};

const FOOD_LABELS: Record<string, string> = {
  before: 'before food',
  with: 'with food',
  after: 'after food',
  none: 'no food relation',
};

/**
 * PictaDose — text-free visual medication plan.
 *
 * Staff-facing controls and the surrounding dashboard may contain text. The
 * exported patient artwork and package stickers are rendered entirely from SVG
 * geometry and are structurally validated before any export or print.
 */
export default function VisualMedicationPlan({
  initialPrescription,
  showHeader = true,
}: VisualMedicationPlanProps) {
  const [prescription, setPrescription] = useState<PrescriptionInput>(
    initialPrescription ?? demoApproved,
  );
  const [status, setStatus] = useState<ExportStatus>({
    tone: 'idle',
    message: '',
  });

  const result = useMemo(() => buildPlan(prescription), [prescription]);
  const plan = result.ok ? result.plan : null;

  const chartLayout = useMemo(
    () => (plan ? computeChartLayout(plan) : null),
    [plan],
  );
  const stickerLayout = useMemo(
    () => (plan ? computeStickerSheetLayout(plan) : null),
    [plan],
  );

  const chartRef = useRef<SVGSVGElement>(null);
  const stickerRef = useRef<SVGSVGElement>(null);

  const activeScenario = demoScenarios.find(
    (scenario) => scenario.prescription === prescription,
  );

  function selectScenario(next: PrescriptionInput) {
    setPrescription(next);
    setStatus({ tone: 'idle', message: '' });
  }

  async function handleExport(kind: 'chart' | 'stickers', format: ExportFormat) {
    const svg = kind === 'chart' ? chartRef.current : stickerRef.current;
    const dimensions = kind === 'chart' ? chartLayout : stickerLayout;

    if (!svg || !dimensions) {
      setStatus({ tone: 'error', message: 'There is nothing to export.' });
      return;
    }

    const baseName = `${kind === 'chart' ? 'pictadose-chart' : 'pictadose-stickers'}-v${prescription.version}`;

    try {
      setStatus({
        tone: 'pending',
        message: 'Validating text-free source before export…',
      });
      await exportSvgElement(svg, {
        format,
        fileName: baseName,
        width: dimensions.width,
        height: dimensions.height,
      });
      setStatus({
        tone: 'success',
        message: `${format.toUpperCase()} exported after zero-text validation.`,
      });
    } catch (error) {
      setStatus({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'The export was blocked.',
      });
    }
  }

  function handlePrintStickers() {
    if (!stickerRef.current || !stickerLayout) {
      setStatus({ tone: 'error', message: 'There is nothing to print.' });
      return;
    }

    try {
      printSvgElement(
        stickerRef.current,
        stickerLayout.width,
        stickerLayout.height,
      );
      setStatus({
        tone: 'success',
        message: 'Sticker sheet sent to print after zero-text validation.',
      });
    } catch (error) {
      setStatus({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'Printing was blocked.',
      });
    }
  }

  return (
    <div className="pictadose">
      {showHeader && (
        <header className="hero">
          <p className="eyebrow">PictaDose · VIT Unscripted · Track 02</p>
          <h1>Text-free visual medication plan</h1>
          <p className="hero-copy">
            Staff tools below may use words. The white artwork frames and the
            printed package stickers contain only pictograms, shapes, patterns
            and lines — no text, numbers, names or dates.
          </p>
        </header>
      )}

      <section className="panel" aria-label="Demo scenarios">
        <div className="panel-head">
          <h2>Demo scenarios</h2>
          <p>
            Switch between an approved plan and blocked inputs. Blocked inputs
            never produce patient artwork.
          </p>
        </div>
        <div className="scenario-grid">
          {demoScenarios.map((scenario) => {
            const isActive = activeScenario?.id === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                className={`scenario${isActive ? ' scenario-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => selectScenario(scenario.prescription)}
              >
                <span className="scenario-label">{scenario.label}</span>
                <span className="scenario-description">
                  {scenario.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="panel" aria-label="Generation gate">
        <div className="panel-head">
          <h2>Generation gate</h2>
          <p>
            A plan is generated only from an approved, current prescription
            whose structured data can be shown unambiguously.
          </p>
        </div>

        {result.ok ? (
          <div className="gate gate-ok" role="status">
            <span className="gate-dot" aria-hidden="true" />
            <div>
              <strong>Approved and current — plan generated.</strong>
              <p>
                Plan {prescription.plan_id}, version {prescription.version}.
                Identity markers are stable for this version.
              </p>
            </div>
          </div>
        ) : (
          <div className="gate gate-blocked" role="alert">
            <span className="gate-dot" aria-hidden="true" />
            <div>
              <strong>Plan generation blocked.</strong>
              <ul>
                {result.errors.map((error, index) => (
                  <li key={`${error.code}-${index}`}>{error.message}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {plan && (
        <>
          <section className="panel" aria-label="Staff prescription summary">
            <div className="panel-head">
              <h2>Staff summary</h2>
              <p>
                Text is allowed here. Medicine names stay on the staff side and
                on the legitimate pharmacy label; the marker is only an
                additional matching aid.
              </p>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Marker</th>
                    <th scope="col">Medicine ID</th>
                    <th scope="col">Dose</th>
                    <th scope="col">Schedule</th>
                    <th scope="col">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.medications.map((medication) => (
                    <tr key={medication.medicine_id}>
                      <td>
                        <code>{medication.identity.key}</code>
                      </td>
                      <td>{medication.medicine_id}</td>
                      <td>
                        {medication.dose_units} × {medication.dose_unit}
                      </td>
                      <td>
                        {medication.schedule
                          .map(
                            (entry) =>
                              `${TIME_LABELS[entry.time_of_day]} (${FOOD_LABELS[entry.food_relation]})`,
                          )
                          .join(' · ')}
                      </td>
                      <td>
                        {typeof medication.duration_days === 'number'
                          ? `${medication.duration_days} days`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel" aria-label="Patient chart">
            <div className="panel-head">
              <h2>Patient chart preview</h2>
              <p>
                Everything inside the white frame is exported artwork. It
                contains no words, letters, numbers, names or dates.
              </p>
            </div>
            <div className="artwork-frame">
              <MedicationChartSvg ref={chartRef} plan={plan} scope="chart" />
            </div>
            <div className="toolbar">
              <button type="button" onClick={() => handleExport('chart', 'svg')}>
                Download chart SVG
              </button>
              <button type="button" onClick={() => handleExport('chart', 'png')}>
                Download chart PNG
              </button>
              <button type="button" onClick={() => handleExport('chart', 'pdf')}>
                Download chart PDF
              </button>
            </div>
          </section>

          <section className="panel" aria-label="Package stickers">
            <div className="panel-head">
              <h2>Matching package stickers</h2>
              <p>
                The sticker uses exactly the same shape, colour and pattern as
                the chart row. The marker is assigned by the system and attached
                by the pharmacist or caregiver.
              </p>
            </div>
            <div className="artwork-frame">
              <StickerSheetSvg ref={stickerRef} plan={plan} scope="sticker" />
            </div>
            <div className="toolbar">
              <button type="button" onClick={handlePrintStickers}>
                Print sticker sheet
              </button>
              <button
                type="button"
                onClick={() => handleExport('stickers', 'svg')}
              >
                Download stickers SVG
              </button>
              <button
                type="button"
                onClick={() => handleExport('stickers', 'png')}
              >
                Download stickers PNG
              </button>
              <button
                type="button"
                onClick={() => handleExport('stickers', 'pdf')}
              >
                Download stickers PDF
              </button>
            </div>
          </section>

          <section className="panel" aria-label="Physical package demo">
            <div className="panel-head">
              <h2>Physical matching demo</h2>
              <p>
                Two synthetic packages carry different PictaDose stickers. Match
                them to the same symbols in the chart. The marker is never based
                on how a tablet or capsule actually looks.
              </p>
            </div>
            <div className="packages">
              {plan.medications.slice(0, 2).map((medication, index) => (
                <figure className="package" key={medication.medicine_id}>
                  <div
                    className={`package-box package-box-${index % 2}`}
                    aria-hidden="true"
                  >
                    <StickerTileSvg
                      medication={medication}
                      scope={`package-${index}`}
                    />
                  </div>
                  <figcaption>
                    Demo package {index + 1} — marker{' '}
                    <code>{medication.identity.key}</code>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="safety-note">
              Safety distinction: PictaDose markers are newly assigned matching
              aids, not medicine identifiers. They must never be inferred from a
              tablet or capsule&apos;s real colour, shape, imprint or
              appearance.
            </p>
          </section>

          <div
            className={`export-status export-status-${status.tone}`}
            role="status"
            aria-live="polite"
          >
            {status.message}
          </div>
        </>
      )}
    </div>
  );
}
