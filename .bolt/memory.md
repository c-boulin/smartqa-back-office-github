# Project memory

## Product intent & audience

- Vite + React app with AI-assisted testing features (AI test case generation, AI agent test execution).
- Developer/internal-tool audience; QA team is an active stakeholder requesting visibility into remote test runs.
- AI Runner executes tests remotely in the backend: browser tests run headless inside AWS Lambdas built from ECR images. Frontend never runs a browser; it only launches runs, tracks progress, and displays results (steps, logs, screenshots, report).

## Brand personality & voice

- Engineering-focused, clear and concise UI copy.
- UI feedback emphasizes real status over demos: labels like “Running…”, explicit red error messages, no simulation artifacts.
- UI must not overstate capabilities: feature names/copy must be faithful to actual behavior (e.g. “Aperçu pendant le test”, “Enregistrer une vidéo”, “Session en direct”) — never present a stale image as live.

## Visual design & UX direction

- Tailwind CSS for styling; Lucide React for icons (no other UI/icon packages).
- Production-quality, non-cookie-cutter layouts per explicit global instructions (see `.bolt/prompt`).
- Running states: disable form controls, swap primary button label to “Running…” with spinner in progress/steps card.
- Failure states: surface `error_message` in red; distinguish submission errors, status-check errors, and timeouts; offer retry for status checks without restarting the run.
- `data-mipqa` attributes used for element identification; convention is `<name>-<element type>` (e.g. `signin-title`, `login-confirm-button`).
- AI Runner form: no “Show browser during test” checkbox; clear copy stating tests run remotely with results viewable via steps/logs/screenshots.
- Planned run-visibility UX: refreshable screenshot preview alongside steps/logs, with last-capture timestamp; never framed as live video.

## Decisions, constraints & rationale

- Tech stack: JSX + React hooks + Tailwind + Lucide React only; avoid extra packages unless requested.
- File strategy: write more, smaller files rather than repeatedly editing one; keep hook/page changes scoped.
- Data fetching via `@tanstack/react-query`; central request function is `apiService.authenticatedRequest` from `src/services/api.ts`.
- New hooks modeled on existing hooks (e.g. `useAiExecuteRun` modeled on `src/hooks/useAiTestGeneration.ts`).
- Async run lifecycle: `createRun` → `startRun` → poll `getRun` until terminal status or timeout (POLL_INTERVAL ~5s, POLL_TIMEOUT ~15m).
- Query isolation: wrap page/drawer content in its own `QueryClientProvider` (same pattern as `AiTestCaseDrawer`).
- Hook API contract: expose `run`, `isRunning`, `timedOut`, `error`, `start(input)`, `retryPoll()`.
- Avoid duplicate submissions; isolate results per `projectId`; cancel outstanding requests on unmount.
- Never use a credit card icon as an edit button; use classic edit buttons.
- History version titles must reflect what was edited.
- Browser execution is always headless (`headless: true`) when launched from this UI; backend/Lambda should enforce headless regardless of received params. Architecture is AWS Lambda + ECR — no changes to it.
- QA visibility plan (agreed direction): “headless” does not mean “no visual output”. Tiered approach:
  1. Preferred: periodic screenshots captured during the Lambda run, refreshed in the AI Runner preview with timestamp — least disruptive.
  2. Alternative: recorded video of the run for post-execution review — needs validation of ECR image capabilities and Lambda limits.
  3. Live/interactive remote browser session: only via dedicated infrastructure (e.g. ECS/Fargate) alongside Lambdas; frontend stays a viewer, never the executor. Access restricted to authorized QA users; auto-close sessions; keep Lambdas for standard headless runs.
- Before generalizing any option: validate latency/cost/impact on a representative test and ensure screenshots/videos never reveal passwords or sensitive data.

## Open questions & assumptions

- Does QA need observe-only, or interactive control of the remote browser?
- Would periodic screenshot refreshes suffice, or is smooth live video required?
- Backend capability unknowns: whether Lambda/ECR images can emit periodic screenshots or record video; whether `headless` is already enforced server-side or needs a guard.
- Exact backend request paths/verbs for createRun/startRun/getRun not yet documented here; assumed available via `apiService` methods.
- Terminal status values returned by `getRun` not yet enumerated in project context.
- `error_message` field name assumed consistent across create/start/poll failures.