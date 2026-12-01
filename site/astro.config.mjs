// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightBlog from 'starlight-blog';
import { codeThemes } from './src/styles/code-theme.mjs';

// Deployed as a GitHub Pages project site, hence the /muster base path.
// When a custom domain arrives, change `site` and drop `base`.
export default defineConfig({
  site: 'https://ocelle-hq.github.io',
  base: '/muster',
  integrations: [
    starlight({
      title: 'Ocelle Muster',
      description:
        'Conformance harness for the agent-file stack: static validation and behavioral grading across Soul.md personas, Agent Skills, SOPs, tools, memory, heartbeat, A2A cards, and cross-layer composition.',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/Ocelle-HQ/muster',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/Ocelle-HQ/muster/edit/main/site/',
      },
      customCss: ['./src/styles/docs.css'],
      expressiveCode: {
        themes: codeThemes,
        styleOverrides: {
          borderColor: 'var(--sl-color-hairline-light)',
          borderRadius: 'var(--radius)',
          focusBorder: 'var(--sl-color-accent)',
          frames: { frameBoxShadowCssValue: 'none' },
        },
      },
      components: { SiteTitle: './src/components/SiteTitle.astro' },
      plugins: [
        starlightBlog({
          authors: {
            jeroen: {
              name: 'Jeroen Nouws',
              title: 'Maintainer',
            },
          },
        }),
      ],
      sidebar: [
        {
          label: 'Start here',
          items: [{ slug: 'getting-started' }, { slug: 'reference/layers' }],
        },
        {
          label: 'Guides',
          items: [
            { slug: 'guides/static-conformance' },
            { slug: 'guides/behavioral-conformance' },
            { slug: 'guides/a2a-behavioral' },
            { slug: 'guides/reference-resolution' },
            { slug: 'guides/spec-kitty-conformance' },
          ],
        },
        {
          label: 'Reference',
          items: [
            { slug: 'reference/cli' },
            { slug: 'reference/cts-1-coverage' },
            { slug: 'reference/thresholds' },
            { slug: 'reference/architecture' },
          ],
        },
        {
          label: 'Rubric',
          items: [
            { slug: 'rubric' },
            { slug: 'rubric/recorded-gaps' },
          ],
        },
      ],
    }),
  ],
});
