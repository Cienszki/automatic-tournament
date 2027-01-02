// What a visitor sees when the server could not make a page at all: the database is out of reach, or an
// address past the hour's made-up ones (platform/http/made-up.ts). Next sends this file as it was built,
// without asking anything that may be broken. The App Router has no such page of its own (error.tsx and
// global-error.tsx need the page's script), so this is the one file of the Pages Router. It sends no
// script, and no other page sends any for it.

import type { PageConfig } from 'next';
import Head from 'next/head';
import messages from '../../messages/pl.json';

export const config: PageConfig = { unstable_runtimeJS: false };

type Words = Record<'heading' | 'description' | 'tryAgain' | 'homePage', string>;

export function getStaticProps(): { props: Words } {
  const { heading, description, tryAgain, homePage } = messages.errorPages.serverError;
  return { props: { heading, description, tryAgain, homePage } };
}

// Its own style, because the site's style sheets belong to the other router; the colours of the site's dark pages.
const STYLE = `
  html { color-scheme: dark; background: #0d0d12; }
  body { margin: 0; }
  main { min-height: 100vh; min-height: 100svh; box-sizing: border-box; padding: 24px; display: grid; place-content: center; justify-items: center; text-align: center; font-family: system-ui, sans-serif; line-height: 1.5; color: #f4f4f6; }
  h1 { margin: 0; font-size: 28px; line-height: 1.2; text-wrap: balance; }
  p { margin: 12px 0 28px; font-size: 16px; color: #b9b9c4; }
  nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
  a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; font-size: 15px; font-weight: 700; text-decoration: none; color: #f4f4f6; border: 1px solid #55555f; }
  a:first-child { color: #0d0d12; background: #f4f4f6; border-color: #f4f4f6; }
  a:hover { text-decoration: underline; }
  a:focus-visible { outline: 2px solid #f4f4f6; outline-offset: 3px; }
`;

export default function ServerErrorPage({ heading, description, tryAgain, homePage }: Words) {
  return (
    <>
      <Head>
        <title>{heading}</title>
        <meta name="robots" content="noindex" />
        <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      </Head>
      <main lang="pl">
        <h1>{heading}</h1>
        <p>{description}</p>
        <nav>
          {/* An empty address is the one that failed, with its query: this page stands at every address. */}
          <a href="">{tryAgain}</a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- without script there is no client navigation */}
          <a href="/">{homePage}</a>
        </nav>
      </main>
    </>
  );
}
