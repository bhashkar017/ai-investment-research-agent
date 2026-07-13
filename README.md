# AI Investment Research Agent

Built as part of the
InsideIIM × Altuni AI Labs
AI Product Development Engineer Take Home Assignment.

----------------------------------------------------------

## Live Demo
- **Frontend URL**: [https://ai-investment-research-agent-eight-rho.vercel.app](https://ai-investment-research-agent-eight-rho.vercel.app)
- **Backend URL**: [https://ai-investment-research-server.onrender.com](https://ai-investment-research-server.onrender.com)
- **GitHub Repository**: [https://github.com/bhashkar017/ai-investment-research-agent](https://github.com/bhashkar017/ai-investment-research-agent)

----------------------------------------------------------

## Overview
An autonomous deterministic AI Investment Research Agent that integrates financial datasets from industry-standard APIs with the qualitative parsing capabilities of Large Language Models. It serves as an automated financial research workstation.

----------------------------------------------------------

## Features
- **Dashboard**: UI with live pricing, charting, and detailed financial statements.
- **Agentic Financial Pipeline**: Orchestrated using LangGraph to traverse data fetching, validation, normalization, scoring, ruling, and explainability stages.
- **Deterministic Rule Engine**: Hardcoded financial rules ensure predictable BUY/HOLD/SELL logic.
- **Explainability Agent**: Audits the rule engine's decisions and provides human-readable context on why a rating was issued.
- **Scenario Analysis**: Proposes macroeconomic Bull and Bear case scenarios.
- **News & Risks**: Scans market sentiment and identifies operational risks.
- **Raw Developer View**: Inspect the actual JSON payload emitted by the LangGraph backend.

----------------------------------------------------------

## Why Deterministic AI?
Financial data is exact. Large Language Models are probabilistic. When dealing with capital allocation, using an LLM to generate a numerical score or a direct buy/sell recommendation is inherently dangerous due to hallucinations. 

This architecture separates the Deterministic Engine from the LLM Agent:
1. **Validation Layer**: Scans the incoming payload to ensure requisite data modules (Profile, Quote, Historical, Stats, Income, Balance, CashFlow) exist.
2. **Normalization Engine**: Re-maps varying vendor JSON schemas into a single standardized shape (e.g., standardizing `operatingIncomeLoss` to `operatingIncome`).
3. **Scoring Engine**: Mathematically calculates key financial ratios and assigns a deterministic score.
4. **Rule Engine**: Evaluates the score against thresholds to output an absolute `BUY`, `HOLD`, or `SELL`.
5. **Explainability Agent**: The LLM is invoked *only* at the end. It is fed the results of the Rule Engine and is instructed to generate human-readable markdown explaining *why* the deterministic engine made that choice. The LLM never generates the BUY/SELL decision itself.

----------------------------------------------------------

## System Architecture

The LangGraph orchestrator executes the following StateGraph workflow:

```mermaid
graph TD
    User([User Request]) --> Resolver[Company Resolver]
    Resolver --> Orchestrator{Research Orchestrator}
    
    Orchestrator --> FA[Financial Analyst]
    Orchestrator --> NA[News Analyst]
    Orchestrator --> RA[Risk Analyst]
    
    FA --> Collector[Evidence Collector]
    NA --> Collector
    RA --> Collector
    
    Collector --> Scenarios[Scenario Analysis]
    Scenarios --> DA[Devil's Advocate]
    DA --> Confidence[Confidence Engine]
    Confidence --> Committee[Investment Committee]
    
    Committee --> Explain[Explainability Engine]
    Explain --> Final[Final Report Generator]
    Final --> UI([Frontend Dashboard])
```

----------------------------------------------------------

## Technology Stack
- **Frontend**: React 18, Vite, TailwindCSS v3, Zustand, Recharts, Lucide-React, Framer Motion
- **Backend**: Node.js, Express, @langchain/langgraph
- **AI Models**: Google Gemini, Groq (Llama-3)
- **Financial Data**: Financial Modeling Prep (FMP), Finnhub, Yahoo Finance (yahoo-finance2)

----------------------------------------------------------

## Folder Structure
```text
ai-investment-research/
├── client/
│   ├── src/
│   │   ├── components/      # UI components (ChartCard, ReportView)
│   │   ├── hooks/           # Zustand state management
│   │   ├── pages/           # Application views
│   │   ├── services/        # API integration layer
│   │   └── App.jsx          # React Router with Lazy Loading
│   └── package.json
├── server/
│   ├── src/
│   │   ├── adapters/        # Financial Data Providers
│   │   ├── config/          # Environment Configurations
│   │   ├── providers/       # LLM wrappers
│   │   ├── services/        # LangGraph nodes and deterministic engines
│   │   └── server.js        # Express Entry point
│   └── package.json
└── README.md
```

----------------------------------------------------------

## Installation
1. Clone the repository
2. Install frontend dependencies:
   ```bash
   cd client
   npm install
   ```
3. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```

----------------------------------------------------------

## Environment Variables
Create a `.env` file at the root of the project using the `.env.example` template:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
LLM_PROVIDER=google
GOOGLE_API_KEY=your_google_api_key_here
FMP_API_KEY=your_fmp_api_key_here
FINNHUB_API_KEY=your_finnhub_api_key_here
```

----------------------------------------------------------

## Running Locally
1. Start the Backend:
   ```bash
   cd server
   npm run dev
   ```
2. Start the Frontend:
   ```bash
   cd client
   npm run dev
   ```
3. Navigate to `http://localhost:5173`

----------------------------------------------------------

## Deployment
**Frontend (Vercel)**
- Set Root Directory to `client`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`
- Environment Variables: `VITE_API_URL`

**Backend (Render)**
- Set Root Directory to `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Environment Variables: `PORT`, `NODE_ENV`, `CLIENT_URL`, `GOOGLE_API_KEY`, `FMP_API_KEY`, `FINNHUB_API_KEY`

----------------------------------------------------------

## Screenshots
- Home ![alt text](image.png)
- Research ![alt text](image-2.png)
- Dashboard ![alt text](image-1.png)
- Decision Audit  ![alt text](image-4.png)
- Raw Report   ![alt text](image-5.png)
- About  ![alt text](image-3.png)
- Feedback  ![alt text](image-7.png)
- Contact ![alt text](image-6.png)

----------------------------------------------------------

## Example Analysis
- **Meta Platforms (META)**: High cash generation offset by antitrust operational risks -> HOLD
- **JPMorgan Chase (JPM)**: Strong asset base, exceptional ROE -> STRONG BUY
- **Tesla (TSLA)**: Margins compressing due to macroeconomic rate hikes -> HOLD

----------------------------------------------------------

## Engineering Decisions
- **Deterministic Engine**: Mathematical heuristics dictate the final investment score, eliminating the risk of LLM hallucinations for strict financial recommendations.
- **Provider Fallback**: Financial APIs enforce rate limits. The adapter automatically catches API errors and gracefully falls back between Financial Modeling Prep, Finnhub, and a Mock data generator.
- **Explainability**: The LLM parses the rule engine's structured audit trail and produces readable markdown text to contextualize the predetermined rating.
- **Validation**: Incoming financial data payloads are strictly scanned to ensure required metrics are populated before analysis proceeds.
- **Error Handling**: The frontend normalizes varying API object shapes (`{}` vs `[]`) to prevent blank screens when rendering the dashboard.

----------------------------------------------------------




## AI Development Process
This project was developed using iterative AI-assisted engineering.

AI was used for:
- Architecture brainstorming
- Code generation
- Debugging
- Refactoring
- Testing
- Documentation

All engineering decisions, integration, validation, and testing were performed by the developer. LLM development logs are securely saved and included in the repository as part of the submission.

----------------------------------------------------------

## Development Timeline
1. Architecture Planning: Established LangGraph orchestration and strictly divided the LLM from the mathematical logic.
2. Backend Development: Built the Express server, Deterministic Scoring, and Rule Engine layer.
3. Frontend Implementation: Constructed the dashboard with live charts, KPI ribbons, and responsive formatting.
4. Resiliency Optimization: Engineered the FMP -> Finnhub -> Mock fallback adapter chain.
5. Final Polish & Audit: Implemented React lazy loading, generated accurate documentation, and removed unused configurations.

----------------------------------------------------------

## Project Highlights

- Deterministic financial scoring engine
- LangGraph-powered AI workflow
- Rule-based investment recommendation
- Explainability-first architecture
- Provider fallback mechanism
- Interactive financial dashboard

## High-Level System Architecture
flowchart LR

U[👤 User]

FE[💻 React Dashboard]

API[🌐 Express API]

GS[🧠 LangGraph Orchestrator]

FS[📊 Financial Data Providers]

FMP[Financial Modeling Prep]

FH[Finnhub]

YF[Yahoo Finance]

VAL[✅ Validation Engine]

NOR[⚙️ Normalization Engine]

SCORE[📈 Scoring Engine]

RULE[📜 Rule Engine]

LLM[🤖 Explainability Agent<br/>Google Gemini]

REP[📄 Final Research Report]

U --> FE

FE --> API

API --> GS

GS --> FS

FS --> FMP
FS --> FH
FS --> YF

FS --> VAL

VAL --> NOR

NOR --> SCORE

SCORE --> RULE

RULE --> LLM

LLM --> REP

REP --> FE

## Research Execution Workflow
flowchart TD

A[User Searches Company]

B[Resolve Company Symbol]

C[Fetch Financial Data]

D[Validate Required Metrics]

E{Enough Data?}

F[Return INSUFFICIENT_DATA]

G[Normalize Financial Metrics]

H[Calculate Financial Scores]

I[Apply Rule Engine]

J[Generate Recommendation]

K[Explainability Agent]

L[Build Final Report]

M[Render Dashboard]

A --> B

B --> C

C --> D

D --> E

E -- No --> F

E -- Yes --> G

G --> H

H --> I

I --> J

J --> K

K --> L

L --> M

## Deterministic Decision Engine
flowchart LR

RAW[Raw Financial Data]

VAL[Validation]

RATIO[Derived Ratios]

NORM[Normalization]

CAT[Category Scores]

TOTAL[Overall Score]

RULE[Rule Engine]

REC[BUY / HOLD / SELL]

WHY[Explainability]

RAW --> VAL

VAL --> RATIO

RATIO --> NORM

NORM --> CAT

CAT --> TOTAL

TOTAL --> RULE

RULE --> REC

REC --> WHY

## Provider Fallback Strategy
User Search
      │
      ▼
Financial Modeling Prep (Primary)
      │
      ├── Success → Continue Analysis
      │
      └── Failure / Rate Limit (429)
                  │
                  ▼
             Finnhub
                  │
                  ├── Success → Continue Analysis
                  │
                  └── Missing Financial Data
                              │
                              ▼
                     Mock Data (Development Only)

## Note: This project currently focuses on U.S. equities. Due to free-tier limitations of the integrated financial data providers, complete financial data for many Indian-listed companies is not consistently available. Consequently, some Indian companies may not be searchable or may return INSUFFICIENT_DATA. This is a limitation of the free data sources rather than the deterministic analysis engine itself.

## Future Improvements
- Implement WebSockets for streaming the LLM explainability output to the UI in real-time.
- Integrate SEC Edgar scraping for direct 10-K/10-Q filing ingestion.
- Portfolio tracking
- Peer comparison
- DCF valuation
- Technical indicators
- User authentication

----------------------------------------------------------

## License
MIT License
