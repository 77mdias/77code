export const ROLE_LINES = ['Creative developer', 'Forward Deployed Engineer', '& AI Engineer'] as const;

export const PROFILE: {
  name: 'DIAS77';
  role: string;
  about: string[];
  specialties: { title: 'Frontend & Product' | 'AI & Automation' | 'Backend & Infrastructure'; items: { label: string; text: string }[] }[];
  portrait: { src: '/static/hero/image-4.webp'; alt: string };
} = {
  name: 'DIAS77',
  role: ROLE_LINES[0] + ' · ' + ROLE_LINES.slice(1).join(' '),
  about: [
    "I'm Jean, 21, a developer from Presidente Prudente studying at UNOESTE.",
    'Before code, I worked behind a retail sales counter, where I learned to listen to what people actually need.',
    'I take a product from idea to production: interface, backend, infrastructure and AI.',
  ],
  specialties: [
    {
      title: 'Frontend & Product',
      items: [
        { label: 'Stack', text: 'Next.js, React, TypeScript, Tailwind CSS' },
        { label: 'Motion', text: 'GSAP, CSS animation, scroll-driven pages' },
        { label: 'Builds', text: 'Landing pages, SaaS dashboards, WhatsApp flows' },
      ],
    },
    {
      title: 'AI & Automation',
      items: [
        { label: 'Models', text: 'OpenAI, Claude, structured prompts' },
        { label: 'Agents', text: 'WhatsApp Cloud API, audio transcription' },
        { label: 'Flows', text: 'n8n, reminders, webhooks' },
      ],
    },
    {
      title: 'Backend & Infrastructure',
      items: [
        { label: 'Core', text: 'Python, FastAPI, Node.js, PostgreSQL' },
        { label: 'Billing', text: 'Stripe Billing, Stripe Connect (Pix), webhooks' },
        { label: 'Ops', text: 'Docker, VPS, Cloudflare, GitHub Actions' },
      ],
    },
  ],
  portrait: { src: '/static/hero/image-4.webp', alt: 'Illustrated portrait of DIAS77' },
};
