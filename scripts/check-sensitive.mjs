#!/usr/bin/env node
// 發布前檢查文章和網站原始碼有沒有不該公開的東西。
//   npm run check:sensitive
// 找到就列出 檔案:行號 並以 exit 1 結束（CI 會擋下來）。
//
// 確定沒問題的行：在同一行加上 sensitive-ok（Markdown 用 <!-- sensitive-ok -->）。
// 公司內部名稱、專案代號這類不能寫進公開 repo 的詞：
//   - 本機：寫在 .sensitive-words.local（已 gitignore），一行一個
//   - CI：放在 GitHub secret SENSITIVE_WORDS，一行一個
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

const ROOT = process.cwd();
const SCAN_DIRS = ['src', 'public'];
const TEXT_EXT = new Set(['.md', '.mdx', '.astro', '.ts', '.js', '.mjs', '.json', '.html', '.css', '.txt', '.yml', '.yaml', '.svg']);
const IMAGE_EXT = new Set(['.jpg', '.jpeg']);

const rules = [
	// 金鑰與憑證
	{ id: 'private-key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
	{ id: 'github-token', re: /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/ },
	{ id: 'aws-key', re: /\b(AKIA|ASIA)[A-Z0-9]{16}\b/ },
	{ id: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
	{ id: 'slack-token', re: /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/ },
	{ id: 'llm-api-key', re: /\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}\b/ },
	{ id: 'jwt', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
	{ id: 'secret-assignment', re: /\b(password|passwd|secret|api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*["']?[^\s"'`<>]{8,}/i },
	{ id: 'url-credentials', re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i },
	// 個資
	{ id: 'email', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/, allow: /@(example\.(com|org)|users\.noreply\.github\.com|anthropic\.com)\b/i },
	{ id: 'tw-mobile', re: /(?<!\d)09\d{2}[- ]?\d{3}[- ]?\d{3}(?!\d)/ },
	{ id: 'tw-national-id', re: /\b[A-Z][12]\d{8}\b/ },
	// 內部基礎設施
	{ id: 'private-ip', re: /\b(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/ },
	{ id: 'internal-host', re: /\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(internal|corp|lan|intra|intranet)\b/i },
];

function loadWords() {
	const raw = [process.env.SENSITIVE_WORDS ?? ''];
	const local = join(ROOT, '.sensitive-words.local');
	if (existsSync(local)) raw.push(readFileSync(local, 'utf8'));
	return raw
		.join('\n')
		.split(/[\r\n,]+/)
		.map((w) => w.trim())
		.filter((w) => w && !w.startsWith('#'));
}

function walk(dir, out = []) {
	if (!existsSync(dir)) return out;
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) walk(p, out);
		else out.push(p);
	}
	return out;
}

// JPEG 的 EXIF 裡有 GPS 資訊（GPSInfo tag 0x8825）就代表照片帶著拍攝地點
function jpegHasGps(buf) {
	const head = buf.subarray(0, 128 * 1024);
	const exif = head.indexOf('Exif\0\0', 0, 'latin1');
	if (exif < 0) return false;
	const tiff = head.subarray(exif + 6);
	return tiff.includes(Buffer.from([0x88, 0x25])) || tiff.includes(Buffer.from([0x25, 0x88]));
}

const mask = (s) => (s.length <= 6 ? s[0] + '***' : s.slice(0, 3) + '***' + s.slice(-2));

const words = loadWords();
const findings = [];

for (const file of SCAN_DIRS.flatMap((d) => walk(join(ROOT, d)))) {
	const rel = relative(ROOT, file).replaceAll('\\', '/');
	const ext = extname(file).toLowerCase();

	if (IMAGE_EXT.has(ext)) {
		if (jpegHasGps(readFileSync(file))) findings.push({ rel, line: '-', id: 'photo-gps', hit: '照片含 GPS 位置，請先移除 EXIF' });
		continue;
	}
	if (!TEXT_EXT.has(ext)) continue;

	readFileSync(file, 'utf8').split(/\r?\n/).forEach((text, i) => {
		if (text.includes('sensitive-ok')) return;
		for (const r of rules) {
			const m = text.match(r.re);
			if (m && !(r.allow && r.allow.test(m[0]))) findings.push({ rel, line: i + 1, id: r.id, hit: mask(m[0]) });
		}
		const lower = text.toLowerCase();
		for (const w of words) {
			if (lower.includes(w.toLowerCase())) findings.push({ rel, line: i + 1, id: 'blocked-word', hit: mask(w) });
		}
	});
}

if (findings.length) {
	console.error(`找到 ${findings.length} 個可能的敏感資訊：\n`);
	for (const f of findings) console.error(`  ${f.rel}:${f.line}  [${f.id}]  ${f.hit}`);
	console.error('\n確認沒問題的行，在同一行加上 sensitive-ok（Markdown 用 <!-- sensitive-ok -->）。');
	process.exit(1);
}
console.log(`敏感資訊檢查通過（${words.length} 個自訂關鍵字）。`);
