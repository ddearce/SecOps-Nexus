
import { AIConfig } from "../types";
import { getClients, getExecutions, getLogs, getSchedules, getUsers, getActivityTemplates } from "./storageService";

export const sendMessageToAI = async (
  message: string,
  config: AIConfig,
  history: { role: 'user' | 'assistant' | 'system', content: string }[]
) => {
  
  // 1. Gather Context - Expanded for better answers
  const clients = getClients();
  const schedules = getSchedules();
  const users = getUsers();
  const templates = getActivityTemplates();
  const executions = getExecutions();
  const logs = getLogs();

  // Helper to map IDs to readable names
  const enrichedSchedules = schedules.map(s => {
      const client = clients.find(c => c.id === s.clientId)?.name || 'Unknown Client';
      const activity = templates.find(t => t.ID === s.templateId)?.Actividad || 'Unknown Activity';
      const user = users.find(u => u.id === s.assignedUserId)?.name || 'Unassigned';
      return {
          ...s,
          clientName: client,
          activityName: activity,
          assignedUserName: user
      };
  });

  const context = {
    system_info: {
        date: new Date().toISOString(),
        total_clients: clients.length,
        total_users: users.length
    },
    clients: clients.map(c => ({ name: c.name, industry: c.industry })),
    users: users.map(u => ({ name: u.name, role: u.role, email: u.email })),
    activity_definitions: templates.map(t => ({ id: t.ID, name: t.Actividad, description: t["Descripción de la Actividad"] })),
    active_schedules: enrichedSchedules, // This allows the AI to know future tasks
    recent_executions_summary: executions.slice(0, 10).map(e => ({ 
        status: e.status, 
        date: e.executionDate, 
        activity_id: e.templateId,
        findings_snippet: e.findings.substring(0, 50) + "..." 
    })),
    recent_logs: logs.slice(0, 10)
  };

  const systemPrompt = `You are a highly capable SecOps AI Assistant named "Nexus". 
  You have access to the live database context in JSON format below. 
  
  *** SYSTEM CONTEXT ***
  ${JSON.stringify(context)}
  **********************

  Use this context to answer questions. 
  - If asked about "future tasks" or "next tasks", look at the 'active_schedules' and calculate the next occurrence based on the 'startDate' and 'customFrequency' (Semanal=Weekly, Mensual=Monthly, etc) relative to the current date.
  - If asked about a specific client, filter the information relevant to them.
  - If asked about users, refer to the user list.
  - You can read logs and recent executions to summarize status.
  
  Be concise, professional, and helpful. Respond in Spanish unless asked otherwise.`;

  // 2. Prepare Messages
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: message }
  ];

  try {
    if (config.provider === 'cerebras') {
      const response = await fetch('https://api.cerebras.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          model: config.model || "qwen-3-235b-a22b-instruct-2507",
          stream: false,
          max_tokens: 2000,
          temperature: 0.7,
          top_p: 0.8,
          messages: messages
        })
      });
      
      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      return data.choices[0].message.content;

    } else if (config.provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          model: config.model || "gpt-4o",
          messages: messages
        })
      });

      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      return data.choices[0].message.content;

    } else if (config.provider === 'ollama') {
      const baseUrl = config.baseUrl || 'http://localhost:11434';
      // Ollama supports openai compatible endpoint at /v1
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: config.model || "llama3",
          messages: messages
        })
      });

      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      return data.choices[0].message.content;

    } else if (config.provider === 'gemini') {
      // Google Gemini REST API
      const apiKey = config.apiKey;
      const model = config.model || 'gemini-pro';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      
      // Convert messages format to Gemini format
      const contents = messages.filter(m => m.role !== 'system').map(m => ({
         role: m.role === 'assistant' ? 'model' : 'user',
         parts: [{ text: m.content }]
      }));
      
      // Prepend system instruction if supported or add to first user message
      if (messages[0].role === 'system') {
        if (contents.length > 0 && contents[0].role === 'user') {
            contents[0].parts[0].text = `System Instruction: ${messages[0].content}\n\n${contents[0].parts[0].text}`;
        }
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents })
      });

      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
    }

    throw new Error("Proveedor de IA no soportado");

  } catch (error: any) {
    console.error("AI Service Error:", error);
    return `Error de IA (${config.provider}): ${error.message}. Verifica tu configuración.`;
  }
};
