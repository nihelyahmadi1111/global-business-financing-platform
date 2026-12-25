import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { SELECTABLE_CURRENCIES, type SelectableCurrencyOption } from '../utils/currencies.ts';

interface CurrencySelectorProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (nextCurrency: string) => void;
  currencies?: SelectableCurrencyOption[];
  disabled?: boolean;
  className?: string;
  compact?: boolean;
}

export const CurrencySelector: React.FC<CurrencySelectorProps> = ({
  id = 'user-currency-selector',
  label,
  value,
  onChange,
  currencies = SELECTABLE_CURRENCIES,
  disabled = false,
  className = '',
  compact = false,
}) => {
  const { tr } = useLanguage();
  const effectiveLabel = label ?? tr('Select your currency', 'Sélectionnez votre devise');
  return (
    <div className={`flex ${compact ? 'flex-col sm:flex-row sm:items-center gap-2' : 'flex-col gap-1.5'} ${className}`}>
      <label
        htmlFor={id}
        className="text-xs font-semibold text-[#102440] whitespace-nowrap"
      >
        {effectiveLabel}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`px-3.5 py-2 text-xs font-medium bg-white border rounded-lg text-[#102440] focus:outline-none focus:border-[#102440] disabled:bg-slate-100 disabled:text-slate-500 ${
          value === '' ? 'border-amber-400' : 'border-slate-300'
        }`}
      >
        <option value="">{tr('No currency selected', 'Aucune devise sélectionnée')}</option>
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} — {c.name}
          </option>
        ))}
      </select>
    </div>
  );
};

interface CurrencyRequiredBannerProps {
  message?: string;
}

export const CurrencyRequiredBanner: React.FC<CurrencyRequiredBannerProps> = ({ message }) => {
  const { tr } = useLanguage();
  return (
    <div
      role="status"
      className="p-4 rounded-lg border border-amber-300 bg-[#F6EFE2] text-[#102440] flex items-center gap-3 text-xs font-medium"
    >
      <AlertTriangle className="w-4 h-4 text-[#A48449] shrink-0" />
      <span>{message ?? tr('Please select a currency to start using this financial tool.', 'Sélectionnez une devise pour utiliser cet outil financier.')}</span>
    </div>
  );
};

interface CurrencySwitchConfirmProps {
  fromCurrency: string;
  toCurrency: string;
  onClearAndSwitch: () => void;
  onConfirmKeepNominal: () => void;
  onCancel: () => void;
}

export const CurrencySwitchConfirmPanel: React.FC<CurrencySwitchConfirmProps> = ({
  fromCurrency,
  toCurrency,
  onClearAndSwitch,
  onConfirmKeepNominal,
  onCancel,
}) => {
  const { tr } = useLanguage();
  const targetLabel = toCurrency === '' ? tr('No currency selected', 'Aucune devise sélectionnée') : toCurrency;
  return (
    <div
      role="alertdialog"
      aria-labelledby="currency-switch-title"
      className="p-5 rounded-xl border border-amber-300 bg-[#F6EFE2] text-[#102440] space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div id="currency-switch-title" className="text-sm font-semibold text-[#102440]">
            {tr(`Confirm currency change (${fromCurrency} → ${targetLabel})`, `Confirmer le changement de devise (${fromCurrency} → ${targetLabel})`)}
          </div>
          <p className="text-xs text-[#263445] leading-relaxed">
            {tr(
              `Changing the currency does not convert entered amounts automatically. Existing figures in ${fromCurrency} must never be treated silently as equivalent ${targetLabel} values without an explicit exchange rate.`,
              `Le changement de devise ne convertit pas automatiquement les montants saisis. Les chiffres existants en ${fromCurrency} ne doivent jamais être assimilés sans taux de change explicite à des valeurs en ${targetLabel}.`
            )}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onClearAndSwitch}
          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
        >
          {tr(`Clear entered amounts & switch to ${targetLabel}`, `Effacer les montants et passer en ${targetLabel}`)}
        </button>
        {toCurrency !== '' && (
          <button
            type="button"
            onClick={onConfirmKeepNominal}
            className="px-3.5 py-2 text-xs font-medium text-[#102440] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            {tr(`Confirm figures as raw ${toCurrency} amounts (no conversion)`, `Conserver les montants nominaux en ${toCurrency} (sans conversion)`)}
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-[#102440]"
        >
          {tr(`Cancel (stay in ${fromCurrency})`, `Annuler (rester en ${fromCurrency})`)}
        </button>
      </div>
    </div>
  );
};
