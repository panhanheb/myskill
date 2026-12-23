// Site content shared by the header, footer and home page. Edit these values; keep the shape.
export default defineAppConfig({
  site: {
    name: 'Your Name',
    initials: 'YN',
    role: 'Full-stack developer',
    tagline: 'One calm sentence about what you build and who you build it for.',
    email: 'hello@example.com',
    location: 'City, Country',
    // Use "/#id" so the links also work from other pages. Every id must exist as <section id="..."> on the home page.
    nav: [
      { label: 'Services', href: '/#services' },
      { label: 'Work', href: '/#work' },
      { label: 'Contact', href: '/#contact' },
    ],
    cta: { label: 'Get in touch', href: '/#contact' },
    services: ['Web development', 'Mobile apps', 'UI/UX design'],
    social: [
      { label: 'GitHub', icon: 'mdi:github', href: 'https://github.com/' },
      { label: 'LinkedIn', icon: 'mdi:linkedin', href: 'https://www.linkedin.com/' },
    ],
  },
})
