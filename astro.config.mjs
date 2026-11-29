// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';

/** 草稿頁（/drafts）只在 npm run dev 時加入，build 出來的網站不會有 */
const draftsInDev = () => ({
	name: 'drafts-in-dev',
	hooks: {
		/** @param {any} o */
		'astro:config:setup': ({ command, injectRoute }) => {
			if (command !== 'dev') return;
			injectRoute({ pattern: '/drafts', entrypoint: './src/drafts/index.astro' });
			injectRoute({ pattern: '/drafts/[...slug]', entrypoint: './src/drafts/slug.astro' });
		},
	},
});

// https://astro.build/config
export default defineConfig({
	site: 'https://kkchuchu.github.io',
	// PR 預覽會設定 BASE_PATH=/pr-preview/pr-N，正式站維持根目錄
	base: process.env.BASE_PATH || '/',
	integrations: [mdx(), sitemap(), draftsInDev()],
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Atkinson',
			cssVariable: '--font-atkinson',
			fallbacks: ['Noto Sans TC', 'Microsoft JhengHei', 'PingFang TC', 'sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/atkinson-regular.woff'],
						weight: 400,
						style: 'normal',
						display: 'swap',
					},
					{
						src: ['./src/assets/fonts/atkinson-bold.woff'],
						weight: 700,
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
