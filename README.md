# Digital Library Management System

This application manages physical and digital books, standard and premium members, borrowing, overdue records, statistics, and browser persistence.

## What was fixed

Critical defects included undeclared globals, `var` declarations, assignment in conditionals, missing `super()` calls, unlimited book checkout, an infinite return queue, unbounded recursion, broken selectors, startup before the DOM, invalid script order, and non-JSON local storage. Major improvements replace manual searches with modern array methods, add validation and error handling, and separate UI, storage, utilities, and domain logic.

The ES-module architecture uses `src/library.js` for models and business rules, `src/storage.js` for safe JSON/localStorage boundaries, `src/ui.js` for browser interactions, and `src/utils.js` for pure utilities. The UI supports search, filtering, delegated book-detail clicks, borrowing, navigation, and live statistics.

## Run

Install dependencies with `npm install`, then run `npm test`. Run coverage with `npm run test:coverage`. The included suite has 18 tests for normal flows, inheritance, recursion, array operations, invalid values, JSON failures, and storage failures. Open `index.html` through a local web server for the module-based interface.

## Key API

`Book.checkOut(memberId)` checks availability and records a loan. `DigitalBook.download(memberId)` records a download. `borrowBook(memberId, isbn)` validates both records before changing state. `LibraryStats.updateStats()` returns totals and availability. `exportLibraryData()` and `importLibraryData()` provide validated persistence.

See `issues-analysis.txt` for the pre-fix issue summary. Capture the required running-app, console, tests, coverage, search, and statistics screenshots after running the commands above.
