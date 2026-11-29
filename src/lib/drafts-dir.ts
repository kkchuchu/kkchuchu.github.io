import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// 草稿資料夾：預設是旁邊的私人 repo（C:\workspace\workspace\blog\drafts），可用 DRAFTS_DIR 改。
// 只有 dev 模式才讀；build（包含 CI 和本機 npm run build）一律指到空資料夾，草稿不可能進到 dist。
const isDev = process.argv.includes('dev');
const configured = resolve(process.env.DRAFTS_DIR ?? '../workspace/blog/drafts');

export const draftsEnabled = isDev && existsSync(configured);

// glob loader 要的是 URL；Windows 路徑（C:\...）直接給會被當成 c: 開頭的網址
export const draftsDir = pathToFileURL(
	(draftsEnabled ? configured : mkdtempSync(join(tmpdir(), 'no-drafts-'))) + '/',
);
