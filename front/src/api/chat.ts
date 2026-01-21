import type { Row } from '@/components/charts/TableChat';
import type { UserMessage, Message, AssistantMessage } from '@/components/chatbox/ChatBox';
import type { chatChartProps } from '@/interfaces/chat-charts';
import { authService } from '@/services/auth';

export interface ChatResponse {
  chart: string
  query_results: any
  response: string
  sql_query?: string  // SQL query that was executed (optional for backward compatibility)
}

export interface ChatErrorResponse {
  error: string;
}

export interface Conversation {
  conversation_id: number;
  title: string;
  created_at: string;
}

export interface ConversationResponse {
  conversations: Conversation[];
  success: boolean;
}

export interface MessagesResponse {
  messages: Message[];
  success: boolean;
}

export type ChatChartResponse<T extends Row = Row> =
  | {
      response: string;
      chart: "none";
      query_results: T[];
    }
  | {
      response: string;
      chart: "bar" | "line" | "pie" | "radial";
      query_results: chatChartProps;
};

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000'


function isChatChartResponse(obj: any): obj is ChatChartResponse {
  if (!obj || typeof obj !== "object") return false;
  if (typeof obj.response !== "string") return false;
  if (typeof obj.chart !== "string") return false;

  // ---- Case 1: chart === "none" ----
  if (obj.chart === "none") {
    // query_results must be an array (empty or array of objects)
    if (!Array.isArray(obj.query_results)) return false;

    // elements must be objects (Rows)
    return obj.query_results.every(
      (item: any) => item && typeof item === "object"
    );
  }

  // ---- Case 2: chart is a chart type ----
  const validCharts = ["bar", "line", "pie", "radial"];
  if (validCharts.includes(obj.chart)) {
    const qr = obj.query_results;

    if (!qr || typeof qr !== "object") return false;

    return (
      typeof qr.title === "string" &&
      typeof qr.shortDescription === "string" &&
      Array.isArray(qr.chartData) &&
      qr.chartData.length > 0 &&
      qr.chartData.every(
        (d: any) =>
          d &&
          typeof d === "object" &&
          typeof d.value === "number" &&
          typeof d.title === "string"
      )
    );
  }

  return false;
}


export async function getChatResponse(prompt: string): Promise<ChatChartResponse> {
  let attempts = 0;
  const maxAttempts = 3;
  const RETRY_DELAY = 500; // ms

  while (attempts < maxAttempts) {
    try {
      attempts++;

      const response = await fetch(`${API_URL}/chat/call-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      // Check if response is JSON before parsing
      const contentType = response.headers.get('content-type');
      const isJson = contentType && contentType.includes('application/json');

      if (!response.ok) {
        // Handle 429 rate limit errors
        if (response.status === 429) {
          if (isJson) {
            try {
              const errorData: ChatErrorResponse = await response.json();
              throw new Error(errorData.error || errorData.message || "Too many requests. Please wait a minute and try again.");
            } catch (jsonError) {
              throw new Error("Too many requests. Please wait a minute and try again.");
            }
          } else {
            throw new Error("Too many requests. Please wait a minute and try again.");
          }
        }
        
        // Handle other errors
        if (isJson) {
          try {
            const errorData: ChatErrorResponse = await response.json();
            throw new Error(errorData.error || "Failed to get chat response");
          } catch (jsonError) {
            throw new Error(`Server error: ${response.status} ${response.statusText}`);
          }
        } else {
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }
      }

      if (!isJson) {
        throw new Error("Server returned an invalid response format");
      }

      const data = await response.json();

      if (!isChatChartResponse(data)) {
        throw new Error("Invalid response format for ChatChartResponse");
      }

      return data; // SUCCESS

    } catch (error) {
      if (attempts >= maxAttempts) {
        return {
          response: "An error ocurred while trying to respond, please try with a different prompt or try again later.",
          chart: "none",
          query_results: []
        };
      }

      await new Promise(res => setTimeout(res, RETRY_DELAY));
    }
  }

  // Should not reach here
  throw new Error("Unexpected error in getChatResponse retry loop.");
}

export async function getConversations(): Promise<ConversationResponse> {
  const response = await fetch(`${API_URL}/chat/conversations`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authService.getJwtToken()}` || ''
    },
  })

  if (!response.ok) {
    const errorData: ChatErrorResponse = await response.json()
    throw new Error(errorData.error || 'Failed to fetch conversations')
  }

  const data: ConversationResponse = await response.json()
  return data
}

export async function getMessages(conversation_id: number): Promise<MessagesResponse> {
  const response = await fetch(`${API_URL}/chat/messages/${conversation_id}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authService.getJwtToken()}` || ''
    },
  })

  if (!response.ok) {
    const errorData: ChatErrorResponse = await response.json()
    throw new Error(errorData.error || `Failed to fetch messages from the conversation id ${conversation_id}`)
  }

  const data: MessagesResponse = await response.json()
  return data
}

export async function createMessages(conversation_id: number, assistant_message: AssistantMessage, user_message: UserMessage): Promise<void> {
  const response = await fetch(`${API_URL}/chat/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authService.getJwtToken()}` || ''
    },
    body: JSON.stringify({ 
      conversation_id: conversation_id,
      assistant_message: assistant_message,
      user_message: user_message
    }),
  })

  if (!response.ok) {
    const errorData: ChatErrorResponse = await response.json()
    throw new Error(errorData.error || 'Failed to insert messages into db')
  }
}

export async function createConversation(initial_prompt: string): Promise<Conversation> {
  const response = await fetch(`${API_URL}/chat/conversations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authService.getJwtToken()}` || ''
    },
    body: JSON.stringify({ 
      initial_prompt: initial_prompt,
    }),
  })

  if (!response.ok) {
    const errorData: ChatErrorResponse = await response.json()
    throw new Error(errorData.error || 'Failed to create conversation in db')
  }
  
  const data: Conversation = await response.json()
  return data
}