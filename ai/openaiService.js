// backend/ai/openaiService.js
const OpenAI = require('openai');
require('dotenv').config();

console.log('OpenAI Service Loading...');
console.log('API key present?', process.env.OPENAI_API_KEY ? 'Yes' : 'No');

if (!process.env.OPENAI_API_KEY) {
    console.error('FATAL: OPENAI_API_KEY is missing!');
    process.exit(1);
}

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// Test connection
async function testConnection() {
    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                { role: "user", content: "Say 'Connected!'" }
            ],
            max_tokens: 10
        });
        
        return {
            success: true,
            message: response.choices[0].message.content
        };
    } catch (error) {
        console.error('Connection error:', error.message);
        return {
            success: false,
            error: error.message
        };
    }
}

// Helper function to determine time_intent
function determineTimeIntent(startTime, deadline, isOverdue) {
    if (isOverdue) return 'OVERDUE';
    if (deadline && !startTime) return 'DEADLINE';
    if (startTime && !deadline) return 'START_TIME';
    if (startTime && deadline) return 'DEADLINE';  // Prioritize deadline
    return 'NO_TIME';
}

// Safe date parser
function safeParseDate(dateString) {
    if (!dateString || dateString === 'null') return null;
    
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return null;
        }
        return date.toISOString();
    } catch {
        return null;
    }
}

// Extract tasks following Data Science Schema
async function extractTasksFromText(text, subjectHint = null) {
    console.log('Extracting tasks...');
    
    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                {
                    role: "system",
                    content: `You are an AI assistant for an academic task management system. Your job is to extract structured tasks from student announcements.

INPUT: Raw announcement text from lecturers and class coordinators

OUTPUT: A JSON output format strictly with these fields:
{
  "task_title": "string (2-8 words)",
  "task_type": "LECTURE | INCOURSE | ASSIGNMENT | PRACTICAL | READING | INFORMATION | OTHER",
  "start_time": "ISO 8601 datetime or null",
  "deadline": "ISO 8601 datetime or null",
  "subject": "ANATOMY | BIOCHEMISTRY | PHYSIOLOGY",
  "urgency": 1 | 2 | 3,
  "is_overdue": true | false,
  "confidence_score": 0.00,
  "raw_text": "string (original message)",
  "confidence_flag": true | false
}

RULES:

1. Task Title:
   - Short, clear title describing the event/task
   - Maximum 8 words
   - Be descriptive and specific

2. Task Type:
   - LECTURE: Scheduled class or teaching session
   - INCOURSE: Timed exam or quiz
   - ASSIGNMENT: Written or submitted work
   - PRACTICAL: Lab or hands-on session
   - READING: Required reading material
   - INFORMATION: General notice, no action needed
   - OTHER: Doesn't fit above categories

3. Start Time:
   - Date/time the event begins or window opens
   - ISO 8601 format where possible
   - null if no clear start time exists
   - If no year given, assume current academic year
   - If only day name given (e.g., 'Monday'), resolve to next occurrence

4. Deadline:
   - Due date of the task
   - ISO 8601 format where possible
   - null if no clear deadline exists
   - If date cannot be confidently resolved, return null
   - If no year given, assume current academic year
   - If only day name given, resolve to next occurrence

5. Subject:
   - Choose from: ANATOMY, PHYSIOLOGY, BIOCHEMISTRY (uppercase)
   - If not explicitly stated, use hint provided

6. Urgency:
   - Integer 1-3 representing time-sensitivity
   - 1 (Low): More than 7 days away
   - 2 (Medium): 2-7 days away, or vague urgency language
   - 3 (High): Within 24 hours, overdue, or urgent language like 'ASAP', 'today'
   - Priority: Language cues > Time proximity

7. is_overdue:
   - Boolean (true/false)
   - true when deadline passed or message implies overdue

8. confidence_score:
   - Float between 0.00 and 1.00
   - 0.90-1.00: All fields clear and unambiguous
   - 0.70-0.89: Title/subject clear; deadline inferred
   - 0.50-0.69: Some information unclear
   - Below 0.50: Very vague

9. raw_text:
   - Return original message

10. confidence_flag:
    - Boolean (true/false)
    - true when extraction has vague time or ambiguous meaning

OTHER RULES:
- Do not invent tasks or dates
- Output JSON only
- No explanations or markdown`
                },
                {
                    role: "user",
                    content: `Extract task from this announcement:

"${text}"

Subject context: ${subjectHint ? subjectHint.toUpperCase() : 'ANATOMY'}

Return ONLY valid JSON with no markdown formatting.`
                }
            ],
            temperature: 0.3,
            response_format: { type: "json_object" }
        });

        const content = response.choices[0].message.content;
        console.log('AI Response received');
        
        let parsed;
        try {
            parsed = JSON.parse(content);
        } catch {
            console.log('Invalid JSON, using fallback');
            return [{
                task_title: text.substring(0, 50),
                task_type: 'INFORMATION',
                time_intent: 'NO_TIME',
                start_time: null,
                deadline: null,
                subject: (subjectHint || 'ANATOMY').toUpperCase(),
                urgency: 1,
                is_overdue: false,
                confidence_score: 0.30,
                confidence_flag: true,
                raw_text: text
            }];
        }
        
        // Process the parsed result
        const startTime = safeParseDate(parsed.start_time);
        const deadline = safeParseDate(parsed.deadline);
        const isOverdue = parsed.is_overdue || false;
        const timeIntent = determineTimeIntent(startTime, deadline, isOverdue);
        
        const task = {
            task_title: parsed.task_title || 'Untitled task',
            task_type: parsed.task_type || 'INFORMATION',
            time_intent: timeIntent,
            start_time: startTime,
            deadline: deadline,
            subject: (subjectHint || 'ANATOMY').toUpperCase(),
            urgency: parsed.urgency || 1,
            is_overdue: isOverdue,
            confidence_score: parseFloat(parsed.confidence_score) || 0.50,
            confidence_flag: parsed.confidence_flag || false,
            raw_text: text
        };
        
        return [task];

    } catch (error) {
        console.error('AI Error:', error.message);
        return [{
            task_title: text.substring(0, 50),
            task_type: 'INFORMATION',
            time_intent: 'NO_TIME',
            start_time: null,
            deadline: null,
            subject: (subjectHint || 'ANATOMY').toUpperCase(),
            urgency: 1,
            is_overdue: false,
            confidence_score: 0.10,
            confidence_flag: true,
            raw_text: text
        }];
    }
}

module.exports = {
    testConnection,
    extractTasksFromText
};