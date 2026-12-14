# Inventa — AI inventory & EU AI Act readiness

**Free, open-source tool to find out which AI your company uses, which of it falls under the EU AI Act, and what you still have to do about it.** It runs entirely in the browser: no server, no sign-up, no data leaves your machine.

[Versión en español](README.es.md)

## The problem

Companies are adopting AI much faster than they can govern it. The latest research from the Big Four points to the same gap:

| Source | Finding |
|---|---|
| KPMG & University of Melbourne, *Trust in AI* 2025 (48,000 people, 47 countries) | Almost half of employees admit using AI in ways that break company policy. Only 40% say their workplace has guidance on generative AI. |
| KPMG, *Shadow AI is already here* (2025) | Employees turn to unsanctioned AI tools because they are faster and less restrictive than the official ones. |
| Deloitte, *State of AI in the Enterprise* (2026) | Only 21% of companies planning to deploy AI agents have a mature model to govern them. |
| EY, *AI Governance, Risks & Compliance Survey* (2025) | 80% of organisations know the EU AI Act; only 28% say they are fully compliant. |
| PwC Luxembourg, *(Gen)AI and data use* (2025) | Building an inventory of AI systems and their risks is a "no-regret" first step. |

Meanwhile, the EU AI Act is already in force: prohibited practices and the AI literacy duty since February 2025, transparency duties from August 2026, and high-risk obligations by December 2027 at the latest.

You cannot govern what you cannot see. The first step, an inventory, is still done in spreadsheets, and the AI governance platforms that do it properly are paid products for large enterprises. Inventa covers that first step for free.

## What it does

- **AI inventory.** Record every AI system: vendor, department, owner, purpose, data it processes, level of autonomy, human review and contract status. Mark shadow AI explicitly.
- **Guided EU AI Act screening.** A checklist based on Art. 5 (prohibited practices), Annex I, Annex III (high-risk use cases), the Art. 6(3) exception and Art. 50 (transparency) classifies each system as *Prohibited*, *High-risk*, *Transparency* or *Minimal*.
- **Obligations checklist.** Each system gets its own list of duties, with article references and deadlines, depending on the classification and on your role (provider or deployer). Ticking them gives a readiness score.
- **Governance warnings.** Flags issues the AI Act does not cover on its own: shadow AI, no owner, agents acting with no human review, personal data with a vendor and no data processing agreement, vendors that may train on your data, and reviews older than 12 months.
- **Change history (audit trail).** Each system records its model and version. Every change that can affect its classification or accountability (risk tier, model, vendor, autonomy, human review, data, role, status, review date) is logged automatically with its date, so the report works as evidence for an audit, not just a snapshot.
- **Dashboard.** Risk tiers, systems by department, AI Act deadlines with countdown, and a ranked list of priority actions.
- **Report.** A print-ready report you can save as PDF for management or the audit committee.
- **Export and import.** JSON backup and CSV for Excel.
- **English and Spanish**, light and dark mode.

## Try it

Open `index.html` in any modern browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then go to http://localhost:8080 and click **Explore with sample data**.

### Publish it free with GitHub Pages

1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Your copy will be live at `https://<your-user>.github.io/<repo>/`.

## How the classification works

1. Any Art. 5 practice → **Prohibited**.
2. Safety component of a product covered by Annex I legislation → **High-risk** (Annex I deadline).
3. Annex III use case → **High-risk**, unless one of the Art. 6(3) conditions applies *and* the system does not profile people.
4. Art. 50 duties (chatbots, synthetic content, deepfakes, emotion recognition) → **Transparency**.
5. Everything else → **Minimal**. The Art. 4 AI literacy duty still applies.

The rules live in [`js/rules.js`](js/rules.js) as pure functions, with tests in [`tests/rules.test.cjs`](tests/rules.test.cjs):

```bash
npm test
```

No dependencies are needed; the tests use Node's built-in test runner (Node 18+).

## Project structure

```
index.html          Page shell
css/styles.css      Styles (light and dark, print)
js/rules.js         Classification, obligations, warnings, readiness
js/i18n.js          All text in English and Spanish
js/sample.js        Sample inventory
js/app.js           Interface and local storage
tests/              Unit tests for the rules
```

## Privacy

All data is kept in your browser's `localStorage`. Nothing is sent anywhere. Clearing your browser data deletes the inventory, so export a JSON backup regularly.

## Roadmap ideas

- Questionnaire link for employees to declare the AI tools they use (shadow AI discovery)
- Templates for the fundamental rights impact assessment (Art. 27)
- Import lists the company already has (managed browser extensions, SaaS apps from SSO or proxy logs) and flag the ones that look like AI
- Mapping to ISO/IEC 42001 and the NIST AI RMF
- Review reminders

## Disclaimer

Inventa is a screening and organisation aid. It is not legal advice. Deadlines for high-risk systems follow the Digital Omnibus on AI; check the current text in the Official Journal and confirm classifications with your legal or compliance team.

## License

[MIT](LICENSE)
