# Repository Guidelines

## Project Structure & Module Organization

This is a Create React App project using React, TypeScript, and Electron.
Application source lives in `src/`; key entry points include `src/index.tsx`,
`src/App.tsx`, `src/ExamApp.tsx`, `src/ExamLogin.tsx`, and
`src/StudentExamLogin.tsx`. Shared types are in `src/types/`, hooks in
`src/hooks/`, and exam utilities in `src/util/exam/`. Reusable UI components
live in `src/components/`, with CSS near the component it styles. Static browser
and Electron assets are in `public/`, including `public/electron.js` and
vendored Bootstrap/Font Awesome files. Treat `build/` and `dist/` as generated
output.

## Canonical Technical Documentation

Before making code changes, read `public/docs/index.html`, then open the
relevant detail page: `architecture.html`, `workflows.html`,
`routes-controllers.html`, `domain-logic.html`, `testing-operations.html`, or
`ai-change-guide.html`. These docs are the technical map for routes, API
payloads, model shapes, helpers, public scripts, commands, and AI change rules.
Update the relevant docs whenever features, behavior, routes, models, storage
formats, public scripts, environment requirements, or significant tests change.

## Build, Test, and Development Commands

- `npm start`: run the React dev server and launch Electron after port `3000`
  is ready.
- `npm run start:react`: run only the React dev server at `http://localhost:3000`.
- `npm run build`: create a production web build in `build/`.
- `npm run build:standalone`: build with `.env.standalone`.
- `npm run build:test_local`: build with `.env.test_local`.
- `npm test`: run the CRA/Jest test runner in watch mode.
- `npm run dist`: package the Electron app with `electron-builder`.

## Coding Style & Naming Conventions

Use TypeScript for new React code and keep JSX in `.tsx` files. Prefer function
components and hooks. Match existing indentation and formatting in the file being
edited. Component filenames use PascalCase for pages or named components
(`ExamLogin.tsx`, `PageHeader.tsx`). Utility and hook files use kebab case or
lowercase names (`exam-util.ts`, `use-my-toast.ts`). Keep shared interfaces and
API models in `src/types/`. ESLint extends CRA's `react-app` config.

## Testing Guidelines

No test files are currently committed. When adding tests, follow CRA/Jest
conventions: place tests beside code as `*.test.ts` or `*.test.tsx`, or use
`__tests__/` for larger suites. Prioritize exam flow behavior, timer logic,
login handling, and utilities. Run `npm test` and `npm run build` before opening
a pull request.

## Commit & Pull Request Guidelines

Recent history uses short fix-focused messages such as `fix`, `fixes`, and
`fixed timing issue`. Prefer descriptive imperative commits, for example
`Fix exam timer resume logic`. Pull requests should include a summary,
test/build commands run, linked issue or task when available, and screenshots or
screen recordings for visible UI changes. Mention any `.env.*` changes required
for a build target.

## Security & Configuration Tips

Environment-specific settings live in `.env`, `.env.development`,
`.env.production`, `.env.standalone`, and `.env.test_local`. Do not commit real
secrets or machine-specific credentials. Keep generated artifacts out of source
changes unless release work requires them.
