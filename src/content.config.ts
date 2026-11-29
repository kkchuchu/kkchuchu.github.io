import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { draftsDir } from './lib/drafts-dir';

const blog = defineCollection({
	// Load Markdown and MDX files in the `src/content/blog/` directory.
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	// Type-check frontmatter using a schema
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string(),
			// Transform string to Date object
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			heroImage: z.optional(image()),
		}),
});

// 草稿放在私人 repo（kkchuchu/tools 的 blog/drafts），只在本機 npm run dev 時讀得到。
// CI 和正式站沒有這個資料夾，所以不會被建置或公開。
const drafts = defineCollection({
	loader: glob({ base: draftsDir, pattern: '**/*.md' }),
	schema: z.object({ title: z.string().optional() }).passthrough(),
});

export const collections = { blog, drafts };
