# Eventina — Development Instructions

## Technology stack

- Frontend: Next.js, React, TypeScript
- Backend: Spring Boot, Java
- Database: PostgreSQL
- Infrastructure: Docker Compose

## Development rules

- Follow the existing project architecture.
- Reuse existing components and services whenever possible.
- Keep controllers, services, repositories and DTOs separated.
- Keep business logic in the backend service layer.
- Use TypeScript types instead of unnecessary `any` types.
- Validate data on the backend.
- Respect existing authentication and authorization rules.
- Preserve the existing visual identity.

## Restrictions

- Do not modify unrelated features.
- Do not delete existing functionality.
- Do not change dependencies without approval.
- Do not expose credentials or secrets.
- Do not delete database data or Docker volumes.
- Never commit, push, merge or reset Git branches without permission.

## Workflow

- Inspect relevant existing files before implementation.
- For complex features, propose a plan and wait for approval.
- Implement features in small, testable steps.
- Run relevant tests and builds.
- Report any failed or unavailable checks.
- Explain all modified files and important decisions.

## Code quality

- Prefer simple, readable and maintainable code.
- Avoid unnecessary abstractions.
- Explain new concepts because the developers are students learning the technology.
