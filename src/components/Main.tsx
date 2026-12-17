import { Fragment } from 'react';
import { ArrowUpRight, Check, Copy, Moon, Sun } from 'lucide-react';
import { contact, experience, mainData, projects, skills, commitHistory } from '@/data/data';
import { config } from '@/data/config';
import { skillKey, slugify } from '@/lib/skills';

const NETWORK_LABELS: Record<string, string> = { github: 'GitHub', linkedin: 'LinkedIn', x: 'X', instagram: 'Instagram' };

const shownProjects = projects.slice(0, 4).map((project) => ({
  ...project,
  id: `project-${slugify(project.title)}`,
  keys: [...new Set(project.tags.map((tag) => skillKey(tag)))],
}));
const projectSkillKeys = new Set(shownProjects.flatMap((project) => project.keys));

// Links offered in the command menu (read by src/scripts/site.ts).
const siteData = {
  email: config.contactEmail,
  links: [
    { label: 'Open resume', href: mainData.resumeUrl, group: 'Actions', keywords: 'cv pdf download' },
    ...contact.map((item) => ({ label: NETWORK_LABELS[item.name] ?? item.name, href: item.link, group: 'Profiles', keywords: 'social profile' })),
    ...shownProjects.flatMap((project) => [
      ...('liveUrl' in project && project.liveUrl ? [{ label: `${project.title} ${project.liveUrl.includes('youtube.com') ? 'demo' : 'website'}`, href: project.liveUrl, group: 'Projects', keywords: 'project live' }] : []),
      ...('githubUrl' in project && project.githubUrl ? [{ label: `${project.title} code`, href: project.githubUrl, group: 'Projects', keywords: 'project github source' }] : []),
    ]),
  ],
};

const Main = () => (
  <main id="main" className="resume">
    <header className="resume-header">
      <div className="heading-row">
        <h1>{mainData.name}</h1>
        <div className="header-actions">
          <a className="resume-link" href={mainData.resumeUrl} target="_blank" rel="noopener noreferrer" data-umami-event="Resume" data-umami-event-location="header">Resume <ArrowUpRight size={13} aria-hidden="true" /></a>
          <button id="theme-toggle" type="button" aria-label="Switch to dark mode" aria-pressed="false" title="Switch to dark mode"><Moon className="moon-icon" size={17} aria-hidden="true" /><Sun className="sun-icon" size={17} aria-hidden="true" /></button>
        </div>
      </div>
      <p className="role">{mainData.role}</p>
      <p className="intro">{mainData.description}</p>
      <div className="contact-links" aria-label="Contact links">
        <span className="email-group">
          <a className="email" href={`mailto:${config.contactEmail}`} data-umami-event="Email" data-umami-event-location="header">{config.contactEmail}</a>
          <button id="copy-email" className="icon-button copy-email js-only" type="button" aria-label="Copy email address" title="Copy email address" data-umami-event="Copy email"><Copy className="copy-icon" size={15} aria-hidden="true" /><Check className="check-icon" size={15} aria-hidden="true" /></button>
        </span>
        {contact.map((item) => <a key={item.name} href={item.link} target="_blank" rel="noopener noreferrer" aria-label={NETWORK_LABELS[item.name] ?? item.name} data-umami-event="Profile" data-umami-event-network={item.name}><item.icon size={18} aria-hidden="true" /></a>)}
      </div>
    </header>

    <section id="experience" tabIndex={-1} aria-labelledby="experience-title">
      <h2 id="experience-title">Experience</h2>
      {experience.map((exp) => (
        <article key={`${exp.company}-${exp.role}`}>
          <div className="heading-row"><h3>{exp.role} · {exp.company}</h3><span className="date">{exp.timePeriod}</span></div>
          <p>{exp.description}</p>
        </article>
      ))}
    </section>

    <section id="projects" tabIndex={-1} aria-labelledby="projects-title">
      <h2 id="projects-title">Projects</h2>
      {shownProjects.map((project) => (
        <article className="project" key={project.title} id={project.id} data-skills={project.keys.join('|')} data-title={project.title}>
          <div className="heading-row">
            <h3>{project.title}</h3>
            <div className="project-links">
              {'liveUrl' in project && project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={`${project.title}: ${project.liveUrl.includes('youtube.com') ? 'watch demo' : 'visit website'}`} data-umami-event="Project link" data-umami-event-project={project.title} data-umami-event-type="website">{project.liveUrl.includes('youtube.com') ? 'Demo' : 'Website'} <ArrowUpRight size={12} aria-hidden="true" /></a>}
              {'githubUrl' in project && project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={`${project.title}: view code`} data-umami-event="Project link" data-umami-event-project={project.title} data-umami-event-type="code">Code <ArrowUpRight size={12} aria-hidden="true" /></a>}
            </div>
          </div>
          <p className="project-role">{project.role}{project.category === 'Logistics prototype' ? ' · Prototype' : ''}</p>
          <p>{project.description}</p>
          <ul className="tags" aria-label={`${project.title} technologies`}>{project.tags.map((tag) => <li key={tag} data-skill={skillKey(tag)}>{tag}</li>)}</ul>
        </article>
      ))}
      <a className="more-projects" href={`${config.social.github}?tab=repositories`} target="_blank" rel="noopener noreferrer" data-umami-event="More projects">Show more on GitHub <ArrowUpRight size={12} aria-hidden="true" /></a>
    </section>

    <section id="skills" tabIndex={-1} className="skills" aria-labelledby="skills-title">
      <div className="heading-row"><h2 id="skills-title">Skills</h2><button id="fit-open" type="button" className="text-button js-only">Match a job description</button></div>
      <p className="skills-hint js-only">Select an underlined skill to see which projects use it.</p>
      <dl>{Object.entries(skills).map(([category, tools]) => (
        <div key={category}>
          <dt>{category.replace(' Technologies', '')}</dt>
          <dd>{tools.map((tool, i) => {
            const key = skillKey(tool);
            return (
              <Fragment key={tool}>
                {i > 0 && ', '}
                {projectSkillKeys.has(key)
                  ? <button type="button" className="skill" data-skill={key} aria-pressed="false" aria-controls="skill-usage">{tool}</button>
                  : <span className="skill" data-skill={key}>{tool}</span>}
              </Fragment>
            );
          })}</dd>
        </div>
      ))}</dl>
      <div id="skill-usage" className="skill-usage" aria-live="polite"></div>
    </section>
    <section id="github" tabIndex={-1} className="activity" aria-labelledby="activity-title">
      <div className="heading-row"><h2 id="activity-title">Personal GitHub</h2><a href={commitHistory.url} target="_blank" rel="noopener noreferrer" data-umami-event="Commit history">Commit history <ArrowUpRight size={12} aria-hidden="true" /></a></div>
      <p>{commitHistory.caption}</p>
      <a className="commit-graph" href={commitHistory.url} target="_blank" rel="noopener noreferrer" data-umami-event="Commit history">
        <picture>
          <source id="commit-history-dark" media="(prefers-color-scheme: dark)" srcSet={commitHistory.darkImageUrl} />
          <img alt={`${mainData.name}'s personal GitHub commit history`} src={commitHistory.lightImageUrl} width={800} height={400} loading="lazy" decoding="async" />
        </picture>
      </a>
    </section>
    <footer>
      <a href={`mailto:${config.contactEmail}`} data-umami-event="Email" data-umami-event-location="footer">Get in touch <ArrowUpRight size={12} aria-hidden="true" /></a>
      <button id="palette-open" type="button" className="palette-hint js-only" aria-label="Open command menu"><kbd className="mod-key">⌘</kbd><kbd>K</kbd></button>
      <span>{mainData.name}</span>
    </footer>

    <dialog id="palette" className="palette" aria-label="Command menu">
      <input id="palette-input" type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" aria-label="Search commands" placeholder="Type a command or search…" autoComplete="off" spellCheck={false} />
      <ul id="palette-list" role="listbox" aria-label="Commands"></ul>
      <p className="palette-foot">↑↓ to move · Enter to select · Esc to close</p>
    </dialog>

    <dialog id="fit" className="fit" aria-labelledby="fit-title">
      <div className="heading-row"><h2 id="fit-title">Match a job description</h2><button type="button" className="text-button" data-close>Close</button></div>
      <p className="fit-note">Paste a job posting to see which of its skills appear on this page, and which projects use them. It runs in your browser; the text isn't sent anywhere.</p>
      <label className="visually-hidden" htmlFor="fit-text">Job description</label>
      <textarea id="fit-text" rows={8} placeholder="Paste the job description here"></textarea>
      <div className="fit-actions"><button id="fit-run" type="button" className="button">Check</button></div>
      <div id="fit-result" aria-live="polite"></div>
    </dialog>

    <div id="toast" className="toast" role="status" aria-live="polite"></div>
    <script type="application/json" id="site-data" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteData).replace(/</g, '\\u003c') }} />
  </main>
);

export default Main;
