# Sim Telemetry Web App

## Description

Sim Telemetry Web App is an Angular application for comparing sessions, setups or lap times on leaderboards.

This repository contains the web frontend. User handling, synchronization and any other backend logic is in a separate repository: https://gitlab.com/sim-telemetry/sim-telemetry-server

## Technology stack

- Angular and TypeScript
- Angular Material
- Jasmine and Karma for unit tests

## Prerequisites

Install the following before starting development:

- Node.js in a version supported by the project's Angular version
- pnpm
- Chrome or Chromium for Karma tests

## Development tips

### Getting started

Install dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm start
```

The Angular development server watches source files and reloads the application when they change. The terminal output shows the local URL used by the project.

### Building the application

Create a production build:

```bash
pnpm build
```

Angular writes the deployable output under `dist/`. Serve the generated files through a web server configured to fall back to `index.html` for client-side routes.

Create a continuously rebuilding development build when needed:

```bash
pnpm watch
```

### Running tests

The unit tests use Jasmine through the Karma test runner. Install dependencies before running them, and make sure Chrome or Chromium is available.

Run all tests in watch mode:

```bash
pnpm ng test
```

Run all tests once in headless Chrome, , which is more suitable for CI or a full local check:

```bash
pnpm ng test --watch=false --browsers=ChromeHeadless
```

Run one specification file:

```bash
pnpm ng test --include='src/app/path/to/example.spec.ts'
```

Generate a coverage report:

```bash
pnpm ng test --watch=false --browsers=ChromeHeadless --code-coverage
```

The HTML report is generated under `coverage/`.

## Recommended IDE setup

[Visual Studio Code](https://code.visualstudio.com/) with the [Angular Language Service](https://marketplace.visualstudio.com/items?itemName=Angular.ng-template) is recommended. Use the repository's formatting and editor settings.

