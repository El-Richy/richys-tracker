import { Hearth } from './Hearth';

/** Un instante mientras se abre la base de datos. */
export function SplashScreen() {
  return (
    <div className="grid min-h-screen place-items-center">
      <Hearth lit={5} total={5} className="w-60" />
    </div>
  );
}
