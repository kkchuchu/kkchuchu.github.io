// 草稿沒有 frontmatter 時，用第一個 # 標題當標題
export function draftTitle(d: { id: string; data: { title?: string }; body?: string }): string {
	return d.data.title ?? d.body?.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? d.id;
}
