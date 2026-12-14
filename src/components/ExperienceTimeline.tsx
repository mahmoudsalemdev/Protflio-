import type { ExperienceItem } from "@/lib/content-types";

type Props = { heading: string; items: ExperienceItem[] };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Month index (year * 12 + month) of a date like "Nov 2026", "Nov" (year taken from `year`) or "2026". */
function monthIndex(text: string, year?: number): number | null {
  const month = MONTHS.indexOf(text.trim().slice(0, 3).toLowerCase());
  const yearMatch = text.match(/\d{4}/);
  const y = yearMatch ? Number(yearMatch[0]) : year;
  if (y === undefined) return null;
  return y * 12 + (month === -1 ? 0 : month);
}

/**
 * Reads a period such as "May – Aug 2026", "Jul 2026 – Present" or
 * "Nov 2026 – Mar 2027". An end of "Present" (or none) counts as ongoing.
 */
function parsePeriod(period: string) {
  const [startText = "", endText = ""] = period.split(/\s*[–—-]\s*/);
  const ongoing = !endText || /present|now|current/i.test(endText);
  const endYear = endText.match(/\d{4}/)?.[0];
  const end = ongoing ? Infinity : monthIndex(endText) ?? -Infinity;
  const start = monthIndex(startText, endYear ? Number(endYear) : undefined) ?? -Infinity;
  return { start, end };
}

/** Ongoing roles first, then the most recently ended; ties go to the later start. */
function chronological(items: ExperienceItem[], now: Date) {
  const today = now.getFullYear() * 12 + now.getMonth();
  return items
    .map((item, index) => {
      const { start, end } = parsePeriod(item.period);
      const current = end >= today && start <= today;
      return { item, index, start, end: current ? Infinity : end, current };
    })
    .sort((a, b) => b.end - a.end || b.start - a.start || a.index - b.index);
}

export function ExperienceTimeline({ heading, items }: Props) {
  const entries = chronological(items, new Date());

  return (
    <section id="experience" className="section xp" aria-labelledby="experience-title">
      <div className="shell">
        <h2 id="experience-title">{heading}<span>.</span></h2>
        <ol className="xp-timeline">
          {entries.map(({ item: { role, organization, period, duration, summary, contribution }, index, current }) => (
            <li key={`${organization}-${role}-${index}`} className="xp-entry" data-current={current ? "" : undefined}>
              <div className="xp-meta">
                <p className="xp-period">{period}</p>
                {current && <p className="xp-current">Current</p>}
                <p className="xp-org">{organization}</p>
                {duration && <p className="xp-duration">{duration}</p>}
              </div>
              <div className="xp-detail">
                <h3>{role}</h3>
                <div className="xp-body">
                  <div>
                    {contribution && <p className="xp-label">Overview</p>}
                    <p>{summary}</p>
                  </div>
                  {contribution && (
                    <div>
                      <p className="xp-label">Contribution</p>
                      <p>{contribution}</p>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
