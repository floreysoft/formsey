import minifyHTML from '@lit-labs/rollup-plugin-minify-html-literals';
import commonjs from '@rollup/plugin-commonjs';
import resolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';

// Self-contained bundle for the use from a CDN: contains all native fields and
// Lit. Applications with a build step import the packages instead, which share
// one copy of Lit.
export default {
  input: './index.js',
  output: {
    file: 'esm/formsey.min.js',
    format: 'es',
    sourcemap: false,
    inlineDynamicImports: true
  },
  plugins: [
    resolve({ browser: true }),
    // ace-builds (pulled in by the source code field) ships CommonJS only
    commonjs({ transformMixedEsModules: true }),
    minifyHTML(),
    terser({ format: { comments: false } })
  ]
}
