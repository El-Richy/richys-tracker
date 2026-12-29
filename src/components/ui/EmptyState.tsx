import { Icon, type IconName } from './Icon';

export function EmptyState({ icon, title, hint }: { icon: IconName; title: string; hint: string }) {
  return (
    <div data-enter className="grid justify-items-center px-6 py-20 text-center">
      <span className="card mb-5 grid h-20 w-20 place-items-center !rounded-full text-accent-soft">
        <Icon name={icon} className="h-9 w-9" />
      </span>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 max-w-[260px] text-text-secondary">{hint}</p>
    </div>
  );
}
