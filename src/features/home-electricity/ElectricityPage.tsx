import { CalendarRange, Gauge, Lightbulb, Plug, PlugZap, Plus, ReceiptText, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ELECTRICITY_TIPS, MAINS_VOLTAGE, TARIFFS, TARIFFS_AS_OF } from '../../data/electricity';
import {
  applianceCost,
  checkPlug,
  createExampleAppliance,
  ELECTRICITY_LIMITS,
  homeTotals,
  tariffPrice,
  usageHint,
  type PlugCheck,
} from '../../lib/electricity';
import { formatIdNumber, formatPercentId, formatRupiah } from '../../lib/format';
import { createId } from '../../lib/id';
import { Badge, type BadgeTone } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { useConfirmDelete } from '../../shared/components/ConfirmProvider';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field, NumberInput, Select } from '../../shared/components/FormFields';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { RowActions } from '../../shared/components/RowActions';
import { StatTile } from '../../shared/components/StatTile';
import { useToast } from '../../shared/components/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { Appliance, TariffId } from '../../types';
import { ApplianceModal } from './ApplianceModal';

const TARIFF_OPTIONS = TARIFFS.map((tariff) => ({
  value: tariff.id,
  label: tariff.id === 'custom' ? tariff.label : `${tariff.label} — Rp ${formatIdNumber(tariff.pricePerKwh, 2)}/kWh`,
}));

const formatKwh = (kwh: number) => `${formatIdNumber(kwh, kwh < 1 ? 3 : 2)} kWh`;

const formatMinutes = (minutes: number) =>
  minutes < 1 ? `${formatIdNumber(Math.round(minutes * 60))} seconds` : minutes < 120 ? `${formatIdNumber(minutes, 1)} minutes` : `${formatIdNumber(minutes / 60, 1)} hours`;

const PLUG_BADGE: Record<Exclude<PlugCheck['status'], 'none'>, { tone: BadgeTone; label: string }> = {
  ok: { tone: 'success', label: 'Plug OK' },
  tight: { tone: 'warning', label: 'Plug near its limit' },
  over: { tone: 'danger', label: 'Plug overloaded' },
};

const plugText = (check: PlugCheck, plugAmps: number) => {
  const draw = `${formatIdNumber(check.amps, 1)} A of ${plugAmps} A (${formatPercentId(check.load * 100, 0)})`;
  if (check.status === 'ok') return `${draw}: within the 80% safe limit.`;
  if (check.status === 'tight') return `${draw}: above the 80% safe limit (${formatIdNumber(check.safeWatts)} W). The plug can get hot on long use; plug it straight into the wall.`;
  return `${draw}: more than the plug is rated for. Unplug it from this plug and use the wall socket or a dedicated circuit.`;
};

export const ElectricityPage = () => {
  const { data, update } = useAppData();
  const confirmDelete = useConfirmDelete();
  const showToast = useToast();
  const [modalAppliance, setModalAppliance] = useState<Appliance | null | undefined>(undefined);
  const { home } = data;
  const [customDraft, setCustomDraft] = useState<number | ''>(home.customTariff || '');
  const price = tariffPrice(home);
  const totals = useMemo(() => homeTotals(home.appliances, price), [home.appliances, price]);
  const customError =
    home.tariffId !== 'custom'
      ? undefined
      : customDraft === ''
        ? 'Enter your rate per kWh'
        : customDraft < ELECTRICITY_LIMITS.customTariff.min || customDraft > ELECTRICITY_LIMITS.customTariff.max
          ? 'Enter Rp 1 to Rp 100.000 per kWh'
          : undefined;

  const setTariff = (tariffId: TariffId) => update((current) => ({ ...current, home: { ...current.home, tariffId } }));

  const setCustomTariff = (value: number | '') => {
    setCustomDraft(value);
    if (value !== '' && value >= ELECTRICITY_LIMITS.customTariff.min && value <= ELECTRICITY_LIMITS.customTariff.max) {
      update((current) => ({ ...current, home: { ...current.home, customTariff: value } }));
    }
  };

  const addExample = () => {
    update((current) => ({ ...current, home: { ...current.home, appliances: [...current.home.appliances, createExampleAppliance(createId())] } }));
    showToast('Example added: instant water heater');
  };

  const handleDelete = async (appliance: Appliance) => {
    if (!(await confirmDelete(appliance.name))) return;
    update((current) => ({ ...current, home: { ...current.home, appliances: current.home.appliances.filter((item) => item.id !== appliance.id) } }));
  };

  const hasExample = home.appliances.some((appliance) => appliance.name === createExampleAppliance('').name);

  return (
    <>
      <PageHeader
        title="Electricity"
        description="What each appliance costs a day, a month and a year, and whether its plug can carry it."
        actions={
          <Button icon={<Plus size={16} />} onClick={() => setModalAppliance(null)}>
            Add appliance
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div>
          <Card title="Your PLN tariff" icon={<ReceiptText />} subtitle="Saved automatically on this device.">
            <div className="space-y-3">
              <Field label="Power group">
                <Select value={home.tariffId} options={TARIFF_OPTIONS} onValueChange={setTariff} aria-label="Tariff" />
              </Field>
              {home.tariffId === 'custom' && (
                <Field label="Rate per kWh" required error={customError} hint="As shown in PLN Mobile or on your bill.">
                  <NumberInput value={customDraft} onValueChange={setCustomTariff} step={0.01} suffix="Rp/kWh" className="text-right tabular-nums" aria-label="Rate per kWh" />
                </Field>
              )}
              <p className="text-xs text-slate-500">
                PLN household rates for {TARIFFS_AS_OF} (unchanged that quarter). Rates can change every three months: check PLN Mobile. The
                street-lighting tax (PPJ, about 3–10%) is not included.
              </p>
            </div>
          </Card>

        </div>

        <div className="min-w-0 space-y-5">
          {price === 0 && (
            <Notice icon={<ShieldAlert size={16} />}>Enter your rate per kWh to see the costs.</Notice>
          )}

          {home.appliances.length > 0 && (
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
              <StatTile tone="indigo" label="Per day" value={formatRupiah(totals.perDay)} hint="All appliances, on average" icon={<Zap />} />
              <StatTile tone="amber" label="Per month" value={formatRupiah(totals.perMonth)} hint={`${formatKwh(totals.kwhPerMonth)} a month`} icon={<CalendarRange />} />
              <StatTile tone="emerald" label="Per year" value={formatRupiah(totals.perYear)} hint="If use stays like this" icon={<Gauge />} />
              <StatTile tone="sky" label="Rate used" value={price > 0 ? `Rp ${formatIdNumber(price, 2)}` : '—'} hint="Per kWh, before tax" icon={<ReceiptText />} />
            </div>
          )}

          {home.appliances.length === 0 ? (
            <Card>
              <EmptyState
                icon={<PlugZap size={22} />}
                title="No appliances yet"
                description="Add an appliance with its watts and how long it runs, or start from the example: an instant water heater measured by a smart plug."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button variant="secondary" icon={<Sparkles size={16} />} onClick={addExample}>
                      Add example
                    </Button>
                    <Button icon={<Plus size={16} />} onClick={() => setModalAppliance(null)}>
                      Add appliance
                    </Button>
                  </div>
                }
              />
            </Card>
          ) : (
            <>
              {home.appliances.map((appliance) => {
                const cost = applianceCost(appliance, price);
                const plug = checkPlug(appliance.watts, appliance.plugAmps);
                const hint = usageHint(appliance);
                return (
                  <Card
                    key={appliance.id}
                    title={appliance.name}
                    icon={<Plug />}
                    subtitle={`${formatIdNumber(appliance.watts)} W · ${
                      appliance.usageMode === 'measured'
                        ? `${formatKwh(appliance.measuredKwh)} measured over ${formatIdNumber(appliance.measuredDays)} days`
                        : `${formatIdNumber(appliance.minutesPerDay)} minutes a day`
                    }${appliance.note ? ` · ${appliance.note}` : ''}`}
                    action={<RowActions itemLabel={appliance.name} onEdit={() => setModalAppliance(appliance)} onDelete={() => handleDelete(appliance)} />}
                  >
                    <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      {[
                        { label: 'Per day', value: formatRupiah(cost.perDay), note: formatKwh(cost.kwhPerDay) },
                        { label: 'Per month', value: formatRupiah(cost.perMonth), note: formatKwh(cost.kwhPerMonth) },
                        { label: 'Per year', value: formatRupiah(cost.perYear), note: formatKwh(cost.kwhPerDay * 365) },
                        cost.perUse === null
                          ? { label: 'Runs a day', value: formatMinutes(cost.minutesPerDay), note: 'At full power' }
                          : { label: `Per use (${formatIdNumber(appliance.minutesPerUse)} min)`, value: formatRupiah(cost.perUse), note: `Runs ${formatMinutes(cost.minutesPerDay)} a day` },
                      ].map((item) => (
                        <div key={item.label} className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-100/60">
                          <dt className="text-xs text-slate-500">{item.label}</dt>
                          <dd className="font-semibold tabular-nums text-slate-900">{item.value}</dd>
                          <dd className="text-xs tabular-nums text-slate-500">{item.note}</dd>
                        </div>
                      ))}
                    </dl>

                    <div className="mt-3 space-y-2 text-sm">
                      {plug.status === 'none' ? (
                        <p className="text-xs text-slate-500">
                          Draws {formatIdNumber(plug.amps, 1)} A at {MAINS_VOLTAGE} V. Not on a smart plug or extension.
                        </p>
                      ) : (
                        <div className="flex flex-wrap items-start gap-2">
                          <Badge tone={PLUG_BADGE[plug.status].tone}>{PLUG_BADGE[plug.status].label}</Badge>
                          <span className="min-w-0 flex-1 text-xs text-slate-600">{plugText(plug, appliance.plugAmps)}</span>
                        </div>
                      )}
                      {hint === 'low' && (
                        <Notice size="sm" icon={<ShieldAlert size={14} />}>
                          Under a minute a day at full power. Either it is hardly used, or the plug does not measure all of its use: check the
                          reading.
                        </Notice>
                      )}
                    </div>
                  </Card>
                );
              })}
              {!hasExample && (
                <div className="text-right">
                  <Button variant="ghost" icon={<Sparkles size={16} />} onClick={addExample}>
                    Add example
                  </Button>
                </div>
              )}
            </>
          )}

          <Card title="Good to know" icon={<Lightbulb />} tone="amber">
            <ul className="space-y-3 text-sm">
              {ELECTRICITY_TIPS.map((tip) => (
                <li key={tip.title}>
                  <span className="block font-semibold text-slate-800">{tip.title}</span>
                  <span className="text-slate-600">{tip.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <ApplianceModal isOpen={modalAppliance !== undefined} appliance={modalAppliance} onClose={() => setModalAppliance(undefined)} />
    </>
  );
};
