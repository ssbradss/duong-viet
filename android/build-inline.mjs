import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const app = path.resolve(process.argv[2]);
const site = path.resolve(process.argv[3]);
const requireViteDependency = createRequire(createRequire(path.join(app, 'package.json')).resolve('vite/package.json'));
const { build } = requireViteDependency('esbuild');
fs.mkdirSync(site, { recursive: true });
await build({
  absWorkingDir: app,
  entryPoints: ['src/main.jsx'],
  outfile: path.join(site, 'app.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'chrome87',
  minify: true,
  define: { 'import.meta.env.BASE_URL': '"./"', 'process.env.NODE_ENV': '"production"' },
  plugins: [{
    name: 'android-progress',
    setup(builder) {
      builder.onLoad({ filter: /(?:main|TheoryLibrary)\.jsx$/ }, ({ path: filename }) => {
        const contents = fs.readFileSync(filename, 'utf8')
          .replace("import.meta.env.BASE_URL + 'figures/' + name", "(window.DuongVietProgress ? window.DuongVietProgress.image('figures/' + name) : './figures/' + name)")
          .replace("import.meta.env.BASE_URL + 'signs/' + name", "(window.DuongVietProgress ? window.DuongVietProgress.image('signs/' + name) : './signs/' + name)");
        return { contents, loader: 'jsx', resolveDir: path.dirname(filename) };
      });
      builder.onLoad({ filter: /[\\/]src[\\/]drive\.js$/ }, ({ path: filename }) => {
        const source = fs.readFileSync(filename, 'utf8');
        const contents = source.replace('localStorage.getItem(storageKey)', '(window.DuongVietProgress ? window.DuongVietProgress.read() : localStorage.getItem(storageKey))')
          .replace('localStorage.setItem(storageKey, JSON.stringify(progress));', 'if (window.DuongVietProgress) window.DuongVietProgress.write(JSON.stringify(progress)); else localStorage.setItem(storageKey, JSON.stringify(progress));');
        if (contents === source) throw new Error('Progress adapter missing');
        return { contents, loader: 'js', resolveDir: path.dirname(filename) };
      });
    },
  }],
});
const html = fs.readFileSync(path.join(app, 'index.html'), 'utf8')
  .replace('</head>', '  <style>' + fs.readFileSync(path.join(site, 'app.css'), 'utf8') + '</style>\n</head>')
  .replace(/<script type="module" src="[^"]+"><\/script>/, '');
// The inline bundle still uses these APIs on the older WebView supported by the original APK.
const compatibility = `
  if (!Object.hasOwn) Object.hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', {
    configurable: true, writable: true,
    value(index) {
      const position = Math.trunc(index) || 0;
      const offset = position < 0 ? this.length + position : position;
      return offset >= 0 && offset < this.length ? this[offset] : undefined;
    },
  });
`;
const script = compatibility + fs.readFileSync(path.join(site, 'app.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
fs.writeFileSync(path.join(site, 'index.html'), html.replace('</body>', () => '<script>' + script + '</script></body>'));
fs.unlinkSync(path.join(site, 'app.js'));
fs.unlinkSync(path.join(site, 'app.css'));
for (const folder of ['figures', 'signs']) {
  fs.cpSync(path.join(app, 'public', folder), path.join(site, folder), { recursive: true });
}
