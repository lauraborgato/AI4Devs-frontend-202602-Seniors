# Clean Code — Coding Rules

A practical, actionable ruleset derived from *Clean Code* (Robert C. Martin, 2008).
Use as a team coding standard, code-review checklist, or AI-agent instruction file.

> **How to read this:** rules are written in the imperative. **MUST** = non-negotiable; **SHOULD** = strong default; **AVOID** = do not do unless justified.

---

## 1. Names

- **MUST** use intention-revealing names — the name answers *why it exists, what it does, how it's used*.
- **MUST** use pronounceable, searchable names. Single-letter names are allowed only as local loop variables.
- **MUST** name classes as nouns or noun phrases, methods as verbs or verb phrases.
- **SHOULD** pick one word per concept (don't mix `fetch`, `retrieve`, `get` for the same idea).
- **SHOULD** use longer names for longer scopes; short names for short scopes.
- **AVOID** disinformation — don't call something `accountList` if it isn't a `List`.
- **AVOID** noise words: `Info`, `Data`, `Manager`, `Processor`, `a1`, `a2`.
- **AVOID** Hungarian notation, type prefixes, and member prefixes (`m_`, `_`).
- **AVOID** mental mapping — readers shouldn't need to translate names.
- **AVOID** puns and cute names. Clarity over humor.
- **AVOID** encoding the same word for two different purposes (no puns).

## 2. Functions

- **MUST** keep functions small. Then make them smaller.
- **MUST** make a function do one thing. One thing only. One level of abstraction.
- **MUST** order functions top-down: callers above callees (*Stepdown Rule*).
- **SHOULD** prefer 0–2 arguments. Three needs justification. Four+ needs a parameter object.
- **AVOID** flag/boolean arguments — they signal the function does more than one thing. Split it.
- **AVOID** output arguments — return a value instead.
- **MUST** apply Command-Query Separation: a function either *does* something or *answers* something, not both.
- **MUST** have no hidden side effects. The name describes everything the function does.
- **SHOULD** prefer exceptions to error codes. Extract `catch` bodies into named functions.
- **MUST** treat error handling as one thing — a function that handles errors does nothing else.
- **MUST NOT** repeat yourself (DRY).

## 3. Comments

- **MUST** prefer expressing intent in code over writing a comment.
- **MUST** delete commented-out code. Version control remembers.
- **GOOD comments**: legal headers, regex/format explanations, intent, warnings of consequences, TODOs (used sparingly), public-API docs.
- **BAD comments** — remove on sight:
  - Redundant comments that restate the code.
  - Misleading or outdated comments.
  - Mandated comments on every function/variable.
  - Journal/changelog comments at file top.
  - Position markers (`////////`).
  - Closing-brace comments.
  - Attributions and bylines.
- **MUST NOT** use a comment to compensate for unclear code. Rewrite the code instead.

## 4. Formatting

- **MUST** order a file like a newspaper: high-level concepts at the top, details below.
- **MUST** keep dependent functions vertically close, callers above callees.
- **MUST** declare variables close to their first use.
- **SHOULD** keep lines short — agree a team max (commonly 100–120 chars).
- **SHOULD** use blank lines between concepts; group related lines.
- **AVOID** artificial column alignment — it usually obscures intent.
- **MUST** follow team formatting rules consistently. Run a formatter; don't argue about style.

## 5. Objects and Data Structures

- **MUST** hide implementation. Don't expose private state via thoughtless getters/setters.
- **MUST** know the difference: *objects* expose behavior and hide data; *data structures* expose data and have no significant behavior.
- **AVOID** hybrids that are half-object, half-data-structure.
- **MUST** follow the Law of Demeter: a method calls only methods of its own class, its parameters, objects it creates, or its instance variables. **No train wrecks** (`a.getB().getC().doSomething()`).
- **SHOULD** use DTOs for raw data crossing boundaries.

## 6. Error Handling

- **MUST** use exceptions, not error codes, for error signaling.
- **MUST** write the `try/catch/finally` block first when designing risky code.
- **MUST** include context in exception messages: operation attempted, inputs, why it failed.
- **MUST** define exception classes by how the caller will handle them, not by where they are thrown.
- **MUST NOT** return `null`. Return an empty collection, an `Optional`/`Result`, or a Special Case object.
- **MUST NOT** pass `null` as an argument unless an API explicitly contracts for it.
- **SHOULD** wrap third-party libraries to control which exceptions propagate.

## 7. Boundaries

- **MUST** wrap third-party APIs behind your own interfaces.
- **SHOULD** write *learning tests* to explore unfamiliar libraries before depending on them.
- **MUST** keep boundary code (adapters, anti-corruption layers) in few, predictable places.

## 8. Tests

- **MUST** treat test code as first-class — keep it as clean as production code.
- **MUST** follow F.I.R.S.T.:
  - **Fast** — tests run quickly.
  - **Independent** — no test depends on another.
  - **Repeatable** — passes in any environment, any order.
  - **Self-validating** — pass/fail boolean, no manual checking of output.
  - **Timely** — written just before the production code that makes them pass.
- **SHOULD** assert one concept per test (one logical assertion, not necessarily one `assert` line).
- **SHOULD** use the *Build–Operate–Check* (Arrange–Act–Assert) structure.
- **MUST** test boundary conditions.
- **MUST NOT** skip trivial tests; they document intent.
- **MUST** treat an `@Ignore`d test as a question that needs answering, not as accepted debt.

## 9. Classes

- **MUST** keep classes small — measured in *responsibilities*, not lines.
- **MUST** apply the Single Responsibility Principle: one reason to change.
- **MUST** maximize cohesion. When fields and methods split into groups, split the class.
- **SHOULD** depend on abstractions, not concretions.
- **MUST** keep things private by default. Loosen only when justified.

## 10. Systems

- **MUST** separate construction from use. Wire dependencies in `main`/factories/DI containers, not inside business logic.
- **SHOULD** use Dependency Injection.
- **SHOULD** isolate cross-cutting concerns (logging, security, transactions) via aspects/middleware/decorators rather than scattering them.
- **AVOID** premature architecture. Defer decisions to the latest responsible moment.

## 11. Concurrency

- **MUST** keep concurrency code separate from non-concurrency code (SRP applies).
- **MUST** keep critical sections small.
- **MUST** limit the scope and visibility of shared data; prefer copies and immutability.
- **SHOULD** know the standard execution patterns (producer-consumer, readers-writers, dining philosophers) before inventing your own.
- **MUST** test concurrent code under stress: more threads than cores, varied platforms, instrumented to force interleavings.

## 12. Simple Design (Kent Beck's Four Rules, in priority order)

A design is "simple" if it:

1. **Passes all the tests.**
2. **Reveals intention.**
3. **Has no duplication.**
4. **Has the fewest classes and methods that satisfy the above.**

Apply in that order — passing tests beats elegance; clear intent beats minimalism.

---

## 13. General Heuristics (Smells to Avoid)

A condensed checklist for code review:

- **G5** — Duplication of any kind.
- **G6** — Code at the wrong level of abstraction.
- **G9** — Dead code: delete it.
- **G11** — Inconsistency: do similar things in similar ways.
- **G12** — Clutter: unused variables, empty constructors, useless comments.
- **G14** — Feature envy: a method that prefers another class's data.
- **G15** — Selector arguments (booleans, enums chosen by the caller to alter behavior).
- **G19** — Introduce explanatory variables instead of complex expressions.
- **G20** — Function names should say exactly what the function does.
- **G23** — Prefer polymorphism to repeated `if`/`switch` on type.
- **G25** — Replace magic numbers with named constants.
- **G28** — Encapsulate conditionals in functions.
- **G29** — Avoid negative conditionals when a positive form is available.
- **G31** — Make temporal couplings explicit (functions that *must* be called in order should pass results to each other).
- **G33** — Encapsulate boundary conditions in a single place.
- **G36** — Avoid transitive navigation (restate of Law of Demeter).

---

## 14. The Boy Scout Rule

> **Leave the code cleaner than you found it.**

Every commit should make the codebase slightly better. Refactor the file you touched, rename the unclear variable you read, delete the dead code you noticed.

---

## Code Review Checklist (one-page version)

- [ ] Names reveal intent; no encodings, no noise words.
- [ ] Functions are small, do one thing, ≤ 2 args, no side effects.
- [ ] No commented-out code; comments explain *why*, not *what*.
- [ ] No duplication.
- [ ] No magic numbers.
- [ ] Errors handled via exceptions with context; no `null` returned or passed.
- [ ] Classes have a single responsibility; private by default.
- [ ] Tests are present, fast, independent, and self-validating.
- [ ] Boundaries (third-party libs) are wrapped.
- [ ] Concurrency code is isolated and minimal in scope.
- [ ] The file is cleaner than before this change.
