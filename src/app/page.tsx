import Image from "next/image";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { readContent } from "@/lib/content-store";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { site } = await readContent();
  return {
    alternates: { canonical: site.canonical },
    title: site.title,
    description: site.description,
  };
}

function isExternal(href: string) {
  return /^https?:\/\//.test(href);
}

export default async function Portfolio() {
  await connection();
  const { site, navigation, hero, about, services, projects, experience, contact } = await readContent();

  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>

      <header className="masthead">
        <div className="shell masthead-inner">
          <a className="masthead-name" href="#home" aria-label={`${site.name} — back to top`}>
            <Image src={site.brandMark} alt="" width={28} height={17} preload />
            <span>{site.name}</span>
          </a>
          <nav aria-label="Main navigation">
            {navigation.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
          </nav>
        </div>
      </header>

      <main id="main">
        <section id="home" className="shell intro" aria-labelledby="hero-title">
          <div className="intro-text">
            <p className="kicker">{hero.eyebrow}</p>
            <h1 id="hero-title">
              {hero.titleLines.join(" ")}
              <span className="mark">{hero.titleAccent}</span>
            </h1>
            <p className="intro-lede">{hero.description}</p>
            <p className="intro-links">
              <a href={hero.primaryHref}>{hero.primaryLabel}</a>
              <a href={hero.secondaryHref}>{hero.secondaryLabel}</a>
              <a id="cv" href={site.cvHref} target="_blank" rel="noopener">{hero.cvLabel} <small>PDF</small></a>
            </p>
          </div>
          <figure className="intro-photo">
            <Image
              src={site.portrait}
              alt={site.portraitAlt}
              width={1254}
              height={1254}
              sizes="(max-width: 760px) 70vw, 340px"
              preload
            />
            <figcaption>{site.name}, {site.role.toLowerCase()}</figcaption>
          </figure>
        </section>

        <section id="about" className="shell block" aria-labelledby="about-title">
          <h2 id="about-title" className="block-label">About</h2>
          <div className="block-body prose">
            {about.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <p className="tools">
              <span>Day to day:</span> {about.techList.join(", ")}.
            </p>
          </div>
        </section>

        <section id="services" className="shell block" aria-labelledby="services-title">
          <h2 id="services-title" className="block-label">{services.heading}</h2>
          <dl className="block-body services">
            {services.items.map(({ title, description }, index) => (
              <div key={`${title}-${index}`}>
                <dt>{title}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="projects" className="shell block" aria-labelledby="projects-title">
          <h2 id="projects-title" className="block-label">
            {projects.heading} <span className="count">{projects.items.length}</span>
          </h2>
          <ol className="block-body work">
            {projects.items.map(({ title, category, stack, description, href, theme }, index) => {
              const body = (
                <>
                  <div className="work-head">
                    <h3>{title}</h3>
                    <span className="work-category">{category}</span>
                    {href && <ArrowUpRight className="work-arrow" size={18} aria-hidden="true" />}
                  </div>
                  <p className="work-desc">{description}</p>
                  {stack && <p className="work-stack">{stack}</p>}
                </>
              );
              return (
                <li key={`${title}-${index}`} data-theme={theme}>
                  {href ? (
                    <a
                      className="work-item"
                      href={href}
                      {...(isExternal(href) ? { target: "_blank", rel: "noopener" } : {})}
                    >
                      {body}
                    </a>
                  ) : (
                    <div className="work-item">{body}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section id="experience" className="shell block" aria-labelledby="experience-title">
          <h2 id="experience-title" className="block-label">{experience.heading}</h2>
          <ul className="block-body jobs">
            {experience.items.map(({ role, organization, period, duration, summary, contribution }, index) => (
              <li key={`${role}-${index}`}>
                <p className="job-when">
                  {period}
                  {duration && <span> · {duration}</span>}
                </p>
                <div>
                  <h3>{role}</h3>
                  <p className="job-org">{organization}</p>
                  <p className="job-detail">{summary}</p>
                  {contribution && <p className="job-detail">{contribution}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="contact" className="shell sign-off" aria-labelledby="contact-title">
          <p className="kicker">{contact.eyebrow}</p>
          <h2 id="contact-title">
            {contact.heading}<span className="mark">{contact.headingAccent}</span>
          </h2>
          <p className="sign-off-note">{contact.note}</p>
          <p className="sign-off-email">
            <span>{contact.emailLabel}</span>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </p>
          <ul className="sign-off-links">
            {contact.socials.map(({ label, href }, index) => (
              <li key={`${label}-${index}`}>
                <a href={href} target="_blank" rel="noopener">{label}</a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="shell colophon">
        <span>© {new Date().getFullYear()} {site.name}</span>
        <a href="#home">Back to top</a>
      </footer>
    </div>
  );
}
