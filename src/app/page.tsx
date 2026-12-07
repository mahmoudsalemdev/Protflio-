import { Fragment, type CSSProperties } from "react";
import Image from "next/image";
import { connection } from "next/server";
import type { Metadata } from "next";
import {
  ArrowDown,
  ArrowUpRight,
  Braces,
  BriefcaseBusiness,
  Code2,
  Layers3,
  Mail,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { ScrollReveals } from "@/components/ScrollReveals";
import { GlassNav } from "@/components/GlassNav";
import { HeroStage } from "@/components/HeroStage";import { WorkGallery } from "@/components/WorkGallery";
import { readContent } from "@/lib/content-store";
import type { IconName } from "@/lib/content-types";

const iconMap: Record<IconName, LucideIcon> = {
  Layers3,
  Braces,
  Sparkles,
  Code2,
  BriefcaseBusiness,
  Mail,
  ArrowUpRight,
};

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { site } = await readContent();
  return {
    alternates: { canonical: site.canonical },
    title: site.title,
    description: site.description,
  };
}

function entranceDelay(milliseconds: number): CSSProperties {
  return { "--entry-delay": `${milliseconds}ms` } as CSSProperties;
}

/** Splits text into word and letter spans so the hero intro can write it letter by letter. */
function Letters({ text }: { text: string }) {
  return text.split(/(\s+)/).map((word, wordIndex) =>
    /^\s*$/.test(word) ? word : (
      <span className="wd" key={wordIndex}>
        {Array.from(word, (char, charIndex) => <span className="ch" key={charIndex}>{char}</span>)}
      </span>
    ),
  );
}

export default async function Portfolio() {
  await connection();
  const { site, navigation, hero, about, services, projects, experience, contact } = await readContent();

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <GlassNav name={site.name} brandMark={site.brandMark} links={navigation} />

      <main id="main">
        <ScrollReveals />
        <HeroStage words={[...hero.titleLines.map((line) => line.toUpperCase()), site.role.toUpperCase(), "NEXT.JS · NODE.JS"]}>
          <div className="hero-copy">
            <span className="hero-logo intro-late" aria-hidden="true">
              <Image src={site.brandMark} alt="" width={96} height={58} />
            </span>
            <h1 id="hero-title" data-intro-part="name">
              {hero.titleLines.map((line, index) => (
                <Fragment key={`${line}-${index}`}>{index > 0 && <br />}{line}</Fragment>
              ))}
              <span>{hero.titleAccent}</span>
            </h1>
            <p className="hero-role" data-intro-part="line"><Letters text={hero.eyebrow} /></p>
            <p className="hero-description" data-intro-part="line"><Letters text={hero.description} /></p>
            <div className="hero-actions" data-intro-part="row">
              <a className="button" href={hero.primaryHref}>
                <span><Letters text={hero.primaryLabel} /></span> <ArrowDown size={18} aria-hidden="true" />
              </a>
              <a className="text-link" href={hero.secondaryHref}>
                <span><Letters text={hero.secondaryLabel} /></span> <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <a id="cv" className="text-link" href={site.cvHref} target="_blank" rel="noopener">
                <span><Letters text={hero.cvLabel} /></span> <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
        </HeroStage>

        <section id="about" className="shell section about" aria-labelledby="about-title">
          <h2 id="about-title" data-reveal="fade-up">About me</h2>
          <div data-reveal="zoom-in" style={entranceDelay(500)}>
            {about.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <ul className="tech-list" aria-label="Technologies">
              {about.techList.map((tech) => <li key={tech}>{tech}</li>)}
            </ul>
          </div>
        </section>

        <section id="services" className="services" aria-labelledby="services-title">
          <div className="shell">
            <div className="services-head" data-reveal="fade-up">
              <p className="eyebrow">What I do</p>
              <h2 id="services-title">{services.heading}<span>.</span></h2>
            </div>
            <ol className="services-list">
              {services.items.map(({ icon, title, description }, index) => {
                const Icon = iconMap[icon];
                return (
                  <li className="service-row" key={`${title}-${index}`} data-reveal="fade-up" style={entranceDelay(100 + index * 90)}>
                    <span className="service-num">{String(index + 1).padStart(2, "0")}</span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                    <span className="service-icon"><Icon size={26} aria-hidden="true" /></span>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <WorkGallery
          heading={projects.heading}
          items={projects.items}
          cta={{ label: `${contact.heading}${contact.headingAccent}`, href: "#contact" }}
        />

        <section id="experience" className="shell section" aria-labelledby="experience-title">
          <h2 id="experience-title" data-reveal="fade-up">{experience.heading}</h2>
          <ul className="experience-list">
            {experience.items.map(({ role, organization, period, duration, summary, contribution }, index) => (
              <li className="experience-entry" key={`${role}-${index}`} data-reveal="fade-up" style={entranceDelay(200 + index * 100)}>
                <span className="experience-period">
                  {period}
                  {duration && <span className="experience-duration">{duration}</span>}
                </span>
                <div>
                  <p className="experience-organization">{organization}</p>
                  <h3>{role}</h3>
                  <p className="experience-detail">{summary}</p>
                  <p className="experience-detail">{contribution}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="contact" className="contact" aria-labelledby="contact-title">
          <div className="shell contact-inner">
            <div className="contact-copy" data-reveal="fade-up">
              <p className="eyebrow">{contact.eyebrow}</p>
              <h2 id="contact-title">{contact.heading}<span>{contact.headingAccent}</span></h2>
              <p className="contact-note">{contact.note}</p>
            </div>
            <div className="contact-actions" data-reveal="fade-up" style={entranceDelay(300)}>
              <a className="contact-primary" href={`mailto:${contact.email}`}>
                <span className="contact-primary-icon"><Mail size={21} aria-hidden="true" /></span>
                <span className="contact-primary-text">
                  <small>{contact.emailLabel}</small>
                  <strong>{contact.email}</strong>
                </span>
                <ArrowUpRight size={20} aria-hidden="true" />
              </a>
              <div className="contact-socials">
                {contact.socials.map(({ icon, label, href }, index) => {
                  const Icon = iconMap[icon];
                  return (
                    <a className="social-link" href={href} key={`${label}-${index}`} target="_blank" rel="noopener">
                      <Icon size={19} aria-hidden="true" />
                      <span>{label}</span>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="shell site-footer">© {new Date().getFullYear()} {site.name}</footer>
    </>
  );
}
