# BE-09: AI Decision Flow

## Project Overview
AI Decision Flow is a visual workflow builder that uses AI to execute YES/NO decisions and automatically follow connected workflow branches.

## Features
- Visual workflow editor using React Flow.
- Create and connect multiple AI decision nodes.
- YES/NO conditional branching.
- AI-powered decision execution using GroqCloud.
- Automatic workflow execution.
- Execution status and error handling.
- Real-time execution logs.
- Add and delete decision nodes.
- Save, load and export workflow configurations.

## Tech Stack

**Frontend**
- React.js
- Vite
- @xyflow/react
- Lucide React

**Backend**
- Node.js
- Express.js
- GroqCloud API

## Project Structure

```text
be-09-ai-decision-flow/
├── backend/
│   ├── services/
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   └── App.jsx
│   └── package.json
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/rabbani9826/be-09-ai-decision-flow.git
cd be-09-ai-decision-flow
```

### 2. Start the backend

```bash
cd backend
npm install
```

Configure your environment variables using the provided `.env.example` file.

Start the backend using the appropriate script or command in package.json.

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL provided by Vite.

## Workflow Example

1. Create an AI decision node.
2. Enter a decision prompt.
3. Provide input data.
4. Click Run Decision.
5. AI returns YES or NO.
6. The workflow automatically follows the matching connected branch.
7. View execution logs and results.

## Author

**Shaik Rabbani**

GitHub: https://github.com/rabbani9826

## Project

FlyRank Backend Internship – BE-09: AI Decision Flow
