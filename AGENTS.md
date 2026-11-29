## Workflow rules

- Every PR needs a GitHub issue. Open the issue first, then start the PR body with `Closes #<issue>`.
- Don't push straight to `main`: open a PR so CI (sensitive-info check, link check) runs and a preview is built.
- Drafts live in the private repo `kkchuchu/tools` (`blog/drafts/`), never in this public repo. Publish with `npm run publish-draft -- <name>`; after opening the PR it deletes the draft from the private repo (committed drafts only; git history keeps it).
- After publishing, `src/content/blog/<slug>.md` here is the only copy. Edit posts here. There is no `blog/published/` folder; don't recreate one.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
