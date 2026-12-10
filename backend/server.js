import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { evaluateDecision } from './services/aiService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================
// CORS CONFIGURATION
// =====================================

const allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://be-09-ai-decision-flow.vercel.app',
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.error('Blocked CORS origin:', origin);
        return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// =====================================
// HEALTH CHECK
// =====================================

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'AI Decision Flow API is running!',
        status: 'success'
    });
});

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        service: 'DecisionFlow AI Backend'
    });
});

// =====================================
// SINGLE AI DECISION API
// =====================================

app.post('/api/decision', async(req, res) => {
    try {
        const { prompt, input } = req.body;

        if (
            typeof prompt !== 'string' ||
            !prompt.trim() ||
            typeof input !== 'string' ||
            !input.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Prompt and input are required'
            });
        }

        const result = await evaluateDecision(
            prompt.trim(),
            input.trim()
        );

        return res.status(200).json({
            success: true,
            result
        });

    } catch (error) {
        console.error('Decision Error:', error);

        return res.status(500).json({
            success: false,
            message: error.message || 'AI decision failed'
        });
    }
});

// =====================================
// WORKFLOW EXECUTION API
// =====================================

app.post('/api/workflow/execute', async(req, res) => {
    try {
        const { nodes, edges, input, startNodeId } = req.body;

        if (!Array.isArray(nodes) || !Array.isArray(edges)) {
            return res.status(400).json({
                success: false,
                message: 'Nodes and edges must be arrays'
            });
        }

        if (
            nodes.length === 0 ||
            typeof input !== 'string' ||
            !input.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Nodes and input data are required'
            });
        }

        const nodeMap = new Map();

        nodes.forEach(node => {
            nodeMap.set(node.id, node);
        });

        const incomingNodes = new Set();

        edges.forEach(edge => {
            incomingNodes.add(edge.target);
        });

        let currentNodeId = startNodeId;

        if (!currentNodeId) {
            const firstNode = nodes.find(
                node => !incomingNodes.has(node.id)
            );

            if (firstNode) {
                currentNodeId = firstNode.id;
            }
        }

        if (!currentNodeId || !nodeMap.has(currentNodeId)) {
            return res.status(400).json({
                success: false,
                message: 'Starting node not found'
            });
        }

        const history = [];
        const visited = new Set();
        const MAX_STEPS = 50;

        while (currentNodeId && history.length < MAX_STEPS) {

            if (visited.has(currentNodeId)) {
                throw new Error('Workflow cycle detected');
            }

            visited.add(currentNodeId);

            const node = nodeMap.get(currentNodeId);

            if (!node ||
                node.type !== 'decision' ||
                !node.data ||
                typeof node.data.prompt !== 'string' ||
                !node.data.prompt.trim()
            ) {
                throw new Error(
                    'Invalid decision node: ' + currentNodeId
                );
            }

            console.log('Executing node:', currentNodeId);

            const result = await evaluateDecision(
                node.data.prompt,
                input.trim()
            );

            history.push({
                nodeId: currentNodeId,
                prompt: node.data.prompt,
                result
            });

            console.log('Decision result:', result);

            const nextEdge = edges.find(edge => {
                const handle = String(
                    edge.sourceHandle || ''
                ).toLowerCase();

                return (
                    edge.source === currentNodeId &&
                    handle === result.toLowerCase()
                );
            });

            if (!nextEdge) {
                currentNodeId = null;
                break;
            }

            if (!nodeMap.has(nextEdge.target)) {
                throw new Error('Connected node not found');
            }

            currentNodeId = nextEdge.target;
        }

        if (currentNodeId) {
            throw new Error('Maximum execution steps exceeded');
        }

        return res.status(200).json({
            success: true,
            message: 'Workflow executed successfully',
            totalSteps: history.length,
            history,
            finalResult: history[history.length - 1].result
        });

    } catch (error) {
        console.error('Workflow Error:', error);

        return res.status(500).json({
            success: false,
            message: error.message || 'Workflow execution failed'
        });
    }
});

// =====================================
// ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {
    console.error('Server Error:', err.message);

    res.status(500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, '0.0.0.0', () => {
    console.log(
        `AI Decision Flow API running on port ${PORT}`
    );
});