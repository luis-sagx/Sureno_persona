# Lab 04 scripts for Fedora

## Objective
Replace the Lab 04 PowerShell helpers with Bash scripts that run on Fedora and reuse the existing PostgreSQL service on host port 5434 without changing either Compose file.

## Problem and why
The supplied helpers require PowerShell, which the user does not have. The database is already running as `biblioteca-postgres`, published on `5434:5432`. The current preparation helper runs Compose `up` for PostgreSQL, which could reconcile that service unnecessarily.

## Scope and constraints
- Convert `instalar.ps1`, `preparar-db.ps1`, and `probar.ps1` to `.sh` scripts.
- Preserve their Lab 04 setup, migration, and verification purposes.
- Before database writes, require the Compose `postgres` service to be running/healthy and confirm its container port 5432 is published on host port 5434.
- Reuse `biblioteca_db` and create/use `biblioteca_test` inside that same PostgreSQL service. Do not target the separate service on 5435.
- Start only Mailpit through the existing Compose files; never modify either Compose file.
- Preserve user data and avoid printing `.env` secrets.

## Authorized scope
User explicitly requested conversion of the Lab 04 files to shell scripts and careful port verification. Compose edits are explicitly excluded.

## Acceptance criteria
- Three executable Bash helpers replace the PowerShell helpers.
- `preparar-db.sh` refuses to apply SQL unless the existing service is healthy and host port 5434 maps to container port 5432; it does not run `up` for PostgreSQL.
- The scripts use the root Compose file and existing Mailpit overlay without editing either.
- The test helper targets `biblioteca_test` on port 5434, never the separate database on 5435.
- Syntax and applicable shell checks pass; database checks are read-only before SQL is applied.

## Task list
- [x] L04-SH-01 (route: delegated writer; evidence: 3 non-trivial scripts need coordinated edits, and mapping required 4+ project files): converted helpers and verified database/port safeguards.
- [x] L04-SH-02 (route: delegated writer; evidence: installer behavior and its smoke test are two non-trivial files): adapted installer validation/transformation to the existing ConfigService-based `app.module.ts`, preserving host port 5434 and enabling `DB_USER`/`DB_NAME` test overrides.
- [x] L04-SH-03 (route: delegated writer; evidence: migration SQL, auth service, matching templates, and smoke coverage need coordinated edits): aligned role seeding and lookup with the existing `rol(codigo, nombre, descripcion)` schema.
- [x] L04-SH-04 (route: delegated writer; evidence: the backend implementation and install template are two synchronized source files): implemented OTP generation, HMAC-SHA-256 summaries, and constant-time verification.
- [x] L04-SH-05 (route: delegated writer; evidence: JWT module, login, strategy, roles metadata/guard, both resource controllers, synchronized kit templates, and focused security checks): completed JWT login and role authorization per the Lab 04 guide.
- [x] L04-SH-06 (route: inline; evidence: restore the project's existing compatible test toolchain after user ran `npm audit fix --force`): restored Jest/ts-jest 29 and Nest CLI 12 without changing Lab 04 runtime dependencies.
- [x] L04-SH-07 (route: inline; evidence: E2E parser trace identified ESM-only JWT/Passport packages loaded by CommonJS Jest): pin @nestjs/jwt and @nestjs/passport to Nest 11-compatible CommonJS packages.
- [x] L04-SH-08 (route: delegated writer; evidence: unit Jest config and shell smoke regression): isolate unit discovery and supply explicit test-only E2E configuration without changing Compose or production secrets.
- [x] L04-SH-09 (route: delegated writer; evidence: fresh coverage command reports 98.36% statements): add behavior-focused unit tests and reach at least 90% aggregate coverage for the unit test command.
- [x] L04-SH-10 (route: inline; evidence: `git diff --cached --check` passed; commit `957cb01`): record the completed Lab 04 implementation in a focused work-unit commit, excluding report and assignment documents.
- [x] L04-VER-01 (route: delegated; trigger: lint findings required coordinated edits in four test files): corrected mock/DTO types without disabling rules or changing expectations. RED: lint reported 14 errors and the first focused run caught two TypeScript typing issues; GREEN: lint passed, 4 focused suites/19 tests passed, build passed; commit recorded below.
- [x] L04-VER-02 (route: inline; evidence: user supplied screenshots for environment, HTTP/JWT/OTP, role authorization, persistence, and regression checks): completed F01–F18; confirmed the temporary ADMINISTRADOR role was removed and the account returned to LECTOR-only. `probar.sh`, 12 unit suites/65 tests, 2 PostgreSQL integration tests, build, and file/config checks passed.
- [x] L04-VER-03 (route: inline; evidence: existing report is a single DOCX with 14 original images and the user explicitly requested a clearer report): updated `laboratorio4_informe.docx` with the verification narrative and user-supplied evidence; latest version includes 24 additional screenshots, including three screenshots of successful GitHub Actions jobs, the `main` → `dev-luis` merge run, and tag `v0.3.0` at `e52c382`. Set Legal page size and Times New Roman 12; verified all 14 original image hashes remain, all 38 figure captions are present, all image relationships resolve, and `laboratorio4.docx` is unchanged. The merge screenshot documents `main` → `dev-luis`; it does not prove the guide's `desarrollo` → `pruebas` → `master` flow. LibreOffice rendering was unavailable, but DOCX structure, image relationships, page dimensions, and all text-run fonts were checked. Earlier work-unit commit: `5ad5635`; latest report commit recorded below.
- Latest report work-unit commit: `7f73cc1` (`docs(report): add CI and release evidence`).
- [x] L04-VER-04 (route: inline; trigger evidence: CI mapping delegated because understanding required 4+ files): corrected the RolesService coverage target and added an isolated Lab 04 auth E2E job using the actual schema/auth SQL, explicit DB env/port, and disposable credentials. Work-unit commit: `62a1a83`. User subsequently supplied GitHub screenshots showing all three workflow jobs succeeded in the `docs(odd): record verification report commit` run and the `main` → `dev-luis` merge run; a separate screenshot shows tag `v0.3.0` at `e52c382`. These screenshots document the shown CI/tag state; they do not prove the guide's full branch flow.

## Configuration and delivery
- Forecast: approximately 250 authored changed lines, generated files excluded.
- TDD mode: enabled by the active `test-driven-development` session skill; no project-specific override found.
- Runner: `bash lab04-kit/tests/shell-smoke.sh` for shell behavior; `cd backend && npm test -- codigo.service.spec.ts --runInBand` for OTP; focused Jest and `npm run build` for JWT/roles; `bash ./lab04-kit/probar.sh` for user-run DB-backed E2E.
- Delivery strategy: `ask-on-risk` default. Receipt-driven review status unavailable because `gentle-ai` is not installed in this runtime; do not fabricate a review receipt.

## Progress and evidence
- Exploration confirmed root Compose publishes `postgres` at 5434:5432 and separately defines `postgres-test` at 5435:5432. The Lab 04 helper uses only `postgres`, creating `biblioteca_test` within that service.
- The Mailpit overlay publishes 8025 (web) and 1025 (SMTP); it adds no PostgreSQL configuration.
- Feature branch: `dev-luis` (user-selected; pushed to `origin` with explicit user authorization; latest push completed before the current report-evidence update).
- Engram mirror: pending; `engram save` could not acquire `/home/luissagnay/.engram/.instance-id.lock` because that directory is read-only in this runtime. Local task document is preserved.

## Checks and next step
- Passed: `bash lab04-kit/tests/shell-smoke.sh` (rejects 5435 before SQL; accepts 5434; starts Mailpit only).
- Passed: `bash -n lab04-kit/instalar.sh lab04-kit/preparar-db.sh lab04-kit/probar.sh lab04-kit/tests/shell-smoke.sh`.
- Confirmed all four shell files have executable permissions.
- Unavailable: `shellcheck` is not installed.
- User ran `instalar.sh`, then `preparar-db.sh`; DB preparation verified 5434, started Mailpit, applied the first three idempotent migration statements, and failed on the role INSERT because the existing role schema has no `estado` column.
- Agent did not execute npm installation, DB preparation, Docker, or NestJS tests; the user's live database has the partial migration described below.
- Bug reproduced: the installer's first guard only accepts literal `host: 'localhost'`; the actual module uses `config.get<string>('DB_HOST', 'localhost')`. Its later transformation also assumes a different identifier (`configService`), and current username/database settings use `POSTGRES_USER`/`POSTGRES_DB` rather than the test helper's `DB_USER`/`DB_NAME`.
- L04-SH-02: RED reproduced with a fixture copied from the current `backend/src/app.module.ts`; GREEN passed after adapting the guard and transformation. The installer accepts the existing ConfigService style, retains DB_HOST/DB_PORT, adds DB_USER/DB_NAME overrides with POSTGRES_* fallbacks, and rejects an unsupported port before writes.
- Fresh verification passed: `bash lab04-kit/tests/shell-smoke.sh` and `bash -n` for all four shell scripts.
- The user executed `instalar.sh`; the agent did not execute it. The agent did not run npm installation, Docker, or a live database operation.
- Lab 04 migration partially applied before its role INSERT failed: `correo_verificado`, `verificacion_usuario`, and its index were created; these statements use `IF NOT EXISTS`, so a corrected migration can be rerun. The base role schema has no `estado` column.
- L04-SH-03: RED reproduced for the role schema mismatch. Both SQL copies now insert `codigo`, `nombre`, and `descripcion`, using `ON CONFLICT (nombre)` because the base schema defines `rol_nombre_key UNIQUE(nombre)`. Both auth service copies look up LECTOR without a nonexistent `rol.estado` column.
- Fresh verification passed: `bash lab04-kit/tests/shell-smoke.sh` and `bash -n` for all four shell scripts. No DB, Docker, installer, npm, or live service command was run by the agent.
- Step 2 passed: lint, four focused test suites (19 tests), and build. Next step: begin live registration/OTP checks against `biblioteca_db`, pausing for user evidence after each block. Preserve `dev-luis`; do not push, create a pull request, or merge without explicit remote authorization. Engram mirror remains pending.
- L04-SH-04 RED observed: the focused spec failed because `./codigo.service` was missing. Added matching service files in the backend and kit template. GREEN: focused Jest spec passed 3/3 and the two service copies match. Jest still warns that TypeScript 5.9.3 is outside ts-jest 25's tested range.
- The service generates zero-padded six-digit codes, HMAC-SHA-256 summaries using `OTP_PEPPER`, validates code/hash formats, and compares decoded hashes with `timingSafeEqual`. Expiry/attempt logic remains in `AuthService`.
- L04-SH-05 implemented: login, Passport/JWT configuration, live account/role lookup, and admin-only Persona/Rol endpoints; no connection to the user's database was made during implementation.
- L04-SH-05 RED observed in the new RolesGuard spec before implementation; GREEN verified with `npm test -- roles.guard.spec.ts --runInBand` (2/2) and `npm run build` (exit 0). ts-jest emitted its existing TypeScript 5.9.3 compatibility warning.
- JWT login requires an active, email-verified account and matching bcrypt password; JWT payload carries `sub` and username. Strategy revalidates account state and reads active current roles from `usuario_rol`; route guards protect Persona/Rol and admin-user endpoints for ADMINISTRADOR.
- Not run: DB-backed E2E, `probar.sh`, DB prep, Docker, and npm install. The user runs these after preparation; no commit requested.
- L04-SH-06 restored package ranges to tracked baseline (`jest@^29.7.0`, `ts-jest@^29.2.5`, `@nestjs/cli@^12.0.15`) while retaining Lab 04 packages. The focused OTP spec passed 3/3, RolesGuard spec passed 2/2, and `npm run build` passed. `npm audit` still reports 21 vulnerabilities; no audit fix was run.
- L04-SH-07: replaced ESM-only @nestjs/jwt 12 and @nestjs/passport 12 with their 11.x ranges, matching the Nest 11 application. Confirmed both load through CommonJS, OTP spec passes 3/3, RolesGuard spec passes 2/2, and build passes. DB-backed E2E remains user-run.
- New user-reported failures: `probar.sh` reaches the E2E suite but `JWT_SECRET` is missing; `npm run test:unit -- --coverage` also discovers `test/auth.e2e-spec.ts`, which rejects absent `DB_NAME=biblioteca_test`, while aggregate coverage is 57.73%. User explicitly requests a fix and >=90% coverage. Do not run DB preparation, Compose, or live DB E2E; user operates those commands. No commits requested; preserve that instruction.
- L04-SH-08 implemented: `probar.sh` exports fixed test-only JWT_SECRET and OTP_PEPPER alongside the existing `biblioteca_test` connection; unit Jest config discovers only `src/**/*.spec.ts` and excludes the existing DB integration spec. E2E remains on its dedicated Jest config. Shell smoke observed RED before the script fix and passed after it.
- L04-SH-09 implemented: added AuthService, JwtStrategy, MailService, AuthController, PersonaController, and Persona DTO unit coverage. Fresh `npm run test:unit -- --coverage`: 12 suites, 65 tests passed; 98.36% statements, 94.82% branches, 95.16% functions, 100% lines. Coverage omits only bootstrap (`main.ts`), Nest module wiring, and test files; business logic remains included.
- Fresh verification: `npm run build` passed; `bash lab04-kit/tests/shell-smoke.sh` passed. No E2E, Docker, database prep, npm install, or Compose command was run. The earlier `pgPass is not a function` was not reproducible from the current coherent pg/pgpass dependency tree; no dependency reinstall was performed.
- User initially requested no commit, then authorized commits for the already completed Lab 04 implementation and confirmed work should remain on `dev-luis`.
- Commit `957cb01` (`feat(auth): implement Lab 04 identity verification and JWT`) contains the Lab 04 implementation, focused tests, migration, package/config changes, and this task document. Report/assignment documents and the LibreOffice lock file were excluded. Engram mirror remains pending/unavailable in this runtime.
- Step 1 of `Deber_Laboratorio04_Verificacion.docx.md` was checked read-only on 2026-12-15: branch `dev-luis`, PostgreSQL healthy at host 5434, Mailpit healthy at 8025, `biblioteca_db` and `biblioteca_test` exist, both contain ADMINISTRADOR and LECTOR; `ROL_PRUEBA` is absent from `biblioteca_db`. User supplied screenshots of branch, Docker services, databases, and roles.
- User supplied additional step 1 evidence. Lint initially failed with 14 findings across four spec files (explicit `any` and one unused import); build passed. The lint issues were corrected in L04-VER-01.
- L04-VER-01 delegated typing cleanup in four specs. The first focused Jest run exposed mock casts and a missing required DTO field; after correction, `npm run lint`, the four focused spec files (19 tests), and `npm run build` all passed. Test output included the expected mocked SMTP offline warning.
- Commit `77965aa` (`fix(auth): correct types in Lab 04 tests`) closes L04-VER-01.
- L04-VER-02 completed: registration 201, duplicate 409, login-before-verification 401; OTP incorrect/correct/reuse 400/201/400; valid/invalid login 201/401; profile without/with/invalid JWT 401/200/401; LECTOR admin route 403; `/persona` and `/roles` without token / as LECTOR each 401/403. User supplied screenshots for the OTP email, auth/role responses, routes, and database persistence.
- User supplied F18 screenshots: temporary ADMINISTRADOR assignment, `/auth/admin/usuarios`, `/persona`, `/roles` all HTTP 200, then deletion of the temporary assignment and confirmation that only LECTOR remains.
- User supplied `bash ./lab04-kit/probar.sh` evidence: OTP unit tests 3/3, HTTP/PostgreSQL integration tests 8/8, and build passed. I03 logs its expected controlled rollback exception.
- Regression unit suite: user supplied evidence that `npm run test:unit` passed 12 suites and 65 tests, including Persona and Roles; the expected mocked SMTP offline warning did not fail the suite. The package has no `test:unit:rol` script.
- User supplied regression evidence: `npm run test:unit` passed 12 suites/65 tests; `npm run test:integration` passed 2/2 tests after aligning the disposable `biblioteca_test` role password with the root `.env` value. No production database password was changed.
- User supplied final verification evidence: all four expected Fedora paths exist (`codigo.service.spec.ts`, `auth.e2e-spec.ts`, `jest-lab04.json`, `lab04-kit/probar.sh`); `test:e2e:lab04` is `jest --config test/jest-lab04.json --runInBand` and passed 8/8 inside `probar.sh`; the script targets `biblioteca_test` at host port 5434. The guide's `.ps1` path and Node wrapper differ from the Fedora project, so the working `.sh` script is retained.
- L04-VER-02 is complete. User-provided screenshots are available in this conversation's `/tmp/codex-clipboard-*.png` files; selected evidence will be embedded without editing image bytes.
- L04-VER-03 passed: `laboratorio4_informe.docx` has 38 figure captions and 39 linked image references (including legacy VML image markup); its 14 original image payloads compare unchanged, plus the supplied verification screenshots. Legal page dimensions (8.5 × 14 in), one results table, and Times New Roman 12 for all text runs were verified. `laboratorio4.docx` SHA-256 is unchanged. LibreOffice was unavailable for a rendered preview. No software test runner applies to this document edit.
- L04-VER-04 acceptance checks: workflow targets `src/roles/roles.service.ts`; auth job provisions PostgreSQL 17 on an explicitly configured host port, creates `biblioteca_test` with `database/01_schema.sql` and `database/02_auth.sql`, supplies the required JWT/OTP env, and runs `npm run test:e2e:lab04`. `js-yaml` parsed `.github/workflows/ci.yml` and found the three jobs; `git diff --check` passed; the SQL preprocessing removes only the `psql`-specific `\restrict`/`\unrestrict` lines from the schema dump. `actionlint` is unavailable. The user later authorized pushing `dev-luis` to `origin`; the push completed. User-provided screenshots show all three GitHub Actions jobs succeeded and tag `v0.3.0` at `e52c382`. The shown merge is `main` → `dev-luis`, so it does not prove the guide's full branch flow.
