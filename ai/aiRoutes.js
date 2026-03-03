// backend/ai/aiRoutes.js
const express = require('express');
const router = express.Router();
const { testConnection, extractTasksFromText } = require('./openaiService');

// Test AI connection
router.get('/test-ai', async (req, res) => {
    console.log('Test AI endpoint called');
    
    try {
        const result = await testConnection();
        
        if (result.success) {
            res.json({
                success: true,
                message: result.message,
                openai: "Connected"
            });
        } else {
            res.json({
                success: false,
                error: result.error,
                openai: "Failed"
            });
        }
    } catch (error) {
        console.error('Route error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Extract tasks
router.post('/extract-tasks', async (req, res) => {
    console.log('Extract tasks endpoint called');
    
    try {
        const { text, subject_hint } = req.body;
        
        if (!text) {
            return res.status(400).json({
                success: false,
                error: 'Text is required'
            });
        }
        
        const tasks = await extractTasksFromText(text, subject_hint);
        
        res.json({
            success: true,
            data: {
                tasks: tasks,
                original_text: text
            }
        });
        
    } catch (error) {
        console.error('Extraction error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;