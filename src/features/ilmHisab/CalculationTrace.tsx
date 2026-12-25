'use client';

/**
 * "How this was calculated": an ordered, step-by-step breakdown of a
 * calculation, built on the existing InfoDisclosure (chevron variant). Free
 * for everyone. Every breakdown names the Abjad system used at the top.
 */
import { InfoDisclosure } from '@/src/features/calculator/components/InfoDisclosure';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { abjadSystemUsedCopy } from '@/src/lib/abjadSystemUsedCopy';
import type { Language } from '@/src/lib/translations';
import type { CalculationTrace as Trace, TraceStep } from './calculators';
import { fill, hisabStrings } from './i18n';

const nf = (lang: string) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US');

/** Long subtraction lists: first 4 … last 3. */
function workingList(working: number[]): (number | '…')[] {
  return working.length <= 12 ? working : [...working.slice(0, 4), '…', ...working.slice(-3)];
}

function Step({ step, lang }: { step: TraceStep; lang: string }) {
  const s = hisabStrings(lang);
  const n = nf(lang);
  switch (step.kind) {
    case 'value':
      return (
        <li className="space-y-0.5">
          <div>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {step.label === 'hijriDay' ? s.labels.hijriDay : s.labels[step.label]}
            </span>
            {step.text ? (
              <>
                {' '}
                <bdi lang="ar" dir="rtl" className="font-arabic" data-clarity-mask="true">
                  {step.text}
                </bdi>
              </>
            ) : null}
            {': '}
            <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{n.format(step.value)}</span>
          </div>
          {step.letters && step.letters.length > 0 ? (
            <div dir="rtl" lang="ar" className="font-arabic text-xs leading-relaxed text-slate-500 dark:text-slate-400" data-no-ar>
              {step.letters.map((l, i) => (
                <span key={i}>
                  {i > 0 ? ' + ' : ''}
                  {l.char} <span className="tabular-nums" dir="ltr">{l.value}</span>
                </span>
              ))}
              {' = '}
              <span className="tabular-nums" dir="ltr">{step.value}</span>
            </div>
          ) : null}
        </li>
      );
    case 'subtotal':
      return (
        <li>
          <span className="font-medium text-slate-700 dark:text-slate-200">{s.totalBeforeReduction}</span>
          {': '}
          <span dir="ltr" className="tabular-nums">
            {step.parts.map((p) => n.format(p)).join(' + ')} = <strong className="text-slate-900 dark:text-slate-100">{n.format(step.value)}</strong>
          </span>
        </li>
      );
    case 'reduce':
      return (
        <li className="space-y-1">
          <div className="tabular-nums">
            {fill(s.reduceLine, { total: n.format(step.total), n: step.n, result: n.format(step.result) })}
          </div>
          {step.working.length > 1 ? (
            <details className="text-xs">
              <summary className="cursor-pointer text-indigo-600 dark:text-indigo-400">{s.showWorking}</summary>
              <div dir="ltr" className="mt-1 tabular-nums text-slate-500 dark:text-slate-400">
                {workingList(step.working)
                  .map((w) => (w === '…' ? '…' : n.format(w)))
                  .join(' → ')}
                {` (− ${step.n})`}
              </div>
            </details>
          ) : null}
        </li>
      );
    case 'multiply':
      return (
        <li className="tabular-nums" dir="ltr">
          {fill(s.multiplyLine, { a: n.format(step.a), b: n.format(step.b), result: n.format(step.result) })}
        </li>
      );
    case 'note':
      return <li className="text-xs text-slate-500 dark:text-slate-400">{s.notes[step.note]}</li>;
  }
}

/** The steps themselves (no disclosure): used inside CalculationTrace and in tests. */
export function TraceSteps({
  trace,
  lang,
  systemLabels,
}: {
  trace: Trace;
  lang: string;
  systemLabels: { maghribi: string; mashriqi: string };
}) {
  const system = trace.system === 'mashriqi' ? 'Mashriqi' : 'Maghribi';
  const { line } = abjadSystemUsedCopy(lang as Language, system, systemLabels);
  return (
    <div className="space-y-2" data-testid="calculation-trace">
      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200" data-trace-system={trace.system}>
        {line}
      </p>
      <ol className="list-decimal space-y-1.5 ps-5">
        {trace.steps.map((step, i) => (
          <Step key={i} step={step} lang={lang} />
        ))}
      </ol>
    </div>
  );
}

export function CalculationTrace({ trace, label }: { trace: Trace; label?: string }) {
  const { uiLanguage, t } = useLanguage();
  const s = hisabStrings(uiLanguage);
  return (
    <InfoDisclosure icon="chevron" label={label ?? s.howCalculated}>
      <TraceSteps
        trace={trace}
        lang={uiLanguage}
        systemLabels={{ maghribi: t.abjadSystem.maghribi, mashriqi: t.abjadSystem.mashriqi }}
      />
    </InfoDisclosure>
  );
}
