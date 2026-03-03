// backend/routes/announcements.js
const express = require('express');
const router = express.Router();
const db = require('../database');
const { extractTasksFromText } = require('../ai/openaiService');

// Helper function to convert urgency to text labels
function getUrgencyLabel(urgency) {
    switch(urgency) {
        case 3: return 'high';
        case 2: return 'medium';
        case 1: return 'low';
        default: return 'low';
    }
}

// POST /api/announcements - Create announcement and extract tasks
router.post('/announcements', async (req, res) => {
    console.log('POST /announcements called');
    
    try {
        const { text, subject, lecturer_id } = req.body;
        
        // Validate input
        if (!text || !subject) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: text, subject'
            });
        }
        
        // Validate and normalize subject to uppercase
        const validSubjects = ['ANATOMY', 'PHYSIOLOGY', 'BIOCHEMISTRY'];
        const subjectUpper = subject.toUpperCase();
        if (!validSubjects.includes(subjectUpper)) {
            return res.status(400).json({
                success: false,
                error: 'Subject must be ANATOMY, PHYSIOLOGY, or BIOCHEMISTRY'
            });
        }
        
        console.log('Saving announcement to database...');
        
        // Save announcement
        const announcementResult = db.prepare(`
            INSERT INTO announcements (text, subject, lecturer_id)
            VALUES (?, ?, ?)
        `).run(text, subjectUpper, lecturer_id || null);
        
        const announcementId = announcementResult.lastInsertRowid;
        console.log('Announcement saved with ID:', announcementId);
        
        // Extract tasks using AI
        console.log('Extracting tasks with AI...');
        const extractedTasks = await extractTasksFromText(text, subjectUpper);
        
        // Save tasks to database
        const savedTasks = [];
        for (const task of extractedTasks) {
            const taskResult = db.prepare(`
                INSERT INTO tasks (
                    announcement_id, task_title, task_type, time_intent,
                    start_time, deadline, subject, urgency, is_overdue,
                    confidence_score, confidence_flag, raw_text
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                announcementId,
                task.task_title,
                task.task_type,
                task.time_intent,
                task.start_time,
                task.deadline,
                task.subject,
                task.urgency,
                task.is_overdue ? 1 : 0,
                task.confidence_score,
                task.confidence_flag ? 1 : 0,
                task.raw_text
            );
            
            savedTasks.push({
                id: taskResult.lastInsertRowid,
                task_title: task.task_title,
                task_type: task.task_type,
                time_intent: task.time_intent,
                start_time: task.start_time,
                deadline: task.deadline,
                subject: task.subject,
                urgency: getUrgencyLabel(task.urgency),
                urgency_level: task.urgency,
                is_overdue: task.is_overdue,
                confidence_score: task.confidence_score,
                confidence_flag: task.confidence_flag
            });
        }
        
        console.log('Saved', savedTasks.length, 'tasks');
        
        // Return response
        res.status(201).json({
            success: true,
            data: {
                announcement: {
                    id: announcementId,
                    text: text,
                    subject: subjectUpper,
                    lecturer_id: lecturer_id || null
                },
                extracted_tasks: savedTasks
            }
        });
        
    } catch (error) {
        console.error('Error in POST /announcements:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// GET /api/announcements
router.get('/announcements', (req, res) => {
    console.log('GET /announcements called');
    
    try {
        const { subject } = req.query;
        
        let query = `
            SELECT 
                a.id,
                a.text,
                a.subject,
                a.lecturer_id,
                a.created_at
            FROM announcements a
            WHERE 1=1
        `;
        
        let params = [];
        
        if (subject) {
            query += ' AND a.subject = ?';
            params.push(subject.toUpperCase());
        }
        
        query += ' ORDER BY a.created_at DESC';
        
        const announcements = db.prepare(query).all(...params);
        
        res.json({
            success: true,
            count: announcements.length,
            data: announcements
        });
        
    } catch (error) {
        console.error('Error in GET /announcements:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// GET /api/tasks
router.get('/tasks', (req, res) => {
    console.log('GET /tasks called');
    
    try {
        const { subject, is_completed, task_type } = req.query;
        
        let query = `
            SELECT 
                t.id,
                t.task_title,
                t.task_type,
                t.time_intent,
                t.start_time,
                t.deadline,
                t.subject,
                t.urgency,
                t.is_overdue,
                t.confidence_score,
                t.confidence_flag,
                t.is_completed,
                t.created_at,
                t.announcement_id,
                a.text as announcement_text
            FROM tasks t
            LEFT JOIN announcements a ON t.announcement_id = a.id
            WHERE 1=1
        `;
        
        let params = [];
        
        if (subject) {
            query += ' AND t.subject = ?';
            params.push(subject.toUpperCase());
        }
        
        if (is_completed !== undefined) {
            query += ' AND t.is_completed = ?';
            params.push(is_completed === 'true' ? 1 : 0);
        }
        
        if (task_type) {
            query += ' AND t.task_type = ?';
            params.push(task_type.toUpperCase());
        }
        
        query += ' ORDER BY t.deadline ASC, t.start_time ASC, t.created_at DESC';
        
        const tasks = db.prepare(query).all(...params);
        
        // Convert urgency to labels and format booleans
        const tasksWithLabels = tasks.map(task => ({
            ...task,
            urgency: getUrgencyLabel(task.urgency),
            urgency_level: task.urgency,
            is_overdue: task.is_overdue === 1,
            confidence_flag: task.confidence_flag === 1,
            is_completed: task.is_completed === 1
        }));
        
        res.json({
            success: true,
            count: tasksWithLabels.length,
            data: tasksWithLabels
        });
        
    } catch (error) {
        console.error('Error in GET /tasks:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;