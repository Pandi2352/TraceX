# TraceX AI Chatbot — Bug Intelligence Assistant

## Purpose
An AI-powered chatbot embedded in TraceX that lets users query bug data using natural language. Instead of manually filtering tables and clicking through dashboards, users simply ask questions and get instant reports, summaries, and insights.

## Where It Lives
- Floating chat button (bottom-right corner) — available on every page
- Expandable chat panel — slides up with conversation history
- Can also be accessed via Cmd+K command palette → "Ask TraceX"

## What Users Can Ask

### Date-Range Reports
- "How many bugs were closed between March 1 and March 31?"
- "Show me all bugs opened this week"
- "What was resolved last month in TraceX Core?"

### Project-Level Queries
- "How many open bugs in Mobile App?"
- "Which project has the most P0 bugs right now?"
- "Compare bug counts between Payment Gateway and Auth Service"

### Member-Wise Reports
- "How many bugs are assigned to Arjun?"
- "Who resolved the most bugs this month?"
- "Show me Karthik's workload — open vs resolved"
- "Which developer has the most P0 bugs?"

### Module-Level Insights
- "Which module in TraceX Core has the most bugs?"
- "Are there any modules with zero bugs?"
- "Show bug breakdown for Authentication module"

### Status & Priority Queries
- "How many bugs are still in review?"
- "List all P0 bugs that are not yet in progress"
- "What percentage of bugs are resolved across all projects?"

### Trend & Velocity
- "Are we closing bugs faster than opening them?"
- "What's the average time from open to resolved?"
- "Show me the bug trend for the last 4 weeks"

### Source Analysis
- "How many frontend bugs vs backend bugs?"
- "Which source type has the highest open count?"

### Smart Summaries
- "Give me a daily standup summary"
- "Summarize this week's progress for Mobile App"
- "What should I focus on today?" (based on assigned bugs)

## Response Types

### Text Responses
Simple answers: "There are 14 open bugs in Mobile App, 5 are P0."

### Table Responses
Formatted tables for list-type queries:
| Assignee | Open | In Progress | Resolved | Total |
|----------|------|-------------|----------|-------|
| Arjun    | 3    | 4           | 6        | 13    |
| Divya    | 5    | 2           | 3        | 10    |

### Chart Responses
Inline mini-charts for trend and comparison queries — bar charts, pie charts rendered in the chat.

### Action Suggestions
After showing data, suggest actions:
- "Would you like to see the full list?"
- "Want me to export this as CSV?"
- "Should I navigate you to the project?"

## UI Design

### Chat Button
- Fixed bottom-right, 48x48px
- Accent color background with chat icon
- Unread indicator dot when bot has a suggestion
- Click to expand

### Chat Panel
- Width: 420px, Height: 600px (or expandable to fullscreen)
- Header: "TraceX Assistant" with minimize/expand/close buttons
- Message bubbles — user (right, accent bg) and bot (left, surface bg)
- Input bar at bottom with send button and mic icon (future)
- Typing indicator animation when processing

### Quick Actions (Above Input)
Suggested prompts that users can click:
- "Today's summary"
- "My open bugs"
- "P0 bugs across all projects"
- "Weekly team report"

### Report Cards
When the bot returns structured data, it renders as a card:
- Title + date range
- Stats grid (numbers with labels)
- Mini table or chart
- "View full report" and "Export" buttons

## Technical Approach

### Phase 1 — Template-Based (No AI)
- Pattern matching on user input
- Pre-built query templates that map to mock data
- Instant responses, no API calls
- Good enough for demo/MVP

### Phase 2 — AI-Powered
- Send user query + bug data context to Claude/OpenAI API
- Natural language understanding for complex queries
- Generate SQL-like filters from natural language
- Streaming responses for long answers

### Data Access
The chatbot has read access to:
- All bugs (with all fields)
- All projects and modules
- All team members and assignments
- Date-based aggregations

## Conversation Examples

**User:** "How many bugs were closed in March for TraceX Core?"
**Bot:** "In March 2026, **3 bugs** were closed in TraceX Core:
- BUG-112: Email notifications sent twice (closed Mar 28)
- BUG-113: CORS headers missing on error responses (closed Mar 29)
- BUG-103: Password reset email has broken link (completed Mar 30)

The overall resolution rate for March was **23%**. Would you like the full monthly report?"

---

**User:** "Who has the most open bugs?"
**Bot:** "Here's the current open bug distribution:

| Member | Open Bugs |
|--------|-----------|
| Divya | 5 |
| Arjun | 4 |
| Karthik | 4 |
| Pandiselvam | 2 |
| Sneha | 1 |

Divya has the highest load with **5 open bugs**, 2 of which are P0. Want to see her bug list?"

---

**User:** "Give me today's standup summary"
**Bot:** "**Daily Summary — April 6, 2026**

📊 **Across all projects:**
- 4 bugs moved to In Progress
- 2 bugs marked Complete (with proof)
- 1 new bug reported (P0)
- 33 total bugs, 11 still open

🔥 **Attention needed:**
- BUG-108: Bug status resets (P0, still in Todo)
- BUG-311: Gallery picker crashes (P0, still in Todo)

Want the full breakdown by project?"
