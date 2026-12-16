const RISK_LABELS = ['', 'Very low risk', 'Low risk', 'Medium risk', 'High risk', 'Very high risk'];

/** Risk 1–5 as five dots. */
export const RiskDots = ({ level }: { level: number }) => (
  <span className="inline-flex items-center gap-0.5" role="img" aria-label={RISK_LABELS[level] ?? `Risk ${level} of 5`} title={RISK_LABELS[level]}>
    {[1, 2, 3, 4, 5].map((dot) => (
      <span key={dot} className={`h-1.5 w-1.5 rounded-full ${dot <= level ? 'bg-rose-500' : 'bg-slate-200'}`} />
    ))}
  </span>
);

export const riskLabel = (level: number) => RISK_LABELS[level] ?? '';
