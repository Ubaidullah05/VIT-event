import { useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n';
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
  const { t } = useLanguage();
  const [prescription, setPrescription] = useState<PrescriptionInput>(
    initialPrescription ?? demoApproved,
  );
  const [status, setStatus] = useState<ExportStatus>({
    tone: 'idle',
    message: '',
  });

  const timeLabels: Record<string, string> = {
    morning: t.common.morning,
    midday: t.common.midday,
    evening: t.common.evening,
    bedtime: t.common.bedtime,
  };

  const foodLabels: Record<string, string> = {
    before: t.common.beforeFood,
    with: t.common.withFood,
    after: t.common.afterFood,
    none: t.common.noFoodRequirement,
  };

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
      setStatus({ tone: 'error', message: t.visualPlan.nothingToExport });
      return;
    }

    const baseName = `${kind === 'chart' ? 'pictadose-chart' : 'pictadose-stickers'}-v${prescription.version}`;

    try {
      setStatus({
        tone: 'pending',
        message: t.visualPlan.statusValidating,
      });
      await exportSvgElement(svg, {
        format,
        fileName: baseName,
        width: dimensions.width,
        height: dimensions.height,
      });
      setStatus({
        tone: 'success',
        message: `${format.toUpperCase()} ${t.visualPlan.statusExportedSuffix}`,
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
      setStatus({ tone: 'error', message: t.visualPlan.nothingToPrint });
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
        message: t.visualPlan.statusPrinted,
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
          <p className="eyebrow">{t.visualPlan.eyebrow}</p>
          <h1>{t.visualPlan.title}</h1>
          <p className="hero-copy">{t.visualPlan.heroCopy}</p>
        </header>
      )}

      <section className="panel" aria-label={t.visualPlan.demoScenariosTitle}>
        <div className="panel-head">
          <h2>{t.visualPlan.demoScenariosTitle}</h2>
          <p>{t.visualPlan.demoScenariosDesc}</p>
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

      <section className="panel" aria-label={t.visualPlan.generationGateTitle}>
        <div className="panel-head">
          <h2>{t.visualPlan.generationGateTitle}</h2>
          <p>{t.visualPlan.generationGateDesc}</p>
        </div>

        {result.ok ? (
          <div className="gate gate-ok" role="status">
            <span className="gate-dot" aria-hidden="true" />
            <div>
              <strong>{t.visualPlan.gateOkTitle}</strong>
              <p>
                {t.visualPlan.gateOkBodyPrefix} {prescription.plan_id},{' '}
                {t.visualPlan.gateOkVersion} {prescription.version}.{' '}
                {t.visualPlan.gateOkBodySuffix}
              </p>
            </div>
          </div>
        ) : (
          <div className="gate gate-blocked" role="alert">
            <span className="gate-dot" aria-hidden="true" />
            <div>
              <strong>{t.visualPlan.gateBlockedTitle}</strong>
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
          <section className="panel" aria-label={t.visualPlan.staffSummaryTitle}>
            <div className="panel-head">
              <h2>{t.visualPlan.staffSummaryTitle}</h2>
              <p>{t.visualPlan.staffSummaryDesc}</p>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t.visualPlan.colMarker}</th>
                    <th scope="col">{t.visualPlan.colMedicineId}</th>
                    <th scope="col">{t.visualPlan.colDose}</th>
                    <th scope="col">{t.visualPlan.colSchedule}</th>
                    <th scope="col">{t.visualPlan.colDuration}</th>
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
                        {medication.dose_units} ×{' '}
                        {medication.dose_unit === 'capsule'
                          ? medication.dose_units === 1
                            ? t.common.capsuleSingular
                            : t.common.capsulePlural
                          : medication.dose_units === 1
                            ? t.common.tabletSingular
                            : t.common.tabletPlural}
                      </td>
                      <td>
                        {medication.schedule
                          .map(
                            (entry) =>
                              `${timeLabels[entry.time_of_day] ?? entry.time_of_day} (${foodLabels[entry.food_relation] ?? entry.food_relation})`,
                          )
                          .join(' · ')}
                      </td>
                      <td>
                        {typeof medication.duration_days === 'number'
                          ? `${medication.duration_days} ${
                              medication.duration_days === 1
                                ? t.common.daySingular
                                : t.common.dayPlural
                            }`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel" aria-label={t.visualPlan.chartPreviewTitle}>
            <div className="panel-head">
              <h2>{t.visualPlan.chartPreviewTitle}</h2>
              <p>{t.visualPlan.chartPreviewDesc}</p>
            </div>
            <div className="artwork-frame">
              <MedicationChartSvg ref={chartRef} plan={plan} scope="chart" />
            </div>
            <div className="toolbar">
              <button type="button" onClick={() => handleExport('chart', 'svg')}>
                {t.visualPlan.downloadChartSvg}
              </button>
              <button type="button" onClick={() => handleExport('chart', 'png')}>
                {t.visualPlan.downloadChartPng}
              </button>
              <button type="button" onClick={() => handleExport('chart', 'pdf')}>
                {t.visualPlan.downloadChartPdf}
              </button>
            </div>
          </section>

          <section className="panel" aria-label={t.visualPlan.stickersTitle}>
            <div className="panel-head">
              <h2>{t.visualPlan.stickersTitle}</h2>
              <p>{t.visualPlan.stickersDesc}</p>
            </div>
            <div className="artwork-frame">
              <StickerSheetSvg ref={stickerRef} plan={plan} scope="sticker" />
            </div>
            <div className="toolbar">
              <button type="button" onClick={handlePrintStickers}>
                {t.visualPlan.printStickers}
              </button>
              <button
                type="button"
                onClick={() => handleExport('stickers', 'svg')}
              >
                {t.visualPlan.downloadStickersSvg}
              </button>
              <button
                type="button"
                onClick={() => handleExport('stickers', 'png')}
              >
                {t.visualPlan.downloadStickersPng}
              </button>
              <button
                type="button"
                onClick={() => handleExport('stickers', 'pdf')}
              >
                {t.visualPlan.downloadStickersPdf}
              </button>
            </div>
          </section>

          <section className="panel" aria-label={t.visualPlan.physicalDemoTitle}>
            <div className="panel-head">
              <h2>{t.visualPlan.physicalDemoTitle}</h2>
              <p>{t.visualPlan.physicalDemoDesc}</p>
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
                    {t.visualPlan.demoPackagePrefix} {index + 1} —{' '}
                    {t.visualPlan.markerLabel}{' '}
                    <code>{medication.identity.key}</code>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="safety-note">
              <strong>{t.visualPlan.safetyNoteTitle}</strong>{' '}
              {t.visualPlan.safetyNoteBody}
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
