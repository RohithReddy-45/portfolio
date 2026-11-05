import content from './content.json';
import { GithubIcon } from '@/components/ui/github';
import { LinkedinIcon } from '@/components/ui/linkedin';

export const { mainData, projects, experience, skills, commitHistory } = content;

export const contact = [
  { name: 'github', link: content.contact.github, icon: GithubIcon },
  { name: 'linkedin', link: content.contact.linkedin, icon: LinkedinIcon },
];
