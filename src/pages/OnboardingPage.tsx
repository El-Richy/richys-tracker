import { OnboardingForm } from '../components/OnboardingForm';

/** Bienvenida: se muestra mientras no haya una persona guardada en el dispositivo. */
export function OnboardingPage() {
  return (
    <div className="relative isolate mx-auto grid min-h-screen max-w-[430px] content-center overflow-x-clip px-[18px] py-8">
      <OnboardingForm />
    </div>
  );
}
