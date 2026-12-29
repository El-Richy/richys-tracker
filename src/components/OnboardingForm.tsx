import { useEffect, useState, type FormEvent } from 'react';
import { useAuthStore, ACCENT_COLORS } from '../store';
import { applyAccentColor } from '../theme/accent';
import { useFormField } from '../hooks/useFormField';
import { Hearth } from './Hearth';
import { FormError } from './ui/FormBits';
import { Icon } from './ui/Icon';

/** Letras que hacen falta para que la fogata arda del todo. */
const COALS = 5;

export function OnboardingForm() {
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(ACCENT_COLORS[0].value);
  const { error, requireField, clearOnChange } = useFormField();

  useEffect(() => {
    applyAccentColor(color);
  }, [color]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!requireField(name, 'Pon tu nombre o apodo para continuar')) return;
    void completeOnboarding(name.trim(), color);
  }

  // La fogata prende a medida que se escribe el nombre.
  const lit = Math.min(COALS, name.trim().length);

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div aria-hidden="true" className="glow" style={{ opacity: 0.16 + (0.84 * lit) / COALS }} />
      <Hearth lit={lit} total={COALS} className="mx-auto w-64" />
      <h1 className="mt-3 text-center">Richy's Tracker</h1>
      <p className="mt-1.5 text-center text-text-secondary">Cada hábito que cumples aviva tu fogata</p>

      <div className="mt-8 space-y-5">
        <label className="field">
          ¿Cómo te llamas?
          <input
            id="onboarding-name"
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); clearOnChange(); }}
            placeholder="Tu nombre o apodo"
            autoComplete="off"
            maxLength={24}
            className="input"
          />
        </label>

        <div role="group" aria-label="Color" className="flex justify-between gap-3">
          {ACCENT_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setColor(c.value)}
              aria-label={c.label}
              aria-pressed={color === c.value}
              className="grid h-12 w-12 place-items-center rounded-full text-on-accent transition-[scale] duration-500 ease-spring active:scale-90"
              style={{ backgroundColor: c.value }}
            >
              {color === c.value && <Icon name="si" className="h-6 w-6 [stroke-width:3]" />}
            </button>
          ))}
        </div>

        <FormError>{error}</FormError>

        <button type="submit" className="btn btn-go">Empezar</button>
        <p className="text-center text-sm text-text-secondary">Tus datos se guardan solo en este dispositivo</p>
      </div>
    </form>
  );
}
