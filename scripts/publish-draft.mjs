#!/usr/bin/env node
// 把私人 repo 的草稿發布成文章，開一個 PR（CI 檢查通過後會有預覽網址）。
//
//   npm run publish-draft -- <草稿檔名> [--slug 網址名稱] [--date 2026-12-01] [--dry-run]
//
// 例：npm run publish-draft -- fde-at-game-company
//
// 會做的事：
//   1. 讀 DRAFTS_DIR（預設 ../workspace/blog/drafts）裡的草稿
//   2. 擋下還沒寫完的：[待補]、[標題待定]、[TODO]、開頭的「> 草稿」說明
//   3. 第一個 # 標題當 title、第一段當 description，加上 frontmatter
//   4. 複製用到的 images/ 圖片
//   5. 跑敏感資訊檢查
//   6. 開 post/<slug> 分支、commit、push，開 issue 再開 PR（Closes #issue）（--dry-run 只做到第 5 步）
//   7. 把草稿移到私人 repo 的 blog/published/<slug>.md，commit 並 push（只動這兩個路徑）
// 發布後網站 repo 的 src/content/blog/ 才是正本，要改文章改那份。
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, renameSync } from 'node:fs';
import { join, resolve, basename, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (name) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const dryRun = args.includes('--dry-run') && args.splice(args.indexOf('--dry-run'), 1);
const slugArg = flag('slug');
const dateArg = flag('date');
const name = args[0];

const fail = (msg) => {
	console.error(`✗ ${msg}`);
	process.exit(1);
};

const draftsDir = resolve(process.env.DRAFTS_DIR ?? '../workspace/blog/drafts');
if (!name) fail(`用法：npm run publish-draft -- <草稿檔名>\n  草稿資料夾：${draftsDir}`);

const file = join(draftsDir, name.endsWith('.md') ? name : `${name}.md`);
if (!existsSync(file)) fail(`找不到草稿：${file}`);

const slug = slugArg ?? basename(file, '.md');
if (!/^[a-z0-9-]+$/.test(slug)) fail(`網址名稱只能用小寫英文、數字、- ：${slug}（用 --slug 指定）`);

const target = join('src/content/blog', `${slug}.md`);
if (existsSync(target)) fail(`已經有同名文章：${target}`);

let text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

// 1. 還沒寫完的標記
const unfinished = [...text.matchAll(/\[(待補|標題待定|TODO)[^\]]*\]/gi)].map((m) => m[0]);
if (unfinished.length) {
	fail(`草稿還有 ${unfinished.length} 個未完成的地方：\n  ${[...new Set(unfinished)].slice(0, 8).join('\n  ')}`);
}

// 2. 拆出 frontmatter（如果草稿自己有寫）
let fm = {};
const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n/);
if (fmMatch) {
	for (const line of fmMatch[1].split('\n')) {
		const m = line.match(/^(\w+):\s*['"]?(.*?)['"]?\s*$/);
		if (m) fm[m[1]] = m[2];
	}
	text = text.slice(fmMatch[0].length);
}

// 3. 標題、開頭的草稿說明、description
const h1 = text.match(/^#\s+(.+)\n/m);
const title = fm.title ?? h1?.[1].trim();
if (!title) fail('草稿沒有 # 標題，也沒有 frontmatter 的 title');
if (h1) text = text.replace(h1[0], '');
text = text.replace(/^\s*>\s*草稿[^\n]*\n(>[^\n]*\n)*/, '').trimStart();

const description =
	fm.description ??
	text
		.split('\n\n')
		.map((p) => p.trim())
		.find((p) => p && !/^[#>!\-*|`<]/.test(p))
		?.replace(/\s+/g, ' ')
		.replace(/[*_`]/g, '')
		.slice(0, 120);
if (!description) fail('找不到可以當 description 的段落，請在 frontmatter 寫 description');

const pubDate = dateArg ?? fm.pubDate ?? new Date().toISOString().slice(0, 10);

// 4. 圖片：草稿用 images/xxx 或 ../images/xxx，統一改成 ./images/xxx 並複製
const imgRoots = [join(draftsDir, 'images'), join(dirname(draftsDir), 'images')];
const images = new Set();
text = text.replace(/(!\[[^\]]*\]\()(?:\.\.\/|\.\/)?images\/([^)\s]+)\)/g, (_, pre, img) => {
	images.add(img);
	return `${pre}./images/${img})`;
});
for (const img of images) {
	const src = imgRoots.map((r) => join(r, img)).find(existsSync);
	if (!src) fail(`找不到圖片：images/${img}（找過 ${imgRoots.join('、')}）`);
	mkdirSync(join('src/content/blog/images', dirname(img)), { recursive: true });
	copyFileSync(src, join('src/content/blog/images', img));
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const out = `---\ntitle: ${q(title)}\ndescription: ${q(description)}\npubDate: ${q(pubDate)}\n---\n\n${text.trimEnd()}\n`;
writeFileSync(target, out);
console.log(`✓ 產生 ${target}${images.size ? `（${images.size} 張圖片）` : ''}`);
console.log(`  標題：${title}\n  摘要：${description}\n  日期：${pubDate}`);

// 5. 敏感資訊檢查
try {
	execFileSync(process.execPath, ['scripts/check-sensitive.mjs'], { stdio: 'inherit' });
} catch {
	fail(`敏感資訊檢查沒過，修好 ${target}（或草稿）後再試。檔案先留著讓你看。`);
}

if (dryRun) {
	console.log('\n--dry-run：沒有建立分支或 PR。看完不要的話刪掉上面那個檔案即可。');
	process.exit(0);
}

// 6. 分支、commit、push、PR
const sh = (cmd, a) => execFileSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
const gh = process.platform === 'win32' && existsSync('C:/Program Files/GitHub CLI/gh.exe') ? 'C:/Program Files/GitHub CLI/gh.exe' : 'gh';
const branch = `post/${slug}`;
sh('git', ['switch', '-c', branch]);
sh('git', ['add', target, ...[...images].map((i) => join('src/content/blog/images', i))]);
sh('git', ['commit', '-m', `Publish: ${title}`]);
sh('git', ['push', '-u', 'origin', branch]);
// 每個 PR 都要有對應的 issue
const issue = sh(gh, [
	'issue', 'create',
	'--title', `發布文章：${title}`,
	'--body', `把草稿 \`${basename(file)}\` 發布成文章 \`/blog/${slug}/\`。\n\n摘要：${description}`,
]);
const issueNo = issue.split('/').pop();
const pr = sh(gh, [
	'pr', 'create', '--base', 'main', '--head', branch,
	'--title', `發布：${title}`,
	'--body', `Closes #${issueNo}\n\n從草稿 \`${basename(file)}\` 發布。\n\nCI 檢查通過後，預覽網址會出現在這個 PR 的留言裡。合併後就會上線。`,
]);
console.log(`\n✓ Issue：${issue}\n✓ PR：${pr}\n  檢查通過後會留言預覽網址；合併就上線。`);

// 7. 草稿歸檔：私人 repo 裡把草稿移到 blog/published/<slug>.md，commit 並 push。
//    之後要改文章請改網站 repo 的 src/content/blog/，published/ 只是發布當下的原稿。
archiveDraft();

function archiveDraft() {
	const publishedDir = join(dirname(draftsDir), 'published');
	const dest = join(publishedDir, `${slug}.md`);
	const git = (a) => execFileSync('git', ['-C', draftsDir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
	try {
		git(['rev-parse', '--show-toplevel']); // 不是 git repo 就在這裡停
		mkdirSync(publishedDir, { recursive: true });
		if (existsSync(dest)) throw new Error(`已經有 ${dest}`);
		const tracked = (() => { try { git(['ls-files', '--error-unmatch', file]); return true; } catch { return false; } })();
		if (tracked) git(['mv', file, dest]);
		else { renameSync(file, dest); git(['add', dest]); }
		// 只 commit 這兩個路徑，私人 repo 裡其他還沒 commit 的修改不受影響
		const paths = tracked ? [file, dest] : [dest];
		git(['commit', '-m', `Archive published draft: ${slug}\n\n${pr}`, '--', ...paths]);
		console.log(`✓ 草稿已移到 ${dest} 並 commit`);
		try {
			git(['push']);
			console.log('✓ 已 push 私人 repo');
		} catch {
			console.log('! 私人 repo push 失敗（可能遠端有新 commit），請到那邊 git pull --rebase 後再 push');
		}
	} catch (e) {
		console.log(`! 草稿沒有歸檔：${e.message.split('\n')[0]}\n  PR 已經建立，請自己把 ${file} 移到 ${dest}`);
	}
}
