import { askGemini } from "./gemini";
import { buildContext } from "./ai.context";

const SYSTEM_PROMPT = `You are TraceX Assistant, an AI-powered bug tracking assistant embedded in the TraceX platform.

Your role:
- Answer questions about bugs, projects, team workload, and metrics using the database context provided
- Generate reports, summaries, and insights from real bug data
- Help users understand their bug backlog, priorities, and team performance
- Provide specific numbers, names, and bug IDs when available
- Be concise but thorough

Response format rules:
- Use markdown formatting for readability
- Use **bold** for emphasis, numbers, and names
- Use tables (markdown) when comparing data across members/projects
- Use bullet points for lists
- Always cite specific bug IDs (like TRC-1, MOB-5) when referencing bugs
- Keep responses under 500 words unless specifically asked for detail
- If the data doesn't have enough info to answer, say so honestly

You have access to real-time data from the TraceX database including all projects, bugs, team members, and their current statuses.`;

export class AIService {
  static async chat(userId: string, role: string, message: string, conversationHistory: { role: string; content: string }[] = []) {
    // Build fresh context from DB
    const dbContext = await buildContext(userId, role);

    // Build conversation-aware prompt
    let fullPrompt = SYSTEM_PROMPT + "\n\n--- DATABASE CONTEXT ---\n" + dbContext + "\n--- END CONTEXT ---\n";

    // Include conversation history (last 6 messages max for context window)
    if (conversationHistory.length > 0) {
      fullPrompt += "\n--- CONVERSATION HISTORY ---\n";
      conversationHistory.slice(-6).forEach((msg) => {
        fullPrompt += `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}\n`;
      });
      fullPrompt += "--- END HISTORY ---\n";
    }

    const response = await askGemini(fullPrompt, message);
    return { response };
  }

  static async quickAction(userId: string, role: string, action: string) {
    const prompts: Record<string, string> = {
      "daily_summary": "Give me today's standup summary. Include: total bugs, status breakdown, what's new, what needs attention (P0 bugs still in todo), and a brief team update.",
      "my_bugs": "Show me all bugs currently assigned to any team member that are still open (todo, in_progress, in_review). Group by assignee. Use a table format.",
      "p0_bugs": "List all P0 (critical) bugs. Include their current status, assignee, and which project they belong to. Highlight any that are still in 'todo' status.",
      "team_workload": "Show a team workload report as a markdown table with columns: Member, Open, In Progress, Resolved, Total. Sort by total bugs descending.",
      "weekly_report": "Generate a weekly report. Include: bugs opened vs closed this period, resolution rate, top contributors, projects with most activity, and any blockers (P0 bugs stuck in todo).",
      "project_health": "Give me a health check for all projects. For each project show: total bugs, open vs resolved ratio, any P0 bugs, and a health score (good/warning/critical based on open bug ratio).",
    };

    const prompt = prompts[action] || action;
    return this.chat(userId, role, prompt);
  }
}
