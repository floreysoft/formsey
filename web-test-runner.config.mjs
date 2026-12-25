import { esbuildPlugin } from '@web/dev-server-esbuild';
import { chromeLauncher } from '@web/test-runner-chrome';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Server for the upload field: answers with a key made of the parts of the
 * request. Names starting with "fail", "login" or "slow" behave accordingly.
 */
async function uploads(context, next) {
  if (context.path !== '/test-uploads') {
    return next();
  }
  const chunks = [];
  for await (const chunk of context.req) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString('utf8');
  const parts = [...body.matchAll(/name="([^"]*)"(?:; filename="([^"]*)")?/g)];
  const name = parts[0]?.[2] ?? '';
  if (name.startsWith('slow')) await new Promise(resolve => setTimeout(resolve, 1500));
  context.status = name.startsWith('fail') ? 500 : 200;
  context.type = 'text/plain';
  context.body = name.startsWith('login') ? '<html>Login</html>' :
    [context.method, context.query.path, context.query.public, parts.length, parts[0]?.[1], name].join('|');
}

// Runs the *.spec.ts files of all packages in a real (headless) Chrome.
// The TypeScript sources are transpiled on the fly, no compile step needed.
export default {
  browsers: [chromeLauncher({
    // Several files run at the same time: without it only the tab in front has a focus
    async createPage({ context }) {
      const page = await context.newPage();
      await (await page.createCDPSession()).send('Emulation.setFocusEmulationEnabled', { enabled: true });
      return page;
    }
  })],
  middleware: [uploads],
  files: 'packages/**/test/*.spec.ts',
  // Linked @floreysoft/* components (npm run link:components) live next to this
  // repository: serve from the parent directory so that they can be loaded
  rootDir: fileURLToPath(new URL('..', import.meta.url)),
  nodeResolve: {
    // Resolves '@formsey/core/Registry' and friends to their .ts sources
    exportConditions: ['@formsey/source'],
    // Only one copy of Lit, also for linked components
    rootDir: fileURLToPath(new URL('.', import.meta.url)),
    dedupe: ['lit', 'lit-html', 'lit-element', '@lit/reactive-element'],
    extensions: ['.ts', '.mjs', '.js']
  },
  plugins: [
    {
      // Compiled files may lie next to the sources (npm run compile): never test those
      name: 'typescript-sources',
      resolveImport({ source, context }) {
        if (context.path.endsWith('.ts') && /^\.\.?\//.test(source)) {
          const folder = join(fileURLToPath(new URL('..', import.meta.url)), decodeURIComponent(context.path), '..');
          return existsSync(join(folder, source + '.ts')) ? source + '.ts' : undefined;
        }
      }
    },
    {
      // The core of highlight.js and Ace are only available as CommonJS
      name: 'commonjs-only',
      transform(context) {
        if (context.path.endsWith('/highlight.js/lib/core.js')) {
          return `const module = { exports: {} };\n${context.body}\nexport default module.exports;`;
        }
        if (context.path.endsWith('/ace-builds/src-min-noconflict/ace.js')) {
          return `${context.body}\nexport default window.ace;`;
        }
      }
    },
    esbuildPlugin({
      ts: true,
      target: 'es2022',
      // Picks up experimentalDecorators / useDefineForClassFields
      tsconfig: fileURLToPath(new URL('./tsconfig.json', import.meta.url))
    })
  ],
  // On GitHub a page sometimes draws only about one frame per second: files that wait for many frames take minutes
  testsFinishTimeout: 300000,
  testFramework: {
    // Several files run at the same time, so that a test can take much longer than on its own
    config: { timeout: 60000 }
  }
};
