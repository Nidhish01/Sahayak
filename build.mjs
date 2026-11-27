import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const output = join(root, 'dist');
export const files = ['index.html', 'style.css', 'assets/mark.svg', 'src/app.mjs', 'src/conversation.mjs', 'src/catalogue.mjs', 'src/map.mjs'];
const digest = createHash('sha256');
for (const file of files) {
  const source = join(root, file);
  digest.update(await readFile(source));
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(source, target);
}
const template = await readFile(join(root, 'sw.template.js'), 'utf8');
digest.update(template);
const version = digest.digest('hex').slice(0, 14);
const worker = template.replace('__VERSION__', version).replace('__ASSETS__', JSON.stringify(files.map(file => './' + file)));
await writeFile(join(output, 'sw.js'), worker);
console.log('Built ' + (files.length + 1) + ' static files in dist (' + version + ')');
