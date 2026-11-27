import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { languages } from './src/languages.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const output = join(root, 'dist');
export const shellFiles = ['index.html', 'style.css', 'assets/mark.svg', 'src/app.mjs',
  'src/conversation.mjs', 'src/catalogue.mjs', 'src/map.mjs', 'src/languages.mjs',
  'src/guided-language.mjs', 'src/locale-schema.mjs'];
export const localeFiles = Object.keys(languages).filter(code => code !== 'en' && code !== 'hi')
  .map(code => 'src/locales/' + code + '.mjs');
export const files = [...shellFiles, ...localeFiles];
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
const worker = template.replace('__VERSION__', version)
  .replace('__ASSETS__', JSON.stringify(shellFiles.map(file => './' + file)))
  .replace('__LOCALES__', JSON.stringify(localeFiles.map(file => './' + file)));
await writeFile(join(output, 'sw.js'), worker);
console.log('Built ' + (files.length + 1) + ' static files in dist (' + version + ')');
