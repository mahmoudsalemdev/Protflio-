import type { ExperienceItem } from "@/lib/content-types";

type Props = { heading: string; items: ExperienceItem[] };

export function ExperienceTimeline({ heading, items }: Props) {
  return (
    <section id="experience" className="section xp" aria-labelledby="experience-title">
      <div className="shell">
        <h2 id="experience-title">{heading}<span>.</span></h2>
        <ol className="xp-timeline">
          {items.map(({ role, organization, period, duration, summary, contribution }, index) => (
            <li key={`${organization}-${role}-${index}`} className="xp-entry">
              <div className="xp-meta">
                <p className="xp-period">{period}</p>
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
