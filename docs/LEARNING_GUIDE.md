# Learning guide

This guide assumes you know basic Java or Python (variables, loops, methods, classes) and have not built a website before. Read it alongside the code. Each section points to real files.

## 1. What happens when someone visits the site

1. A browser requests `https://yoursite.com/compare?amount=1000`.
2. Vercel's server runs Next.js, which finds `src/app/compare/page.tsx`, runs it, and sends back HTML plus some JavaScript.
3. The browser shows the HTML immediately. Then the JavaScript "wakes up" the interactive parts (this is called *hydration*).
4. The comparison tool calls `/api/quotes?amount=1000`, gets JSON back, and draws the table.

The **frontend** is everything that runs in the browser (steps 3 to 4). The **backend** is everything that runs on the server (step 2 and the `/api/quotes` code).

## 2. TypeScript in 5 minutes (for Java and Python people)

TypeScript is JavaScript plus types. Compared with Java:

| Java | TypeScript |
| --- | --- |
| `int x = 5;` | `const x: number = 5;` (or just `const x = 5;`, the type is inferred) |
| `String s` | `s: string` |
| `List<Integer>` | `number[]` |
| `public int add(int a, int b) { ... }` | `function add(a: number, b: number): number { ... }` |
| `interface Shape { double area(); }` | `interface Shape { area(): number }` |
| class with only fields | `interface Point { x: number; y: number }` |
| `null` | `null` and `undefined` (both mean "nothing") |

Things that will look new:

- `const` is a variable you will not reassign; `let` is one you will. Avoid `var`.
- **Arrow functions**: `(a, b) => a + b` is a short way to write a function, like a Python `lambda`.
- **Union types**: `type SortKey = "inr" | "fee" | "speed"` means the value must be exactly one of those strings. See `src/lib/types.ts`.
- **Objects** are written with braces, like a Python dict: `{ name: "Wise", rate: 88 }`.
- **Spread**: `{ ...quote, rank: 1 }` copies every field of `quote` and sets `rank`. `[...list]` copies an array.
- **Array methods** replace most loops: `list.filter(q => q.available)` keeps matching items, `list.map(q => q.inrReceived)` transforms each item, `list.find(...)` returns the first match.
- **`async` / `await`**: some operations (like a network request) take time. `await fetch(url)` pauses that function until the answer arrives, without freezing the page.
- `import { x } from "@/lib/calc"` loads `x` from `src/lib/calc.ts`. `@/` is a shortcut for `src/`, set in `tsconfig.json`.

## 3. React concepts

### Components

A **component** is a function that returns what a piece of the page should look like. The HTML-like syntax inside is called **JSX**.

```tsx
function Greeting() {
  return <h1>Hello</h1>;
}
```

You use a component like an HTML tag: `<Greeting />`. Component names start with a capital letter. A page is built by nesting components: `ComparisonTool` contains `AmountForm`, `SortControls`, `ResultsTable` and others.

JSX differences from HTML: `className` instead of `class`, `htmlFor` instead of `for`, and `{curly braces}` to insert TypeScript values: `<p>{formatUsd(amount)}</p>`.

### Props

**Props** are a component's inputs, like method parameters. See `src/components/compare/SortControls.tsx`:

```tsx
interface SortControlsProps {
  value: SortKey;
  onChange: (value: SortKey) => void;
}
export function SortControls({ value, onChange }: SortControlsProps) { ... }
```

The parent passes them: `<SortControls value={sortBy} onChange={handleSortChange} />`. A component must never change its own props.

### State

**State** is data a component remembers that can change over time, like a field on an object. In `ComparisonTool.tsx`:

```tsx
const [sortBy, setSortBy] = useState<SortKey>("inr");
```

- `sortBy` is the current value (starts as `"inr"`).
- `setSortBy("fee")` changes it, and React **re-runs the component function and updates the screen** automatically.
- You never change the page directly. You change state and React redraws.

### Data flows down, events flow up

`ComparisonTool` owns the state. It passes values **down** to children as props, and passes functions down too. When a child needs to change something (the user clicked a sort button), it calls the function it was given, which sends the event **up** to the parent, which updates its state. This one-way flow makes bugs easier to trace: to find why something shows a value, look at who owns that state.

### Hooks you will see

- `useState`: remember a value (above).
- `useEffect(() => { ... }, [])`: run code after the component appears. With an empty list `[]` it runs once. We use it to load the first comparison.
- `useMemo(() => compute(), [a, b])`: cache a computed value and recompute only when `a` or `b` changes. We use it for sorting.
- `useCallback`: the same idea as `useMemo`, but for functions.

### Server components vs client components

Files without `"use client"` run only on the server and cannot use state or hooks. Files with `"use client"` at the top also run in the browser. Rule of thumb: start without it, and add it only when the component must react to the user.

## 4. Routing

The folder structure under `src/app` is the URL structure:

```
src/app/page.tsx              ->  /
src/app/about/page.tsx        ->  /about
src/app/api/quotes/route.ts   ->  /api/quotes
```

`layout.tsx` wraps all pages. `<Link href="/about">` moves between pages without reloading the whole site. The `?amount=1000` part of a URL is the **query string**; the compare page reads it from `searchParams`.

## 5. How the frontend and backend communicate

They talk over **HTTP**, the same protocol your browser uses to load any page.

- The browser sends a **request**: a method (GET to read, POST to send data), a URL, and sometimes a body.
- The server sends a **response**: a status code (200 OK, 400 bad input, 500 server error) and a body, here in **JSON** (text that looks like JavaScript objects).

The comparison request, in `ComparisonTool.tsx`:

```tsx
const response = await fetch(`/api/quotes?amount=1000`);
const json = await response.json();
```

The server side, in `src/app/api/quotes/route.ts`:

```tsx
export async function GET(request: Request) {
  // read ?amount=, validate, calculate
  return NextResponse.json(comparison);
}
```

The feedback form does the same with POST and a JSON body (`FeedbackForm.tsx` and `src/app/api/feedback/route.ts`).

**Why validate twice?** The browser check gives instant messages. The server check is the real protection, because anyone can send requests to `/api/quotes` directly, without using our page.

## 6. Tailwind CSS

Instead of writing CSS files, you add small utility classes:

```tsx
<button className="rounded-lg bg-navy-900 px-6 py-3 text-white hover:bg-navy-800">
```

- `px-6 py-3`: horizontal and vertical padding.
- `bg-navy-900`, `text-white`: colours. Navy colours are defined in `src/app/globals.css`; emerald is built in.
- `rounded-lg`: rounded corners.
- `hover:bg-navy-800`: a different background on hover.
- `md:grid-cols-3`: applies from medium screens (768px) up. Without a prefix, a class applies to all sizes, so styles are written phone-first.

The Tailwind documentation (tailwindcss.com/docs) has a search box; search any class name to see what it does.

## 7. Tour of the code, in reading order

1. `src/lib/types.ts`: the data shapes. Everything else uses these.
2. `src/lib/calc.ts`: the formulas. Read alongside `docs/METHODOLOGY.md`.
3. `tests/calc.test.ts`: tests show exactly what each function should do.
4. `src/lib/pricing/`: the interface and the demo source.
5. `src/lib/compare.ts`: puts the math together.
6. `src/app/api/quotes/route.ts`: the backend endpoint.
7. `src/components/compare/ComparisonTool.tsx`: the frontend that calls it.
8. The other components and pages.

## 8. Testing

A **unit test** runs one small piece of code with known input and checks the output. Our tests are in `tests/` and use Vitest:

```ts
it("combines flat and percentage fees", () => {
  expect(calculateFee([{ upToUsd: Infinity, flatFeeUsd: 1.5, percentFee: 0.55 }], 1000)).toBe(7);
});
```

- `npm test` runs all tests once. `npm run test:watch` re-runs them on every save.
- A failing test shows what it expected and what it got. Read that first.
- **Try this:** change Wise's `exchangeRate` in `src/lib/pricing/demoData.ts` from `88.0` to `87.9` and run `npm test`. Tests in `compare.test.ts` fail, showing exactly which numbers changed. Change it back.
- When you add a formula, write the test first with a value you worked out by hand on paper. If the code disagrees with your hand calculation, one of them is wrong; find out which.

## 9. Debugging

| Problem | Where to look |
| --- | --- |
| Page shows an error or is blank | The terminal running `npm run dev` (server errors) and the browser console (F12, then the Console tab) for browser errors. |
| Comparison does not load | Browser DevTools (F12), **Network** tab. Click the `quotes?amount=...` request to see its status code and response. |
| Wrong number | Open `/api/quotes?amount=1000` directly to see the raw JSON. If the JSON is wrong, the bug is in `src/lib`; if the JSON is right but the screen is wrong, the bug is in a component. Then write a test reproducing the wrong number. |
| TypeScript error | `npm run typecheck` lists every error with file and line. Read the first one first; later ones are often caused by it. |
| Not sure what a value is | Add `console.log("label", value)`. In server code it prints in the terminal, in client code in the browser console. Remove it when done. |
| Works locally but not on Vercel | Run `npm run build` locally; it does what Vercel does. Check Vercel's deployment and runtime logs. |

## 10. Git basics

Git records snapshots ("commits") of the project so you can see history and undo mistakes.

```powershell
git status                      # what changed since the last commit
git diff                        # the exact line changes
git add .                       # choose all changes for the next commit
git commit -m "Describe why"    # save the snapshot
git log --oneline               # list of commits
```

Commit small, working steps with messages that say *why*. Run the tests before committing.

## 11. Exercises to make the code yours

1. Rewrite the About page (`src/app/about/page.tsx`) in your own words.
2. Add a fourth sort option, "Lowest total cost". It should produce the same order as "Most INR received". Write a test that proves it, then explain why in a code comment (hint: see formula 5 in the methodology).
3. Add a seventh provider. Follow the checklist in section 12 below; the tests will tell you which expected numbers changed.
4. Show the total cost column in `ResultsTable.tsx`. The value already exists as `quote.totalCostUsd`.
5. Write a test for `formatInr` in `src/lib/format.ts` that checks Indian digit grouping (1,23,456.00).

## 12. Checklist: adding a provider

This is how ICICI Money2India was added. Do the same for the next one.

1. **`src/lib/types.ts`**: add the new id to `ProviderId`, for example `| "new-provider"`. TypeScript will now flag every place that must know about it (try `npm run typecheck`).
2. **`src/lib/providers.ts`**: add an entry with `name`, `category` (`"bank"` or `"money-transfer-service"`) and `officialUrl`. Open the URL yourself and make sure it is the provider's own official site. Note where a URL redirects to.
3. **`src/lib/pricing/demoData.ts`**: add a `standard` offer, and a `promo` offer only if you want to test promotions. These are demo numbers: never copy a provider's real rate into the demo file and present it as real. Real numbers go through a verified source (see `DATA_SOURCING_PLAN.md`).
4. **Work out the new expected results by hand** (fee, amount converted, INR received) for $1,000 and any other amount the tests use.
5. **`tests/compare.test.ts`**: update the ranking list and counts, and add a test for anything new about this provider (its limit, its promo, its category).
6. **Text that names providers**: `README.md` and the `description` in `src/app/compare/page.tsx`. The home page and methodology list are generated from `PROVIDER_LIST`, so they update themselves.
7. Run `npm test`, `npm run typecheck` and `npm run build`, look at `/compare` in the browser, then commit.
