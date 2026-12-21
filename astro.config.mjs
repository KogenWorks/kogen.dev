import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
export default defineConfig({
  output: 'static',
  integrations: [mdx()],
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always', concurrency: 4 },
  vite: {
    resolve: {
      alias: {
        'astro-tweet': fileURLToPath(new URL('./src/components/Tweet.astro', import.meta.url)),
        'astro-tweet-embedded': fileURLToPath(new URL('./node_modules/astro-tweet/src/twitter-theme/EmbeddedTweet.astro', import.meta.url)),
      },
    },
  },
});
