import {defineConfig} from 'vite';
import {resolve, relative, join} from 'path';
import {createHash} from 'crypto';
import {readdirSync, readFileSync, statSync, writeFileSync} from 'fs';

/**
 * Web app build (lipsum.phucbm.com). The extension popup (popup.html) is not built
 * by Vite: scripts/export.js zips the raw extension files.
 */

const SKIP = new Set(['sw.js', '_headers', '_redirects', 'robots.txt', 'sitemap.xml', 'og.jpg']);

function listFiles(dir){
    return readdirSync(dir).flatMap(name => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? listFiles(path) : [path];
    });
}

// Writes dist/sw.js with the real (hashed) file list, so the app works offline.
function serviceWorker(){
    let outDir;
    return {
        name: 'lipsum-service-worker',
        apply: 'build',
        configResolved(config){
            outDir = resolve(config.root, config.build.outDir);
        },
        closeBundle(){
            const files = listFiles(outDir)
                .map(path => '/' + relative(outDir, path).split('\\').join('/'))
                .filter(url => !SKIP.has(url.slice(1)) && !url.endsWith('.woff') && !url.startsWith('/media/'));
            const hash = createHash('sha256');
            for(const url of files) hash.update(url).update(readFileSync(join(outDir, url)));
            const version = hash.digest('hex').slice(0, 12);
            const precache = ['/', '/privacy', ...files.filter(url => !url.endsWith('.html'))];
            const template = readFileSync(resolve(import.meta.dirname, 'src/web/sw-template.js'), 'utf8');
            writeFileSync(join(outDir, 'sw.js'), template
                .replace('__VERSION__', version)
                .replace('__PRECACHE__', JSON.stringify(precache)));
        },
    };
}

export default defineConfig({
    root: '.',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, 'index.html'),
                privacy: resolve(import.meta.dirname, 'privacy.html'),
            }
        }
    },
    plugins: [serviceWorker()],
    server: {
        port: 3000,
        open: '/'
    }
});
