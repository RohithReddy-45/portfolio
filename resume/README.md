# Resume generator

`build.py` holds all resume content in one place and writes three one-page PDFs
(FullStack, Frontend, Mobile). They differ only in headline, summary, bullet
order, projects and skills order.

```sh
pnpm resume
```

- Output goes to `resume/out/` (git-ignored): one `.html` and one `.pdf` per version.
- The FullStack PDF is also copied to `public/resume.pdf`, which the site's Resume
  button serves at `https://devroh.com/resume.pdf`. Commit and push that file to publish it.
- The build stops with an error if any version runs over one page.
- The "nearly two years" wording in each summary is computed from `CTRL_START`
  in `build.py`, so it updates itself.

Needs `chromium` on PATH and the Open Sans font installed (the PDFs use its
regular, semibold and bold weights).
