import content from './content.json';
import { GithubIcon } from '@/components/ui/github';
import { LinkedinIcon } from '@/components/ui/linkedin';
import { XLogoIcon } from '@/components/ui/x-twitter';
import { InstagramIcon } from '@/components/ui/instagram';

export const { mainData, projects, experience, skills, commitHistory } = content;

export const contact = [
  { name: 'github', link: content.contact.github, icon: GithubIcon },
  { name: 'linkedin', link: content.contact.linkedin, icon: LinkedinIcon },
  { name: 'x', link: content.contact.x, icon: XLogoIcon },
  { name: 'instagram', link: content.contact.instagram, icon: InstagramIcon },
];
