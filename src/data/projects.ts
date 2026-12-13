// 首頁時間軸上的專案。新增或修改專案就改這個檔案；文章會自動從 src/content/blog/ 加進時間軸。
// date：'YYYY-MM'，決定放在時間軸哪裡。沒有 date 的專案不會出現在首頁。
// link：可以是外部網址，也可以是站內文章（/blog/<檔名>/）。
// kind：'project'（工作專案）或 'side'（side project），只影響標籤文字。
export type Project = {
	title: string;
	summary: string;
	tags: string[];
	date?: string;
	kind?: 'project' | 'side';
	link?: string;
	linkLabel?: string;
};

export const projects: Project[] = [
	{
		title: 'AI 監控 agent 上線',
		summary: '讓 AI agent 讀監控和日誌、先做初步診斷，線上問題從數十分鐘縮到幾分鐘。',
		tags: ['AI agent', '監控', 'FDE'],
		date: '2026-10',
		kind: 'project',
		link: '/blog/ai-agent-debugging/',
		linkLabel: '看文章',
	},
	{
		// 已經有同名文章在時間軸上，所以不放日期，避免重複出現。
		title: 'Sprint 延後的決策流程',
		summary: '把「這次會延」從 2 天的會議變成當天定案：提早發現、有人拍板、留下紀錄。',
		tags: ['團隊流程', 'Sprint'],
		link: '/blog/sprint-delay/',
		linkLabel: '看文章',
	},
	{
		title: 'AI Path of Building',
		summary: '替 Path of Exile 的離線配裝工具加上 AI 控制介面，讓 AI 能讀取、試算並修改角色配置。',
		tags: ['MCP', 'Lua'],
		date: '2026-11',
		kind: 'side',
		link: 'https://github.com/kkchuchu/AIPathOfBuilding',
		linkLabel: 'GitHub',
	},
];
