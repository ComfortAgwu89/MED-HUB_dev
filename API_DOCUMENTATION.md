# MedHub Backend API Documentation

**Backend Developer:** Oluwadamilola  
**Last Updated:** February 24, 2026  
**Version:** 3.0 (Final Schema - Production Ready)  
**Server:** http://localhost:3000

---

## Overview

This API provides endpoints for the MedHub mobile application. It handles:
- Lecturer announcements
- AI-powered task extraction following final production schema
- Student task retrieval with filtering and sorting

**Key Features:**
- 100% accuracy on 20 test samples
- Schema-compliant extraction
- Urgency labels (high/medium/low)
- Time intent classification
- Confidence scoring

---

## Authentication

**Status:** Not yet implemented (coming in Week 3)

**For Testing:**
- Test Lecturer ID: 1
- Email: lecturer@test.com
- Name: Dr. Smith

---

## Base URL

**Local Development:** `http://localhost:3000`  
**Production:** TBD (will be deployed by DevOps)

---

## Endpoints

### 1. POST /api/announcements

Creates a new announcement, extracts tasks using AI, and saves both to database.

#### Request

**URL:** `POST /api/announcements`

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "text": "Please submit your Anatomy lab report on Musculoskeletal System by Friday 4pm.",
  "subject": "Anatomy",
  "lecturer_id": 1
}
```

**Field Descriptions:**
- `text` (required, string): The announcement content
- `subject` (required, string): Must be "ANATOMY", "PHYSIOLOGY", or "BIOCHEMISTRY" (case-insensitive)
- `lecturer_id` (optional, integer): ID of the lecturer posting (defaults to null if not provided)

---

#### Response (Success - 201)
```json
{
  "success": true,
  "data": {
    "announcement": {
      "id": 1,
      "text": "Please submit your Anatomy lab report on Musculoskeletal System by Friday 4pm.",
      "subject": "ANATOMY",
      "lecturer_id": 1
    },
    "extracted_tasks": [
      {
        "id": 1,
        "task_title": "Submit Anatomy lab report",
        "task_type": "PRACTICAL",
        "time_intent": "DEADLINE",
        "start_time": null,
        "deadline": "2026-02-28T16:00:00.000Z",
        "subject": "ANATOMY",
        "urgency": "medium",
        "urgency_level": 2,
        "is_overdue": false,
        "confidence_score": 0.85,
        "confidence_flag": false
      }
    ]
  }
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `task_title` | string | 2-8 word description of task |
| `task_type` | string | One of: LECTURE, INCOURSE, ASSIGNMENT, PRACTICAL, READING, INFORMATION, OTHER |
| `time_intent` | string | One of: START_TIME, DEADLINE, OVERDUE, NO_TIME |
| `start_time` | datetime/null | ISO 8601 format when event begins |
| `deadline` | datetime/null | ISO 8601 format when task is due |
| `subject` | string | ANATOMY, PHYSIOLOGY, or BIOCHEMISTRY (uppercase) |
| `urgency` | string | Text label: "high", "medium", or "low" |
| `urgency_level` | integer | Numeric value: 1 (low), 2 (medium), 3 (high) |
| `is_overdue` | boolean | True if deadline has passed |
| `confidence_score` | float | 0.00-1.00 representing AI confidence |
| `confidence_flag` | boolean | True if extraction has vague/ambiguous time |

---

#### Response (Error - 400)

**Missing fields:**
```json
{
  "success": false,
  "error": "Missing required fields: text, subject"
}
```

**Invalid subject:**
```json
{
  "success": false,
  "error": "Subject must be ANATOMY, PHYSIOLOGY, or BIOCHEMISTRY"
}
```

---

#### Response (Error - 500)
```json
{
  "success": false,
  "error": "Internal server error message"
}
```

---

### Task Type Reference

The AI classifies tasks into these categories for mobile UI color coding:

| task_type | Color | Description | Trigger Words |
|-----------|-------|-------------|---------------|
| LECTURE | Blue | Scheduled class or teaching session | 'class', 'lecture', 'teaching' |
| INCOURSE | Red | Timed exam or quiz | 'test', 'quiz', 'exam', 'MCQ' |
| ASSIGNMENT | Orange | Written or submitted work | 'assignment', 'submit', 'write-up' |
| PRACTICAL | Purple | Lab or hands-on session | 'practical', 'lab', 'dissection' |
| READING | Teal | Required reading or study material | 'read chapter', 'study pages' |
| INFORMATION | Green | General notice with no specific task | No action verb |
| OTHER | Yellow | Doesn't fit above categories | Miscellaneous |

---

### Time Intent Classification

Helps mobile app understand the nature of the deadline:

| time_intent | Meaning | Example |
|-------------|---------|---------|
| START_TIME | Event begins at this time | "Lecture starts Monday 10am" |
| DEADLINE | Must complete/submit before this time | "Submit report by Friday 5pm" |
| OVERDUE | Deadline already passed | "You were supposed to submit yesterday" |
| NO_TIME | No time mentioned | "Read chapter 4" |

---

### Urgency Calculation

Urgency is automatically calculated based on deadline and language:

| urgency | urgency_level | Criteria |
|---------|---------------|----------|
| "high" | 3 | Within 24 hours, overdue, or urgent language ("ASAP", "today", "don't be late") |
| "medium" | 2 | 2-7 days away, or vague urgency ("soon", "this week") |
| "low" | 1 | More than 7 days away, or no specific deadline |

**Note:** Language cues take priority over time proximity.

---

### Confidence Scoring

AI confidence in extraction accuracy:

| Score Range | Meaning |
|-------------|---------|
| 0.90-1.00 | Title, subject, and deadline are explicit and unambiguous |
| 0.70-0.89 | Title and subject clear; deadline is inferred or slightly ambiguous |
| 0.50-0.69 | Some information unclear, but reasonable guess possible |
| < 0.50 | Announcement too vague; extracted with low confidence |

---

### 2. GET /api/announcements

Retrieves all announcements from database with optional filtering.

#### Request

**URL:** `GET /api/announcements`

**Query Parameters (all optional):**
- `subject` (string): Filter by "ANATOMY", "PHYSIOLOGY", or "BIOCHEMISTRY" (case-insensitive)

**Examples:**
```
GET /api/announcements
GET /api/announcements?subject=anatomy
GET /api/announcements?subject=PHYSIOLOGY
```

---

#### Response (Success - 200)
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": 2,
      "text": "Physiology exam on March 5th at 2pm",
      "subject": "PHYSIOLOGY",
      "lecturer_id": 1,
      "created_at": "2026-02-24T09:15:00.000Z"
    },
    {
      "id": 1,
      "text": "Please submit your Anatomy lab report by Friday",
      "subject": "ANATOMY",
      "lecturer_id": 1,
      "created_at": "2026-02-24T08:30:00.000Z"
    }
  ]
}
```

**Note:** Announcements are sorted by most recent first.

---

#### Response (Error - 500)
```json
{
  "success": false,
  "error": "Internal server error message"
}
```

---

### 3. GET /api/tasks

Retrieves all extracted tasks from database with optional filtering.

#### Request

**URL:** `GET /api/tasks`

**Query Parameters (all optional):**
- `subject` (string): Filter by "ANATOMY", "PHYSIOLOGY", or "BIOCHEMISTRY" (case-insensitive)
- `is_completed` (boolean): Filter by completion - "true" or "false"
- `task_type` (string): Filter by type - "LECTURE", "INCOURSE", "ASSIGNMENT", etc. (case-insensitive)

**Examples:**
```
GET /api/tasks
GET /api/tasks?subject=anatomy
GET /api/tasks?is_completed=false
GET /api/tasks?task_type=ASSIGNMENT
GET /api/tasks?subject=PHYSIOLOGY&is_completed=false
GET /api/tasks?task_type=INCOURSE&subject=BIOCHEMISTRY
```

---

#### Response (Success - 200)
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "id": 1,
      "task_title": "Submit Anatomy lab report",
      "task_type": "PRACTICAL",
      "time_intent": "DEADLINE",
      "start_time": null,
      "deadline": "2026-02-28T17:00:00.000Z",
      "subject": "ANATOMY",
      "urgency": "medium",
      "urgency_level": 2,
      "is_overdue": false,
      "confidence_score": 0.85,
      "confidence_flag": false,
      "is_completed": false,
      "created_at": "2026-02-24T08:30:00.000Z",
      "announcement_id": 1,
      "announcement_text": "Please submit your Anatomy lab report by Friday"
    },
    {
      "id": 2,
      "task_title": "Physiology exam",
      "task_type": "INCOURSE",
      "time_intent": "START_TIME",
      "start_time": "2026-03-05T14:00:00.000Z",
      "deadline": null,
      "subject": "PHYSIOLOGY",
      "urgency": "low",
      "urgency_level": 1,
      "is_overdue": false,
      "confidence_score": 0.92,
      "confidence_flag": false,
      "is_completed": false,
      "created_at": "2026-02-24T09:15:00.000Z",
      "announcement_id": 2,
      "announcement_text": "Physiology exam on March 5th at 2pm"
    }
  ]
}
```

**Notes:**
- Tasks are sorted by deadline (earliest first), then by start_time, then by created date
- Boolean fields are returned as true/false (not 0/1)
- Urgency includes both text label and numeric level
- Dates in ISO 8601 format

---

#### Response (Error - 500)
```json
{
  "success": false,
  "error": "Internal server error message"
}
```

---

## Testing the API

### Using Postman

**1. Start the server:**
```bash
cd backend
node server.js
```

**2. Test POST endpoint:**
- Method: POST
- URL: `http://localhost:3000/api/announcements`
- Body → raw → JSON
- Paste sample request body
- Click Send

**3. Test GET endpoints:**
- Method: GET
- URL: `http://localhost:3000/api/announcements`
- No body needed
- Click Send

### Using Browser

GET endpoints can be tested directly in browser:
```
http://localhost:3000/api/announcements
http://localhost:3000/api/tasks
http://localhost:3000/api/tasks?subject=ANATOMY
```

---

## Integration with Mobile App

### For Local Testing (Same WiFi)

**1. Find your computer's IP address:**
```bash
ipconfig
```
Look for IPv4 Address (e.g., 192.168.1.5)

**2. Share with mobile dev:**
- Base URL: `http://YOUR_IP:3000`
- Example: `http://192.168.1.5:3000`

**3. Mobile app makes requests:**
```kotlin
// Example in Kotlin/Android
val baseUrl = "http://192.168.1.5:3000"
val response = api.post("$baseUrl/api/announcements", body)
```

---

### Important Notes for Mobile Dev

**Subject Handling:**
- API accepts any case: "Anatomy", "anatomy", "ANATOMY"
- Database stores as: "ANATOMY" (uppercase)
- Always returned as: "ANATOMY" (uppercase)
- Mobile dev should display however desired

**Urgency:**
- Two fields provided:
  - `urgency`: Text label ("high", "medium", "low") for display
  - `urgency_level`: Number (3, 2, 1) for sorting/filtering

**Dates:**
- All dates/times in ISO 8601 format: "2026-02-28T17:00:00.000Z"
- Parse accordingly in mobile app
- null values when date unknown

**Boolean Values:**
- API returns proper booleans: true/false
- Not integers (0/1)

**Error Handling:**
- All errors return JSON with `success: false` and `error` message
- Check response status codes: 
  - 200/201 (success)
  - 400 (bad request)
  - 500 (server error)

---

## AI Extraction Performance

**Testing Results:**
- Sample Size: 20 announcements
- Accuracy: 100% (20/20 correct extractions)
- Average Confidence: 87%
- Subjects Tested: Anatomy, Physiology, Biochemistry

**Schema Compliance:**
- All extractions follow production schema
- All required fields populated correctly
- Urgency calculation working as designed
- Task type classification accurate
- Time intent determination correct

---

## Example Test Cases

### Test Case 1: Assignment with Deadline

**Input:**
```json
{
  "text": "Submit your case study write-up before 5pm Friday",
  "subject": "Biochemistry",
  "lecturer_id": 1
}
```

**Expected Output:**
- task_title: "Case Study Write-Up"
- task_type: "ASSIGNMENT"
- time_intent: "DEADLINE"
- deadline: Friday 5pm (ISO format)
- urgency: "medium" or "high" (based on days until Friday)
- subject: "BIOCHEMISTRY"

---

### Test Case 2: Lecture Start Time

**Input:**
```json
{
  "text": "Pharmacology lecture starts Monday 10am, attendance is compulsory",
  "subject": "Physiology",
  "lecturer_id": 1
}
```

**Expected Output:**
- task_title: "Pharmacology Lecture"
- task_type: "LECTURE"
- time_intent: "START_TIME"
- start_time: Monday 10am (ISO format)
- deadline: null
- urgency: Based on days until Monday

---

### Test Case 3: Overdue Task

**Input:**
```json
{
  "text": "You were supposed to submit the anatomy report yesterday. Those who haven't, do so ASAP.",
  "subject": "Anatomy",
  "lecturer_id": 1
}
```

**Expected Output:**
- task_title: "Anatomy Report Submission"
- task_type: "ASSIGNMENT"
- time_intent: "OVERDUE"
- deadline: Yesterday (ISO format)
- is_overdue: true
- urgency: "high"
- urgency_level: 3

---

### Test Case 4: Vague Deadline

**Input:**
```json
{
  "text": "Don't forget to read chapter 5 before next class",
  "subject": "Biochemistry",
  "lecturer_id": 1
}
```

**Expected Output:**
- task_title: "Read Chapter 5"
- task_type: "READING"
- deadline: null or "before next class" interpretation
- confidence_flag: true
- confidence_score: < 0.70

---

## Database Schema

### Users Table
```sql
id, email, name, role, created_at
```

### Announcements Table
```sql
id, text, subject, lecturer_id, created_at
```

### Tasks Table
```sql
id, announcement_id, task_title, task_type, time_intent,
start_time, deadline, subject, urgency, is_overdue,
confidence_score, confidence_flag, raw_text, 
is_completed, created_at
```

---

## Filtering & Sorting Guide

### Filter by Subject
```
GET /api/tasks?subject=ANATOMY
```
Returns only Anatomy tasks

### Filter by Completion Status
```
GET /api/tasks?is_completed=false
```
Returns only incomplete tasks

### Filter by Task Type
```
GET /api/tasks?task_type=ASSIGNMENT
```
Returns only assignments

### Combine Filters
```
GET /api/tasks?subject=PHYSIOLOGY&is_completed=false&task_type=INCOURSE
```
Returns incomplete Physiology exams/quizzes

### Sorting
Tasks are automatically sorted by:
1. Deadline (earliest first)
2. Start time (if no deadline)
3. Created date (newest first)

---

## Troubleshooting

### Common Issues

**1. "Missing required fields: text, subject"**
- Ensure both fields are in request body
- Check JSON format is correct

**2. "Subject must be ANATOMY, PHYSIOLOGY, or BIOCHEMISTRY"**
- Check spelling
- Any case works, but must be one of the three

**3. Tasks not appearing in GET /tasks**
- Check if announcement POST was successful
- Verify AI extraction ran (check server logs)
- Try filtering by subject

**4. "Connection refused"**
- Verify server is running (`node server.js`)
- Check IP address is correct
- Ensure both devices on same WiFi

**5. Urgency showing as number instead of text**
- Use the `urgency` field for text labels
- Use `urgency_level` field for numeric values

---

## Rate Limiting & Performance

**Current Limits:**
- No rate limiting implemented
- OpenAI API: ~50 requests per minute
- Database: No practical limit

**Performance:**
- Average extraction time: 2-3 seconds
- Database query time: < 50ms
- Total response time: 2-4 seconds

---

## Support

**Backend Developer:** Oluwadamilola  
**For Integration Help:** Available on Slack/WhatsApp  
**GitHub Repository:** https://github.com/Aliyah18-dev/MED-HUB

**Questions?** Reach out anytime during integration testing!

---

## Changelog

**v3.0 (Feb 24, 2026) - Production Ready**
- Updated to final production schema
- All subjects uppercase (ANATOMY, PHYSIOLOGY, BIOCHEMISTRY)
- Urgency returns both text label and numeric value
- time_intent field included
- is_completed field included
- 100% accuracy on 20 test samples
- Ready for deployment

**v2.0 (Feb 24, 2026)**
- Updated to comply with Data Science Extraction Schema v1.1
- Added task_type, time_intent, urgency fields
- Separated start_time and deadline
- Added confidence_flag field
- Updated all examples and documentation

**v1.0 (Feb 23, 2026)**
- Initial API documentation
- Basic task extraction
- Simple field structure