import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultClientConditions, defineConfig, type Plugin } from 'vite';

const require = createRequire(import.meta.url);
const formseyRoot = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..'));

/**
 * The source code field wraps the Ace editor (`@floreysoft/ace`), which loads
 * its language modes, themes and workers on demand from the fixed URL `/ace`.
 * This plugin serves those files from the installed `ace-builds` package.
 *
 * A production deployment has to do the equivalent: copy
 * `node_modules/ace-builds/src-min-noconflict` to `/ace` on the web server.
 */
function serveAce(): Plugin {
  // ace-builds is a dependency of @floreysoft/ace, so look it up from there.
  // With a linked floreysoft-components checkout it is not installed here.
  const acePackage = realpathSync(require.resolve('@floreysoft/ace/package.json'));
  const aceRoot = join(dirname(createRequire(acePackage).resolve('ace-builds/package.json')), 'src-min-noconflict');
  return {
    name: 'formsey-serve-ace',
    configureServer(server) {
      server.middlewares.use('/ace', (req, res, next) => {
        const file = normalize(join(aceRoot, (req.url || '').split('?')[0]));
        if (!file.startsWith(aceRoot) || !existsSync(file) || !statSync(file).isFile()) {
          return next();
        }
        res.setHeader('Content-Type', 'text/javascript');
        createReadStream(file).pipe(res);
      });
    }
  };
}

// Dev server for the Formsey playground.
//
// The @formsey/* packages are npm workspaces, so they are symlinked into
// node_modules. The export condition "@formsey/source" makes Vite use their
// TypeScript sources. No separate compile step is needed while developing: edit
// a field, save, and the page reloads.
export default defineConfig({
  plugins: [serveAce()],
  resolve: {
    // "npm run compile" emits .js files next to the .ts sources (that is what
    // gets published). Prefer .ts so a stale compiled file is never served.
    extensions: ['.ts', '.mjs', '.js', '.json'],
    conditions: ['@formsey/source', ...defaultClientConditions],
    // Linked @floreysoft/* components (npm run link:components) bring their own
    // node_modules. There must only be one copy of Lit on the page.
    dedupe: ['lit', 'lit-html', 'lit-element', '@lit/reactive-element']
  },
  build: {
    // Keeps light-dark() of the Lumo theme, so that a single form can be dark
    cssTarget: ['chrome123', 'firefox120', 'safari17.5'],
    rollupOptions: {
      input: ['index.html', 'libraries.html']
    }
  },
  server: {
    port: 5173,
    open: true,
    fs: {
      // Allow serving linked components next to this repository
      allow: [formseyRoot, join(formseyRoot, '..', 'floreysoft-components')]
    }
  }
});
