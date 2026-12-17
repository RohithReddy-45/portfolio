// Shared by the page (build time) and the browser script.
// A "skill key" is a normalized name so "React.js" (skills list) and "React"
// (project tag) refer to the same thing.

const ALIASES: Record<string, string> = {
  'react query': 'tanstack',
  'tanstack query': 'tanstack',
  postgresql: 'postgres',
};

export function skillKey(name: string): string {
  const key = name
    .toLowerCase()
    .replace(/\s*\(.*?\)\s*/g, ' ') // "OpenAPI (Swagger)" -> "openapi"
    .trim()
    .replace(/\.js$/, '')
    .replace(/\s+/g, ' ');
  return ALIASES[key] ?? key;
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Phrases that count as a mention of a skill in a job description.
const PHRASES: Record<string, string[]> = {
  react: ['react', 'reactjs', 'react.js'],
  next: ['next.js', 'nextjs', 'next js'],
  node: ['node.js', 'nodejs', 'node js', 'node'],
  express: ['express.js', 'expressjs', 'express'],
  redux: ['redux'],
  tanstack: ['tanstack', 'react query', 'react-query'],
  postgres: ['postgres', 'postgresql'],
  mongodb: ['mongodb', 'mongo'],
  'tailwind css': ['tailwind'],
  css: ['css', 'css3'],
  openapi: ['openapi', 'swagger'],
  'ci/cd': ['ci/cd', 'ci cd', 'continuous integration'],
  'shadcn/ui': ['shadcn'],
  'cloudflare workers': ['cloudflare workers', 'cloudflare'],
  'prisma orm': ['prisma'],
  'drizzle orm': ['drizzle'],
  'framer motion': ['framer motion', 'framer'],
  javascript: ['javascript', 'es6', 'ecmascript'],
  'react native': ['react native', 'react-native'],
  'react router': ['react router', 'react-router'],
  'react hook form': ['react hook form', 'react-hook-form'],
  'better auth': ['better auth', 'better-auth'],
};

export function skillPhrases(name: string): string[] {
  const key = skillKey(name);
  return PHRASES[key] ?? [key];
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function mentions(text: string, phrase: string): boolean {
  // "React" shouldn't count when the posting only says "React Native".
  const notNative = /^react(\.?js)?$/.test(phrase) ? '(?![\\s-]*native)' : '';
  return new RegExp(`(?<![a-z0-9])${escapeRegExp(phrase)}(?![a-z0-9])${notNative}`, 'i').test(text);
}
