// 站內連結都經過這裡，網站放在子路徑（例如 PR 預覽的 /pr-preview/pr-3/）時才不會壞掉。
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function url(path: string): string {
	if (/^[a-z]+:/i.test(path) || path.startsWith('#')) return path;
	return base + (path.startsWith('/') ? path : '/' + path);
}
