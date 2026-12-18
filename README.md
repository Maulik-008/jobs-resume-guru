# Jobs Resume Guru — Chrome Extension

A Chrome Extension (Manifest V3) that reads any live job posting from your browser tab, learns your full background from a master `context.md` file plus your existing resume (`.tex`, `.pdf`, `.docx`, `.md`, `.txt`), and instantly generates an ATS-optimized tailored resume in **LaTeX (`.tex`)**, **PDF**, **Word (`.docx`)**, **Markdown (`.md`)**, and **HTML**.

## Key Features

- **1-Click Job Reader**: Extracts role title, company, location, requirements, and keywords from LinkedIn, Greenhouse, Lever, Ashby, Indeed, Workday, JSON-LD `JobPosting` schemas, or any web page (plus manual paste fallback).
- **Master `context.md` + Existing Resume Ingestion**:
  - Upload or edit your `context.md` knowledge base (experiences, full project bank, metrics, skills, and guardrails).
  - Upload your existing resume in `.tex`, `.pdf`, `.docx`, `.md`, or `.txt`. If you upload a `.tex` file, you can use **Preserve My .tex Style** to keep your custom preamble and macros.
- **Dual Tailoring Engine**:
  - **Instant Local ATS Mode (Free & Offline)**: Ranks and selects your strongest bullets, projects, and skill ordering in milliseconds with zero API key needed.
  - **AI Deep Rewrite Mode (Optional BYOK)**: Connect **Google Gemini**, **OpenAI**, **Anthropic Claude**, or a local **Ollama / OpenAI-compatible** endpoint for deep semantic tailoring and custom recruiter pitches.
- **Truth & Grounding Audit**: Automatically verifies companies, education, and technical skills against your `context.md` and existing resume so nothing is fabricated.
- **Instant Multi-Format Export & Resume Studio**:
  - **Print-ready vector PDF** (`Save as PDF` from the dedicated Resume Studio tab with clean `@page` formatting)
  - **Compilable LaTeX (`.tex`)** with 1-click **Copy**, **Download**, and **Open in Overleaf**
  - **Word (`.docx`)**, **Markdown (`.md`)**, and **HTML (`.html`)**

## Build & Load in Chrome

1. Install dependencies and build the extension:
   ```bash
   npm install
   npm test
   npm run build
   ```
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the generated `dist/` folder inside this project.
5. Click the **Jobs Resume Guru** extension icon (or right-click any job page → **Tailor Resume for This Job**) to open the Side Panel.

## Writing a Great `context.md`

Use the built-in **Blank Template** or **Sample** button inside the extension's **1. Context** tab, or structure your `context.md` with:
- `# Full Name` + `Email:`, `Phone:`, `Location:`, `LinkedIn:`, `GitHub:`
- `## Summary`
- `## Experience` (`### Role — Company | Dates | Location` + bullet list + `Tech: ...`)
- `## Projects` (`### Project Name — Subtitle | URL` + bullet list)
- `## Technical Skills` (`- Category: Skill1, Skill2, ...`)
- `## Education` & `## Certifications`
- `## Guardrails` (rules like never inventing metrics or omitting older internships)
