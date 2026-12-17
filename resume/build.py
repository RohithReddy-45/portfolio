#!/usr/bin/env python3
"""Build tailored resume variants (HTML + PDF) from one data source.

Usage:  pnpm resume                    (or: python3 -I resume/build.py)

Writes the three PDFs (and their HTML) to resume/out/, then copies the
FullStack PDF to public/resume.pdf, which the site's Resume button serves.
Needs `chromium` on PATH and the Open Sans font installed.

Every fact below comes from the original resume PDF, the portfolio's
content.json, or the skills list Rohith supplied. Nothing is invented.
"""
import datetime, html, re, shutil, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / 'out'
SITE_PDF = HERE.parent / 'public' / 'resume.pdf'
SITE_VARIANT = 'fullstack'  # the version the site's Resume button serves
CTRL_START = (2025, 2)      # CtrlCampus start month; keeps the tenure wording current


def tenure(today=None):
    """'nearly two years' / 'two years' / 'over two years', from CTRL_START."""
    today = today or datetime.date.today()
    months = (today.year - CTRL_START[0]) * 12 + today.month - CTRL_START[1]
    years, rem = divmod(months, 12)
    if rem >= 10:
        years, prefix = years + 1, 'nearly '
    elif rem >= 3:
        prefix = 'over '
    else:
        prefix = ''
    words = {1: 'a year', 2: 'two years', 3: 'three years', 4: 'four years', 5: 'five years'}
    if years < 1:
        return f'{months} months'
    return prefix + words.get(years, f'{years} years')

SITE = 'https://devroh.com/'

NAME = 'Rohith Reddy Sam Reddy'
EMAIL = 'samreddyrohith@gmail.com'
LINKS = [  # (label shown, href)
    ('linkedin.com/in/rohith-reddy45', 'https://linkedin.com/in/rohith-reddy45'),
    ('github.com/RohithReddy-45', 'https://github.com/RohithReddy-45'),
]

# ---- shared content -------------------------------------------------------
CTRL = {  # CtrlCampus bullets, keyed so each variant can order them
    'web': 'Build **React** and **TypeScript** admin web interfaces for the ERP\'s admissions, exams, HR, transport and finance modules, including reports and bulk uploads.',
    'api': 'Develop **Node.js** and **Express** APIs on **MongoDB** for the platform\'s web and mobile workflows, including expense management and exam hall tickets.',
    'rn': 'Developed **React Native** mobile apps and shipped them to the stores.',
    'crm': 'Build admissions CRM features for leads, enquiries and campaigns.',
    'ai': 'Added an AI rephrase feature for announcements, lessons and expenses.',
}

PROJECTS = {
    'applyn': dict(
        title='Applyn', sub='Job search and resume builder', link=('applyn.tech', 'https://applyn.tech'),
        stack='React, TypeScript, Hono, Cloudflare Workers',
        bullets=[
            'Built job discovery, saved jobs and application tracking with **React**, **TypeScript** and **TanStack**.',
            'Created a resume editor with customizable templates, PDF export and file import using **React PDF**.',
            'Integrated **Cloudflare Workers AI** to rewrite resume summaries and achievements; users review each suggestion before applying it.',
            'Implemented **Hono** APIs with **Drizzle ORM** and **Turso**, **Better Auth** authentication and **Zod** validation.',
        ]),
    'byte': dict(
        title='Byte Tutorials', sub='Tech learning platform', link=('byte-tutorials.vercel.app', 'https://byte-tutorials.vercel.app/'),
        stack='Next.js, TypeScript, Drizzle ORM, Turso',
        bullets=[
            'Built a YouTube tutorial platform organizing 60+ technologies with **Next.js**, **TypeScript**, **Drizzle ORM** and **Turso** (SQLite).',
            'Implemented Google and GitHub **OAuth**, personal watchlists, video progress tracking and timestamped notes.',
            'Added **Zod** validation, **Sentry** error monitoring and **Playwright** end-to-end tests.',
        ]),
    'tms': dict(
        title='Transport Management System', sub='Logistics prototype', link=None,
        stack='React, TypeScript, React Query, Zustand',
        bullets=[
            'Developed **React** and **TypeScript** interfaces for shipper and carrier workflows, restricted invitations and auction-style bidding.',
            'Built multi-stop shipment planning, tracking and invoice activation flows with **Tailwind CSS**, **React Query** and **Zustand**.',
        ]),
    'vscode': dict(
        title='VSCode Portfolio', sub='VS Code-themed mobile portfolio', link=('demo', 'https://www.youtube.com/shorts/vnpea1uDrdM'),
        stack='React Native, Expo, NativeWind, Reanimated',
        bullets=[
            'Built a Visual Studio Code-inspired mobile portfolio with **React Native**, **Expo** and **TypeScript**, using file tabs and sidebar navigation.',
            'Integrated GitHub profile and repository data with **React Query**; added theme switching and animations with **NativeWind** and **Reanimated**.',
        ]),
}

SKILLS = {
    'Programming Languages': 'JavaScript, TypeScript, Python, SQL',
    'Frontend': 'React.js, Next.js, Astro, Redux, TanStack, Zustand, React Router, React Hook Form, Yup, Vite, HTML, CSS, Tailwind CSS, Bootstrap, Framer Motion, shadcn/ui',
    'Backend and APIs': 'Node.js, Express.js, Hono, REST APIs, OpenAPI (Swagger), Joi, Zod, Better Auth',
    'Databases': 'PostgreSQL, MongoDB, Mongoose, Drizzle ORM, Prisma ORM',
    'Mobile': 'React Native, Expo, NativeWind, Reanimated',
    'Testing and tooling': 'Jest, Vitest, Cypress, Playwright, Sentry, Docker, CI/CD, Cloudflare Workers, Trigger.dev, Figma',
}

VARIANTS = {
    'fullstack': dict(
        file='Rohith-Reddy-Resume-FullStack',
        headline='Full-Stack Software Engineer',
        summary='Full-stack software engineer with {TENURE} at CtrlCampus, building React web interfaces, Node.js APIs and React Native apps for an education ERP. Built Applyn, a job search and resume platform, end to end with TypeScript, Hono and Cloudflare Workers.',
        ctrl=['web', 'api', 'rn', 'crm', 'ai'],
        projects=['applyn', 'byte', 'tms', 'vscode'],
        skills=['Programming Languages', 'Frontend', 'Backend and APIs', 'Databases', 'Mobile', 'Testing and tooling'],
    ),
    'frontend': dict(
        file='Rohith-Reddy-Resume-Frontend',
        headline='Software Engineer | React and TypeScript',
        summary='Software engineer with {TENURE} at CtrlCampus, building React interfaces for an education ERP alongside Node.js APIs and React Native screens. Built Applyn, a job search and resume editor with templates and PDF export, in React and TypeScript.',
        ctrl=['web', 'crm', 'rn', 'api', 'ai'],
        projects=['applyn', 'tms', 'byte', 'vscode'],
        skills=['Programming Languages', 'Frontend', 'Testing and tooling', 'Backend and APIs', 'Databases', 'Mobile'],
    ),
    'mobile': dict(
        file='Rohith-Reddy-Resume-Mobile',
        headline='Software Engineer | React Native and Node.js',
        summary='Software engineer with {TENURE} at CtrlCampus, building React Native screens, React web interfaces and Node.js APIs for an education ERP. Built a VS Code-themed mobile portfolio with Expo, NativeWind and Reanimated, and Applyn, a full-stack job search platform.',
        ctrl=['rn', 'web', 'api', 'crm', 'ai'],
        projects=['vscode', 'applyn', 'byte', 'tms'],
        skills=['Programming Languages', 'Mobile', 'Frontend', 'Backend and APIs', 'Databases', 'Testing and tooling'],
    ),
}

# ---- rendering ------------------------------------------------------------
def rich(text):
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', html.escape(text, quote=False))

def a(label, href):
    return f'<a href="{html.escape(href)}">{html.escape(label)}</a>'

CSS = f"""
@page{{size:A4;margin:12mm 14mm}}
*{{box-sizing:border-box}}
body{{margin:0;font:9.5pt/1.3 'Open Sans','Liberation Sans',Arial,sans-serif;color:#1f1f1f}}
a{{color:inherit;text-decoration:none}}
header{{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:9px;border-bottom:1.5px solid #1f1f1f}}
h1{{font-size:23pt;line-height:1.1;margin:0;font-weight:700;letter-spacing:-.5px}}
.headline{{font-size:10.5pt;margin-top:3px;color:#444;font-weight:600}}
.contact{{font-size:8.3pt;margin-top:6px;color:#333;line-height:1.5}}
.contact span+span::before{{content:'  |  ';color:#999;white-space:pre}}
h2{{font-size:9pt;text-transform:uppercase;letter-spacing:1px;margin:9px 0 4px;padding-bottom:2px;border-bottom:.75px solid #bbb;font-weight:700}}
p{{margin:0}}
.row{{display:flex;justify-content:space-between;align-items:baseline;gap:10px}}
.date,.meta{{font-size:8.3pt;color:#444;white-space:nowrap}}
h3{{font-size:9.3pt;margin:0;font-weight:700}}
h3 small{{font-size:8.6pt;font-weight:400;color:#444}}
ul{{margin:2px 0 0;padding-left:14px}}
li{{margin-bottom:1.5px}}
li::marker{{color:#777}}
.proj{{margin-top:5px;break-inside:avoid}}
.stack{{font-size:8.8pt;color:#444;margin-top:1px}}
.skills p{{margin-bottom:1.5px}}
.skills b{{font-weight:600}}
"""

def render(key, v):
    url = SITE
    line1 = [a(EMAIL, 'mailto:' + EMAIL), 'Hyderabad, India']
    line2 = [a('devroh.com', url)] + [a(l, h) for l, h in LINKS]
    contact_html = ''.join('<div>' + ''.join(f'<span>{c}</span>' for c in line) + '</div>' for line in (line1, line2))

    exp = ''.join(f'<li>{rich(CTRL[k])}</li>' for k in v['ctrl'])
    projs = ''
    for pk in v['projects']:
        p = PROJECTS[pk]
        link = f' <span class="meta">| {a(*p["link"])}</span>' if p['link'] else ''
        lis = ''.join(f'<li>{rich(b)}</li>' for b in p['bullets'])
        projs += (f'<div class="proj"><div class="row"><h3>{html.escape(p["title"])} '
                  f'<small>- {html.escape(p["sub"])}</small>{link}</h3></div>'
                  f'<ul>{lis}</ul></div>')
    skills = ''.join(f'<p><b>{html.escape(k)}:</b> {html.escape(SKILLS[k])}</p>' for k in v['skills'])

    return f"""<!doctype html><html lang="en"><meta charset="utf-8">
<title>{NAME} - Resume</title><style>{CSS}</style>
<header>
  <div><h1>{NAME}</h1><div class="headline">{html.escape(v['headline'])}</div><div class="contact">{contact_html}</div></div>
</header>
<h2>Summary</h2><p>{html.escape(v['summary'].replace('{TENURE}', tenure()))}</p>
<h2>Professional Experience</h2>
<div class="row"><h3>Software Engineer, CtrlCampus <small>- education ERP</small></h3><span class="date">02/2025 - present</span></div>
<ul>{exp}</ul>
<h2>Projects</h2>{projs}
<h2>Technical Skills</h2><div class="skills">{skills}</div>
<h2>Education</h2>
<div class="row"><h3>B.Tech in Computer Science <small>- Scient Institute of Technology</small></h3><span class="date">08/2019 - 07/2023 | Hyderabad, India</span></div>
<h2>Languages</h2>
<p>English, Telugu, Hindi</p>
</html>"""

def main():
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as profile:
        for key, v in VARIANTS.items():
            page = OUT / f'{v["file"]}.html'
            pdf = OUT / f'{v["file"]}.pdf'
            page.write_text(render(key, v), encoding='utf-8')
            subprocess.run(['chromium', '--headless', '--disable-gpu', '--no-pdf-header-footer',
                            f'--user-data-dir={profile}', f'--print-to-pdf={pdf}',
                            f'file://{page}'], check=True, capture_output=True, timeout=90)
            pages = len(re.findall(rb'/Type\s*/Page[^s]', pdf.read_bytes()))
            print('built', v['file'], f'({pages} page{"s" if pages != 1 else ""})')
            if pages != 1:
                sys.exit(f'{v["file"]} is {pages} pages; trim content so it fits on one page')
    shutil.copyfile(OUT / f'{VARIANTS[SITE_VARIANT]["file"]}.pdf', SITE_PDF)
    print('copied', SITE_VARIANT, 'to', SITE_PDF.relative_to(HERE.parent))

if __name__ == '__main__':
    sys.exit(main())
