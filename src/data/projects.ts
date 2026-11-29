// 首頁「精選專案」。新增或修改專案就改這個檔案。
// link：可以是外部網址，也可以是站內文章（/blog/<檔名>/）。
export type Project = {
	title: string;
	summary: string;
	tags: string[];
	link?: string;
	linkLabel?: string;
};

export const projects: Project[] = [
	{
		title: 'AI 監控 agent：線上問題從數十分鐘縮到幾分鐘',
		summary: '讓 AI agent 讀監控和日誌、先做初步診斷，客服 bot 找不到知識庫資料這類問題，工程師接手前就有方向。',
		tags: ['AI agent', '監控', 'FDE'],
		link: '/blog/ai-agent-debugging/',
		linkLabel: '看文章',
	},
	{
		title: 'Sprint 延後的決策流程',
		summary: '把「這次會延」從 2 天的會議變成當天定案：提早發現、有人拍板、留下紀錄。',
		tags: ['團隊流程', 'Sprint'],
		link: '/blog/sprint-delay/',
		linkLabel: '看文章',
	},
	{
		title: 'AI Path of Building',
		summary: '替 Path of Exile 的離線配裝工具加上 AI 控制介面，讓 AI 能讀取、試算並修改角色配置。',
		tags: ['MCP', 'Lua', 'Side project'],
		link: 'https://github.com/kkchuchu/AIPathOfBuilding',
		linkLabel: 'GitHub',
	},
];
