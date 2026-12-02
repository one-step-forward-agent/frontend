import type { StepSupport } from "../api/types";

const linkStyle = "text-sky-700 underline underline-offset-2 dark:text-sky-300";

export function GoalStepSupport({ support }: { support?: StepSupport | null }) {
  if (!support) return null;
  const links = support.links.filter(link => link.url.startsWith("https://"));
  const places = support.restaurant_options?.filter(place => place.url.startsWith("https://")) ?? [];
  if (!support.text && !links.length && !places.length) return null;

  return (
    <div className="space-y-2 text-xs leading-relaxed">
      {support.text && <p>{support.text}</p>}
      {links.length > 0 && <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {links.map(({ label, url }) => <li key={url}>
          <a className={linkStyle} href={url} target="_blank" rel="noopener noreferrer">{label}</a>
        </li>)}
      </ul>}
      {places.length > 0 && <ul className="space-y-1">
        {places.map(({ tier, label, url }) => <li key={url}>
          <span className="font-medium">{tier}</span>{" · "}
          <a className={linkStyle} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${tier} · ${label}`}>{label}</a>
        </li>)}
      </ul>}
    </div>
  );
}
