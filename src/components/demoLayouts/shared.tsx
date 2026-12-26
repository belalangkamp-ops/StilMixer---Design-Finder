import React from 'react';
import { Check } from 'lucide-react';
import { AppearanceMode, DemoTemplate } from '../../types/style';

export interface DemoFormState {
  nameInput: string;
  emailInput: string;
  submitted: boolean;
  formError: string;
  setNameInput: (v: string) => void;
  setEmailInput: (v: string) => void;
  handleSubmit: (e: React.FormEvent) => void;
  resetForm: () => void;
}

export interface DemoLayoutProps {
  template: DemoTemplate;
  appearance: AppearanceMode;
  compact: boolean;
  isNarrow: boolean;
  isMedium: boolean;
  form: DemoFormState;
}

interface DemoFormFieldsProps {
  template: DemoTemplate;
  appearance: AppearanceMode;
  form: DemoFormState;
  stacked?: boolean;
}

/** Wiederverwendbares Demo-Formular mit konsistenten Label-/Input-IDs. */
export const DemoFormFields: React.FC<DemoFormFieldsProps> = ({
  template,
  appearance,
  form,
  stacked = false,
}) => {
  if (form.submitted) {
    return (
      <div className="flex items-center gap-2 text-xs sm:text-sm font-medium p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10">
        <Check
          className={`w-4 h-4 shrink-0 ${appearance === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}
          aria-hidden="true"
        />
        <span>{template.formSuccess}</span>
        <button
          type="button"
          onClick={form.resetForm}
          className="ml-auto underline text-xs whitespace-nowrap cursor-pointer"
        >
          Neu
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit}
      className={stacked ? 'flex flex-col gap-2.5' : 'grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end'}
      noValidate
    >
      <div>
        <label htmlFor={`demo-name-${template.id}`} className="block text-[11px] font-medium mb-1">
          {template.formFieldLabel}
        </label>
        <input
          id={`demo-name-${template.id}`}
          type="text"
          value={form.nameInput}
          onChange={(e) => form.setNameInput(e.target.value)}
          placeholder={template.formPlaceholder}
          className="sm-input"
        />
      </div>
      <div>
        <label htmlFor={`demo-email-${template.id}`} className="block text-[11px] font-medium mb-1">
          {template.formEmailLabel}
        </label>
        <input
          id={`demo-email-${template.id}`}
          type="email"
          value={form.emailInput}
          onChange={(e) => form.setEmailInput(e.target.value)}
          placeholder="name@beispiel.de"
          className="sm-input"
        />
      </div>
      <button type="submit" className="sm-btn-primary text-xs sm:text-sm h-[38px]">
        {template.formSubmit}
      </button>
      {form.formError && (
        <p
          className={`${stacked ? '' : 'sm:col-span-3'} text-xs font-medium ${
            appearance === 'dark' ? 'text-rose-400' : 'text-rose-600'
          }`}
        >
          {form.formError}
        </p>
      )}
    </form>
  );
};
