# Code0 guide – for the candidate (about 45 minutes)

The assessment requires you to **use Code0 yourself** and document 3–5 real activities.
This guide tells you exactly what to do. Do the activities, save screenshots, then fill section 10 of the README with what **actually** happened. Don't copy the "what to verify" text as if it were a result.

> You can delete this file before submitting, or keep it. It is fine either way.

---

## What is Code0?

**Code0 (CodeZero AI IDE)** is a VS Code extension made by **Frigga Labs**, the company assessing you. Its main parts:

| Part | What it does |
| --- | --- |
| **Chat** | Ask questions about your code. It searches files, symbols and references to answer. |
| **Agent team** | A lead agent ("Code-Zero") hands work to specialists: **PR Reviewer, Security Reviewer, Bug Hunter, Test Writer, Git Helper**. |
| **Code Graph / Functions** | Visual map of modules and dependencies, and can trace a request end to end. |
| **Plans & Tasks** | Splits a bigger request into steps you approve before they run. |
| **Modes** | Normal (you approve each edit as a diff), Auto, Planned. **Use Normal mode**, so you see and approve every change. |
| **Git Tree** | Visual Git client. |

It does **not** run the AI model itself. You connect a model provider. The easiest is a **free OpenRouter account** (no card needed).

---

## Setup (10 minutes)

1. Open VS Code → Extensions (`Ctrl+Shift+X`) → search **"CodeZero"** (publisher **Frigga Labs**, id `frigga.code0`) → **Install**.
   Or open <https://marketplace.visualstudio.com/items?itemName=frigga.code0> and click Install.
2. Click the CodeZero icon in the left Activity Bar.
3. `Ctrl+Shift+P` → **CodeZero: Sign In** → create a Frigga account → enter the email code → create or choose an organisation.
4. Connect a model: `Ctrl+Shift+P` → **CodeZero: Connect OpenRouter** (sign in to OpenRouter for free), or **CodeZero: Paste an OpenRouter Key** with a key from <https://openrouter.ai/keys>.
5. `File → Open Folder…` → open the **stockwise** project folder.
6. In the CodeZero Files view, press **+** (or `Ctrl+Shift+P` → **Code Zero: Add a Repository to Your Team's Graph**) and add this repo. Wait for indexing to finish (`Code Zero: Show Indexing Status`).
7. Make sure the mode is **Normal**.

Create a folder `docs/code0/` for your screenshots (`Win+Shift+S` to take one).

---

## The 5 activities

For each activity: **paste the prompt → screenshot the answer → check it yourself → note the result.**
If Code0 proposes a code change, read the diff before you accept it, then run the tests.

### Activity 1 – Understand the architecture (Chat / Functions)

**Prompt:**
> Trace what happens when the React app adds a product: start from the "Add product" button in client/src/pages/Products.jsx and follow the request through the Express route, middleware, controller and Mongoose model. List each file and function in order, and explain where validation happens.

**Check yourself:** open each file it names and confirm the order matches the code. Compare with section 4 of the README.
**Bonus:** this is also the best interview preparation you can do.

### Activity 2 – Security review (Security Reviewer agent)

**Prompt:**
> Use the Security Reviewer to review the server/ folder of this Express + MongoDB API. List concrete risks with file and line, and say which ones matter for a small internal inventory app.

**Check yourself:** for each finding, open the line and decide whether it is real. Expect points like: no authentication (already listed in Known limitations), no rate limiting, no security headers.
**Optional fix:** ask Code0 to *"add the helmet package for security headers to server/src/app.js"*. Accept the diff, then run `npm test`. Everything must still pass.

### Activity 3 – Write tests (Test Writer agent)

**Prompt:**
> Use the Test Writer to add Vitest unit tests for client/src/utils/format.js (formatCurrency and formatNumber), including zero, decimals, large Indian-format numbers like 244770, and invalid input like "abc" or undefined.

**Check yourself:** run `npm test --prefix client`. Do the tests pass? Do the expected values make sense (₹2,44,770.00 uses Indian grouping)? If a test is wrong, fix it and write down what you corrected. That is exactly the "independent verification" the company is looking for.

### Activity 4 – Find bugs (Bug Hunter agent)

**Prompt:**
> Use the Bug Hunter on client/src/pages/Products.jsx and server/src/controllers/productController.js. Look for race conditions, unhandled errors and edge cases. For each suspected bug give steps to reproduce it.

**Check yourself:** try to reproduce each reported bug in the running app (`npm run dev`). Note which were real and which were false alarms. False alarms are worth reporting honestly too.

### Activity 5 – Build a small feature (Planned mode)

**Prompt:**
> Add an "Export CSV" button to the Products page that downloads the currently filtered product list as a CSV file with columns: Name, SKU, Category, Quantity, Minimum stock, Price, Status. Do it in the frontend only. Show me the plan first.

**Check yourself:** approve the plan, review the diff, run the app, click the button, and open the CSV in Excel. Do the filters apply? Are commas inside names handled (put a comma in a product name to test)? Run `npm test`.

---

## Write it up (10 minutes)

Fill this into README section 10, one row per activity, in your own words:

| # | Activity | What I asked Code0 | How it helped | What I verified myself | Outcome |
| --- | --- | --- | --- | --- | --- |
| 1 | Architecture trace | (short version of your prompt) | (what it explained / saved you) | (files you opened, what matched or didn't) | (e.g. understood flow; found nothing wrong) |

Add 2–4 sentences for "Overall experience": what was useful, where it was wrong or slow, and what you corrected.
Link your screenshots, e.g. `![Code0 security review](docs/code0/security-review.png)`.

Then commit:

```bash
git add .
git commit -m "Document Code0 usage"
git push
```
