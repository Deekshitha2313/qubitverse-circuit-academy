<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## QubitVerse architecture
- Lesson, algorithm and challenge content lives in `src/data/*.ts` as typed constants; pages only render it. Why: content changes never touch page logic.
- All quantum maths is in `src/lib/quantum/` (pure functions, no React): `sim.ts` simulates and edits circuits, `codegen.ts` writes framework code, `samples.ts` holds sample circuits. Why: one tested engine shared by builder, simulator, lessons and challenges.
- Scoring, streak and badge rules are pure functions in `src/lib/scoring.ts`, tested in `src/test/quantum.test.ts`. Why: rules stay testable and identical on every page.
- Saved user data is read and written from the browser through `src/lib/progress.ts` hooks with row-level security; only Q-BOT replies go through the server (`src/routes/api/chat.ts`), which verifies the caller's session token itself. Why: the AI key must stay server-side; everything else is protected by database rules.
- Roles are in `user_roles` and checked with `has_role()`; instructor access is granted only from the backend. Why: users must not be able to promote themselves.
- Colours come only from tokens in `src/styles.css`; shared visual pieces are in `src/components/kit.tsx`. The one exception is the Google sign-in button, which uses Google's required brand colours.
- Circuits travel between pages as the `c` search param (`encodeCircuit`/`decodeCircuit`). Why: links stay shareable and no global state is needed.
