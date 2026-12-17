# StockWise – Inventory & Stock Management System

StockWise is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application that helps small businesses keep track of their inventory: what they have, what it is worth, and what needs to be restocked.

![Dashboard](docs/screenshots/dashboard.png)

---

## 1. The problem

Many small shops and offices still track stock in notebooks or spreadsheets. They usually find out an item has run out only when a customer asks for it. They also can't easily see how much money is tied up in stock, or which items are running low.

**StockWise solves this by:**

- keeping every product, its quantity and price in one database
- flagging each product as **In Stock**, **Low Stock** or **Out of Stock**, based on a minimum stock level the user sets per product
- showing a dashboard with totals, total inventory value, and a "needs restocking" list

## 2. Features

| Feature | Description |
| --- | --- |
| **Dashboard** | Total products, units in stock, total inventory value (₹), low-stock and out-of-stock counts. Cards link to filtered views. |
| **Charts** | **Stock health** (one bar split into in / low / out of stock), **Inventory value by category** (bar chart) and **Stock vs minimum level** (bars with a marker at each product's minimum). Every chart has hover tooltips, a legend and a **Chart / Table** switch. |
| **Add product** | Form with client-side **and** server-side validation. Field-level error messages. |
| **View products** | Inventory table with SKU, supplier, quantity, minimum stock, unit price, stock value and status badge. |
| **Edit product** | Pre-filled form; only changed data is sent. Duplicate SKUs are rejected. |
| **Delete product** | Asks for confirmation before deleting. |
| **Quick stock adjust** | `−` / `+` buttons update quantity atomically on the server; quantity can never go below 0. |
| **Search** | By product name or SKU, case-insensitive, debounced (300 ms). |
| **Filters & sorting** | By category, by stock status, and sort by name / quantity / price / newest. Filters live in the URL, so they survive a refresh and can be linked. |
| **Export CSV** | Downloads the products currently shown (search and filters apply) as a file that opens in Excel. |
| **Low-stock alerts** | `quantity <= minimumStock` → Low Stock; `quantity <= 0` → Out of Stock. |
| **Feedback** | Loading spinners, empty states, error states with "Try again", and toast notifications. |

## 3. Technologies used

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend | **React 19** + **Vite** | Component-based UI, fast dev server |
| Routing | React Router 7 | Dashboard / Products pages, URL query filters |
| HTTP client | Axios | Interceptor turns every API error into one consistent shape |
| Backend | **Node.js** + **Express 5** | REST API; Express 5 forwards async errors to the error middleware automatically |
| Database | **MongoDB** (Atlas) + **Mongoose 9** | Schema validation, unique index on SKU, aggregation for dashboard stats |
| Testing | Node test runner + Supertest + mongodb-memory-server (API); Vitest (frontend) | Tests run against a real, throwaway MongoDB |
| Styling | Plain CSS with CSS variables | No UI library, so every style is easy to explain |
| Charts | Hand-built with React + CSS (no chart library) | Small bundle, and every part can be explained line by line |

## 4. Architecture

```mermaid
flowchart LR
    U[User / Browser] --> R[React app<br/>pages + components]
    R -->|Axios: /api/...| S[services/productService.js]
    S -->|HTTP JSON| E[Express app]
    subgraph Backend [Node.js + Express]
      E --> RT[routes/productRoutes.js]
      RT --> V[middleware/validateProduct.js]
      V --> C[controllers/productController.js]
      C --> M[models/Product.js<br/>Mongoose schema]
      C -.errors.-> EH[middleware/errorMiddleware.js]
    end
    M --> DB[(MongoDB Atlas)]
```

### How one request flows (example: adding a product)

1. The user fills the **ProductForm** and clicks *Add product*.
2. `validateProductForm()` checks the fields in the browser. If anything is wrong, errors are shown and **no request is sent**.
3. `productService.createProduct()` sends `POST /api/products` with a JSON body.
4. Express matches the route in `productRoutes.js`.
5. `validateProduct()` middleware checks the body again on the server, removes unknown fields (e.g. `_id`, `status`) and returns `400` with field errors if invalid.
6. `productController.createProduct()` calls `Product.create()`. Mongoose applies schema rules (SKU format, min values, whole numbers) and MongoDB enforces the unique SKU index.
7. On success the API returns `201` with the saved product. On any error, `errorMiddleware.js` returns a consistent `{ success: false, message, errors }` response: `400` for validation, `409` for duplicate SKU, `404` when not found, `500` for unexpected errors.
8. React shows a toast, closes the modal and reloads the list.

### Folder structure

```
stockwise/
├── client/                      # React frontend (Vite)
│   └── src/
│       ├── components/          # Reusable UI: ProductForm, ProductTable, Modal, Toast, StatCard…
│       │   └── charts/          # Dashboard charts, ChartCard frame, useTooltip hook
│       ├── pages/               # Screens: Dashboard, Products, NotFound
│       ├── services/            # api.js (Axios instance) + productService.js (all API calls)
│       ├── hooks/               # useDebounce
│       ├── utils/               # validation, formatting (+ unit tests)
│       ├── App.jsx              # Routes
│       └── main.jsx             # Entry point
├── server/                      # Express backend
│   ├── src/
│   │   ├── config/db.js         # MongoDB connection
│   │   ├── models/Product.js    # Mongoose schema + derived "status"
│   │   ├── routes/              # URL → controller mapping
│   │   ├── controllers/         # Business logic
│   │   ├── middleware/          # Request validation, 404 + error handler
│   │   ├── utils/ApiError.js    # Error class carrying an HTTP status
│   │   ├── app.js               # Builds the Express app (used by tests)
│   │   └── server.js            # Connects DB and starts listening
│   ├── scripts/                 # seed.js + sample data
│   └── tests/                   # API tests
├── docs/                        # App screenshots + Code0 session screenshots
└── package.json                 # Root scripts to run both apps together
```

### REST API

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/health` | Server + database status | 200 | |
| GET | `/products` | List products. Query: `search`, `category`, `status` (`in-stock`/`low-stock`/`out-of-stock`), `sort` (`name`, `-quantity`, …) | 200 | 400 bad status/sort |
| GET | `/products/stats` | Dashboard numbers, status counts, per-category totals, restock list, and the 8 products with the lowest quantity ÷ minimum (`stockLevels`) for the chart | 200 | |
| GET | `/products/categories` | Distinct category names | 200 | |
| GET | `/products/:id` | One product | 200 | 400 invalid id, 404 |
| POST | `/products` | Create a product | 201 | 400 validation, 409 duplicate SKU |
| PUT | `/products/:id` | Update the fields sent | 200 | 400, 404, 409 |
| PATCH | `/products/:id/stock` | Body `{ "change": 5 }` or `{ "change": -2 }` | 200 | 400 not enough stock / invalid, 404 |
| DELETE | `/products/:id` | Delete a product | 200 | 400, 404 |

Example error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": { "quantity": "quantity must be a number greater than or equal to 0" }
}
```

### Data model (`Product`)

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required, 2–100 chars |
| `sku` | String | required, **unique**, stored uppercase, 3–20 of `A-Z 0-9 -` |
| `category` | String | required, ≤ 50 chars |
| `quantity` | Number | required, whole number, ≥ 0 |
| `price` | Number | required, ≥ 0 |
| `minimumStock` | Number | whole number, ≥ 0, default 5 |
| `supplier`, `description` | String | optional, ≤ 100 / 500 chars |
| `status` | *virtual* | computed on read from quantity and minimumStock, never stored |
| `createdAt`, `updatedAt` | Date | automatic timestamps |

## 5. Installation and running

### Prerequisites

- **Node.js 20+** and npm
- A free **MongoDB Atlas** account (or a local MongoDB server)
- Git

### Step 1 – Get the code

```bash
git clone https://github.com/deosofall/stockwise.git
cd stockwise
npm run install:all
```

### Step 2 – Create the database (MongoDB Atlas)

1. Sign in at <https://cloud.mongodb.com> and create a free **M0** cluster.
2. **Database Access** → add a database user with a password.
3. **Network Access** → add your IP address (or `0.0.0.0/0` for testing only).
4. **Connect → Drivers** → copy the connection string. Put `/stockwise` before the `?` so the data goes into a database named `stockwise`, e.g.
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/stockwise?retryWrites=true&w=majority`

### Step 3 – Configure the backend

```bash
cp server/.env.example server/.env      # Windows PowerShell: Copy-Item server/.env.example server/.env
```

Edit `server/.env`:

```env
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/stockwise?retryWrites=true&w=majority
PORT=5000
CLIENT_URL=http://localhost:5173
```

> `.env` is in `.gitignore`, so your password is never committed.
>
> If your password contains symbols such as `@`, `:`, `/` or `#`, they must be [percent-encoded](https://www.mongodb.com/docs/manual/reference/connection-string/) (for example `@` becomes `%40`). A password with only letters and numbers avoids this.

### Step 4 – (Optional) Load sample data

```bash
npm run seed
```

This replaces all products with 12 sample products.

### Step 5 – Run

```bash
npm run dev
```

This starts both apps:

- Frontend: <http://localhost:5173>
- API: <http://localhost:5000/api/health>

> **No database yet?** If `MONGO_URI` is left empty, the server starts a temporary in-memory MongoDB with sample data. The first run downloads a MongoDB binary (close to 900 MB on Windows). Data is lost when the server stops, so use Atlas for real use.

### All scripts (run from the root folder)

| Command | What it does |
| --- | --- |
| `npm run install:all` | Install root, server and client dependencies |
| `npm run dev` | Run API and frontend together |
| `npm run server` / `npm run client` | Run only one of them |
| `npm run seed` | Load sample products into the database in `MONGO_URI` |
| `npm test` | Run backend and frontend tests |
| `npm run build` | Production build of the frontend into `client/dist` |

## 6. Screenshots

| Dashboard | Products |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Products](docs/screenshots/products.png) |

| Form validation | Low-stock filter (from the dashboard card) |
| --- | --- |
| ![Form validation](docs/screenshots/form-validation.jpg) | ![Low stock filter](docs/screenshots/low-stock-filter.png) |

## 7. Testing

### Automated tests

```bash
npm test
```

**Backend – 30 tests** (`server/tests/products.test.js`). They start the real Express app against a throwaway in-memory MongoDB and cover:

- creating a product and checking it is really saved in MongoDB
- missing fields, negative numbers, numbers sent as strings, decimal quantities, bad SKU format
- duplicate SKU on create **and** on update (`409`)
- malformed JSON (`400`), invalid id (`400`), missing product (`404`), unknown route (`404`)
- search by name/SKU, regex characters treated as plain text, category / status filters, sorting, invalid query values
- dashboard stats (totals, value, low/out counts, per-category) including an empty database
- partial updates, stock add/remove, refusing to remove more stock than exists
- delete, and deleting twice

**Frontend – 28 tests** (`client/src/utils/*.test.js`):

- form validation and payload conversion (7)
- number and currency formatting (15)
- CSV export: escaping, formula protection, columns and empty lists (6)

### Manual end-to-end testing

Tested in the browser with the frontend and API running together:

| Workflow | Result |
| --- | --- |
| Dashboard loads stats from the API | ✅ |
| Charts show correct values; hover tooltips appear; Chart / Table switch shows the same numbers as a table | ✅ |
| Dashboard on a 375px-wide phone screen: no sideways scrolling; long product names are shortened with "…" and shown in full in the tooltip | ✅ |
| Clicking the "Low stock" card opens the Products page filtered to low stock | ✅ |
| Submitting an empty Add form shows an error on every required field and sends no request | ✅ |
| Adding a product whose SKU already exists shows the server's error on the SKU field | ✅ |
| Adding a valid product (qty 3, min 5) shows it as **Low Stock** with a success toast | ✅ |
| `+` three times → quantity 6, status changes to **In Stock** | ✅ |
| Search "speak" finds "Bluetooth Speaker"; URL updates to `?search=speak` | ✅ |
| Edit with a negative price is blocked; editing price to 1999 updates price and stock value | ✅ |
| Delete asks for confirmation, then removes the product | ✅ |
| Export CSV contains only the filtered products; commas and quotes in names are kept in one cell; the button is disabled when there are no results | ✅ |
| Backend stopped → page shows "Cannot reach the server" with a Try again button | ✅ |

### Bugs found and fixed during testing

| Bug | Cause | Fix |
| --- | --- | --- |
| All API tests failed with *"Missing required sub-document 'driver'"* | Jest runs tests in a separate VM context. The MongoDB driver's handshake builds a `Map` that the BSON serializer doesn't recognise across that boundary, so an empty handshake was sent. | Switched the backend tests to Node's built-in test runner (`node --test`), which doesn't use a VM sandbox. |
| With the backend down, the UI said *"Request failed (502)"* | The Vite dev proxy answers 502 when the API is unreachable, so the error looked like a server reply. | The Axios interceptor treats 502/503/504 with no API message as a connection problem. |
| Stock buttons on a product deleted elsewhere kept failing with 404 | The list on screen was stale. | On a 404 the list reloads automatically. |
| Duplicate-SKU message read *"A product with this sku already exists"* | Raw field name used in the message. | Error handler maps field names to labels ("SKU"). |
| The new Export CSV button pushed "Add product" into the middle of the page | The page header spreads its items apart, and the new button was a third item. | Grouped both buttons in one container. |
| A product name such as `=1+1` would run as a formula when the CSV is opened in Excel | Text was exported as typed. | Such text now gets a leading apostrophe, so Excel treats it as text. |
| Seeding failed with *"querySrv ENOTFOUND"* | Symbols such as `@` in a database password split the connection string in the wrong place. | Documented percent-encoding in the setup steps. |
| Dashboard showed *"1 products · 31 units"* | No singular form. | Added singular/plural handling. |
| In "Stock vs minimum level", the number at the end of a bar overlapped the minimum marker | Both were drawn on the same line. | Moved the numbers into their own column (`in stock / minimum`). |
| The first status colours (muted green / brown / dark red) were hard to tell apart for colour-blind users | Low-stock and out-of-stock colours were too similar under deuteranopia. | Picked new status colours that pass a colour-vision-deficiency check; every colour also has a text label. |
| The modal's Escape-key listener was re-attached on every render | Parent passes a new `onClose` function each render. | Store the latest `onClose` in a ref so the effect runs once. |

## 8. Validation and error handling

- **Two validation layers.** The client gives instant feedback. The server never trusts the client: middleware checks types and required fields, and the Mongoose schema enforces formats and ranges.
- **Only allowed fields are saved.** The request body is reduced to known fields, so a client can't set `_id`, `createdAt` or `status`.
- **Atomic stock changes.** `PATCH /stock` uses `$inc` with a filter `quantity >= amount`, so two clicks at the same time can't push stock below zero.
- **Safe search.** User search text is escaped before being used in a regular expression.
- **One error format.** Every error goes through `errorMiddleware.js` and comes back as `{ success: false, message, errors? }` with the right status code. In production, 500 errors hide internal details.
- **Frontend states.** Every page has loading, empty and error states. Buttons are disabled while saving to stop double submissions. Out-of-order search responses are ignored.

## 9. Known limitations

- **No authentication.** Anyone who can open the app can change the data. Adding users with JWT login is the next step.
- **No stock history.** Quantity changes aren't logged (who changed what, and when).
- **No pagination.** All matching products load at once. Fine for hundreds of products; thousands would need server-side pagination.
- **Single currency (INR)** and a single warehouse/location.
- **Last write wins.** If two people edit the same product at once, the later save overwrites the earlier one (stock `+/−` is safe because it is atomic).
- **No end-to-end UI test suite.** UI workflows were tested manually (see above). Automating them with Playwright would be a good addition.
- **In-memory dev mode resets** whenever the server restarts. It is only for trying the app without Atlas.

## 10. Code0 usage experience

Code0 (CodeZero by Frigga Labs) is an AI engineering extension for VS Code. I used its **Chat** with the **Code-Zero** agent and a free model through **OpenRouter**, and ran three development activities on this repository. The screenshots are from that session.

**Other AI assistance:** much of the base application was built with Claude Code before these activities. Claude Code also helped run the checks listed under "Verification" and write the follow-up fixes.

### Activity 1 – Unit tests for the formatting functions

**Prompt:** *"Add Vitest unit tests for client/src/utils/format.js in a new file client/src/utils/format.test.js. Cover formatCurrency, formatNumber and formatCompactCurrency with zero, decimals, 244770 and invalid input such as "abc" and undefined. Do not change format.js."*

- **How Code0 helped:** it read the existing code, checked what Node really outputs for Indian number formatting, and wrote 15 tests.
- **Verification:**
  - All 15 new tests pass, and `format.js` was not changed.
  - Code0 also said that the server test suite was failing. Re-running it showed all 30 server tests passing, so that statement was wrong.
  - Three tests were named "formats whole numbers" but used `1234.567`, which is a decimal.
- **Outcome:** tests kept, with the three misleading names corrected.

![Code0 summary of the unit tests](docs/code0/1-unit-tests.jpg)

### Activity 2 – Export CSV feature

**Prompt:** *"Add an "Export CSV" button next to "Add product" on client/src/pages/Products.jsx. It should download the currently shown (filtered) products with the columns Name, SKU, Category, Quantity, Minimum stock, Price and Status. Put the CSV logic in client/src/utils/exportCsv.js, escape commas and quotes correctly, and add no new packages."*

- **How Code0 helped:** it wrote the CSV code, added the button and its notification, then ran the build and the tests. Several of its edits to `Products.jsx` failed to apply, so it rewrote the file. The Git diff confirmed that only the export code had been added.
- **Verification:**
  - With the Furniture filter on, the file contained only Furniture products.
  - A product named `Cable, USB "C" 1m` stayed in one correctly escaped cell.
  - The new button pushed **Add product** into the middle of the page.
  - A product name starting with `=` would have run as a formula in Excel.
- **Outcome:** feature kept, with these fixes added: both buttons grouped on the right, formula protection, correct display of characters like ₹ in Excel, the button disabled when there is nothing to export, and 6 new tests.

![Code0 summary of the Export CSV change](docs/code0/2-export-csv.jpg)

| As generated by Code0 | After the fix |
| --- | --- |
| ![Add product button in the middle of the page](docs/code0/export-button-before.jpg) | ![Both buttons grouped on the right](docs/code0/export-button-after.jpg) |

### Activity 3 – Bug review of the new code

**Prompt:** *"Review client/src/utils/exportCsv.js and client/src/pages/Products.jsx for bugs and edge cases. List each problem with the file, the line and steps to reproduce it. Do not change any code yet."*

- **How Code0 helped:** the first attempt returned no answer. The second listed six possible problems with steps to reproduce, which made them quick to check.
- **Verification:** each one was checked against the code or the running app:

| Code0's report | Result |
| --- | --- |
| Double quotes may not be escaped properly | **False alarm.** `John "Doe" Smith` is exported correctly, and a test now covers it. |
| `buildCsv(null)` throws an error | **True, but cannot happen in the app.** The page always passes a list. |
| "Clear filters" may leave the search text in the URL | **Harmless.** It stays for about 0.3 seconds, then clears itself. |
| Confusing comment in the category dropdown code | **False alarm.** There is no such comment. |
| Loader and empty message could appear together | **False alarm.** The code can only show one of them at a time. |
| Export button placement is inconsistent | **Real.** Fixed, as shown in activity 2. |

- **Outcome:** one real problem fixed. The review did not mention the Excel formula risk, which was found separately.

![Code0 bug review, first part](docs/code0/3-bug-review.jpg)

![Code0 bug review, summary](docs/code0/3-bug-review-summary.jpg)

### Overall experience

- **Worked well:** Code0 explored the project by itself, followed its existing style, and produced a working feature and useful tests from short prompts.
- **Needed care:** it made one wrong claim about the tests, missed a layout problem, and three of its six bug reports were false alarms.
- **Lesson:** its output is a good first draft, but every claim needs to be checked by running the code.

---

## License

MIT
