import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { evaluateDecision } from './services/aiService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}));

app.use(express.json());

// Health check
app.get('/', (req, res) => {
    res.json({
        message: 'AI Decision Flow API is running!',
        status: 'success'
    });
});

// Single AI Decision API
app.post('/api/decision', async(req, res) => {
    try {
        const prompt = req.body.prompt;
        const input = req.body.input;

        if (!prompt || !input) {
            return res.status(400).json({
                success: false,
                message: 'Prompt and input are required'
            });
        }

        const result = await evaluateDecision(prompt, input);

        res.json({
            success: true,
            result: result
        });

    } catch (error) {
        console.error('Decision Error:', error.message);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Workflow Execution API
app.post('/api/workflow/execute', async(req, res) => {
    try {
        const nodes = req.body.nodes;
        const edges = req.body.edges;
        const input = req.body.input;
        const startNodeId = req.body.startNodeId;

        if (!Array.isArray(nodes) || !Array.isArray(edges)) {
            return res.status(400).json({
                success: false,
                message: 'Nodes and edges must be arrays'
            });
        }

        if (nodes.length === 0 || typeof input !== 'string' || !input.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Nodes and input data are required'
            });
        }

        const nodeMap = new Map();

        nodes.forEach((node) => {
            nodeMap.set(node.id, node);
        });

        const incomingNodes = new Set();

        edges.forEach((edge) => {
            incomingNodes.add(edge.target);
        });

        let currentNodeId = startNodeId;

        if (!currentNodeId) {
            const firstNode = nodes.find((node) => {
                return !incomingNodes.has(node.id);
            });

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
                !node.data.prompt ||
                !node.data.prompt.trim()
            ) {
                throw new Error('Invalid decision node: ' + currentNodeId);
            }

            console.log('Executing node:', currentNodeId);

            const result = await evaluateDecision(
                node.data.prompt,
                input
            );

            history.push({
                nodeId: currentNodeId,
                prompt: node.data.prompt,
                result: result
            });

            console.log('Decision result:', result);

            const nextEdge = edges.find((edge) => {
                const handle = String(edge.sourceHandle || '').toLowerCase();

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

        res.json({
            success: true,
            message: 'Workflow executed successfully',
            totalSteps: history.length,
            history: history,
            finalResult: history[history.length - 1].result
        });

    } catch (error) {
        console.error('Workflow Error:', error.message);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(
        'AI Decision Flow API running at http://localhost:' + PORT
    );
});