## Project
Smart Campus room availability checker; one room, fictional data.

## Constraints
- Preserve AC1-AC6 behavior.
- Strictly no backend, no login, and no database integration.
- No permanent booking creation saving.

## Engineering rules
- Prefer pure functions and minimal changes.
- Use at most 2 justified design patterns. 
- Skip Strategy if there is only one booking policy; a simple function is better.
- Skip Adapter if there is only one consistent data format.
- Do not mutate booking fixtures.
- Keep responsive desktop/mobile UI feedback intact.

## Verification
- Run existing tests and add focused regression tests.
- Report changed files, rationale, and test evidence.
