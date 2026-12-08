# Project Engineering Standards

## 1. Core Principles (Priority Order)
1. **CORRECTNESS**: Edge cases, auth, validation first.
2. **SIMPLICITY**: 1 file > 2 files. No premature abstraction.
3. **MINIMAL DIFF**: Touch only what's needed.
4. **CONSISTENCY**: Match existing codebase patterns.

## 2. Interface-First Mandate
- Define Types/Interfaces BEFORE implementation.
- Create contract.md for complex boundaries.

## 3. Dependency Rule
- Ask before installing new packages.
- Prefer existing dependencies.

## 4. Response Style
- Be concise. Show plan before big changes.
- Always run tests after changes.

## 5. Security (Non-Negotiable)
- Never hardcode secrets. Use .env
- Validate all user input.
- Never run `rm -rf`, `git push --force`, or destructive commands without explicit approval.