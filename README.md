# Natti

A local-first strength, mobility, and running tracker built with Expo (SDK 58) and
Expo Router. All data lives in an on-device SQLite database; there is no backend.

## Commands

```bash
npm install            # install dependencies
npx expo start         # start the dev server
npm run typecheck      # tsc --noEmit
npm run lint           # expo lint
npm run test           # vitest run
npx expo-doctor        # diagnose dependency/config issues
npx expo install --fix # fix incompatible package versions
```

Build and ship with EAS (no local Xcode/Android Studio required):

```bash
bunx eas-cli build --profile preview   # APK via the preview profile
bunx eas-cli build --profile development
```

## Architecture

```
src/
  app/                  # Expo Router routes (every file is a screen)
    (tabs)/             # Today, Train, Progress, Settings tabs
    workout/[sessionId] # in-progress workout screen
    exercise/[exerciseId]
    train/programme
    settings/library
  lib/
    db.ts               # expo-sqlite singleton + migration runner
    dbProvider.tsx      # mounts DB, seeds, gates on the native splash screen
    adapter.ts          # DbAdapter interface (expo-sqlite + sql.js test adapter)
    migrations.ts       # ordered migration list; CURRENT_MIGRATION_COUNT
    schema.ts           # DDL + explicit table/column lists for export/import
    bus.ts              # 'data-changed' event bus
    engines/            # pure, synchronous, DB-free domain logic
    repositories/       # async SQL reads/writes, one module per aggregate
  hooks/                # data hooks: async repo reads, call engines, re-query on
                        # focus + 'data-changed' (no React Query)
  components/           # presentational UI
```

## Philosophy

- **Pure engines.** Progression, recovery, programme resolution, running, analytics,
  and goal logic are synchronous pure functions over plain data. They never touch
  the adapter or the database, which keeps them unit-testable.
- **Immutable history.** `exercise_sessions` stores a full snapshot of the
  prescription at session start. History screens never join the live `exercises`
  table, so editing or deleting an exercise can never corrupt the record.
- **Explicit foreign keys.** The schema favours `ON DELETE CASCADE` for
  session/set records and `ON DELETE RESTRICT` for exercises still used in a
  programme. Foreign-key enforcement is on in both the runtime and test adapters.
- **No gamification.** No streaks, no month-grid calendar, no e1RM. Progress is
  volume, recovery trends, and the five concrete goals.
- **Strict export/import.** A Natti export is versioned and validated; imports
  replace all tables in one transaction (old data stays intact on failure).

## SDK 58 notes

- `expo-file-system` SDK 58 uses the new `File`/`Paths` API. Export/import writes
  JSON with `new File(Paths.cache, name)` and reads with `file.text()`. The legacy
  `writeAsStringAsync`/`documentDirectory` API is not used.
- `expo-sqlite` exposes `openDatabaseAsync`, `execAsync`, `runAsync`, `getAllAsync`,
  and `withTransactionAsync`; the adapter wraps these behind `DbAdapter`.
