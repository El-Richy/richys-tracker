import { useEffect, useState, type FormEvent } from 'react';
import { useAuthStore, ACCENT_COLORS } from '../store';
import { applyAccentColor } from '../theme/accent';
import { useFormField } from '../hooks/useFormField';
import { Hearth } from './Hearth';
import { AccentPicker } from './ui/AccentPicker';
import { FormError } from './ui/FormBits';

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

        <AccentPicker value={color} onChange={setColor} />

        <FormError>{error}</FormError>

        <button type="submit" className="btn btn-go">Empezar</button>
        <p className="text-center text-sm text-text-secondary">Tus datos se guardan solo en este dispositivo</p>
      </div>
    </form>
  );
}
