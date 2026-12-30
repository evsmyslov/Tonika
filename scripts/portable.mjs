import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
import react from '@vitejs/plugin-react'

// Build one offline document for a double-click launch, without service workers or CDNs.
const result = await build({
  configFile: false,
  base: './',
  plugins: [react()],
  build: {
    write: false,
    assetsInlineLimit: 200000,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const files = result.output
const chunks = files.filter((o) => o.type === 'chunk')
const styles = files.filter((o) => o.fileName.endsWith('.css'))
if (chunks.length !== 1 || styles.length !== 1) throw new Error('Expected one script and one stylesheet')
const img = async (f) =>
  'data:image/' + f.split('.').pop() + ';base64,' + (await readFile('public/' + f, 'base64'))
const js = chunks[0].code
  .replace('./maple.webp', await img('maple.webp'))
  .replaceAll(/<\/script/gi, '<\\/script')
const html = (await readFile('index.html', 'utf8'))
  .replace('./icon-192.png', await img('icon-192.png'))
  .replace('./icon.svg', await img('icon-192.png'))
  .replace('type="image/svg+xml"', 'type="image/png"')
  .replace('</head>', () => '<style>' + styles[0].source + '</style></head>')
  .replace(/<script[^>]*><\/script>/, () => '<script type="module">' + js + '</script>')
const notice = (await readFile('public/NOTICE.txt', 'utf8')).replaceAll('--', '—')
await writeFile('Tonika.html', html + '\n<!--\n' + notice + '\n-->\n')
