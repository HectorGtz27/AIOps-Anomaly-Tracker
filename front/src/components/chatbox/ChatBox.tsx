"use client";
import { useState, useEffect, useRef } from "react";
import { Clock, SquarePen } from "lucide-react";
import { motion } from "framer-motion";
import {
  ChatForm
} from "@/components/ui/chat";
import { MessageInput } from "@/components/ui/message-input";
import {
  type Conversation,
  getChatResponse,
  type ChatResponse,
  type ChatChartResponse,
  getConversations,
  createMessages,
  createConversation,
} from "@/api/chat";
import { Messages } from "./Messages";
import { ChatHistory } from "./ChatHistory";

export type UserMessage = {
  id: string;
  role: "user";
  content: string;
};

export type AssistantMessage = {
  id: string;
  role: "assistant";
  content: ChatChartResponse;
};

export type Message = UserMessage | AssistantMessage;

type ChatBoxProps = {
  /** Optional callback for Generative UI integration */
  onAddChartToDashboard?: (chartData: ChatChartResponse) => void;
};

export function ChatBox({ onAddChartToDashboard }: ChatBoxProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [conversations, SetConversations] = useState<Conversation[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [currentConversation, setCurrentConversation] =
    useState<Conversation | null>(null);
  const [isLoadingMessageHistory, setIsLoadingMessageHistory] =
    useState<boolean>(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const results = await getConversations();
        SetConversations(results.conversations);
      } catch (error) {
        console.log(error);
      }
    };

    fetchConversations();
  }, []);

  const handleSend = async (e: any) => {
    e.preventDefault();
    if (isLoading) return;
    if (!input.trim()) return;

    const newUserMessage: UserMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setInput("");
    setIsLoading(true);

    let conversationId = currentConversation?.conversation_id;

    if (!conversationId) {
      setCurrentConversation({ title: "", conversation_id: 0, created_at: "" });
      const newConversation = await createConversation(input.trim());
      setCurrentConversation(newConversation);
      SetConversations((prev) => [newConversation, ...prev]);
      conversationId = newConversation.conversation_id;
    }

    try {
      const response = await getChatResponse(input.trim());

      const newAssistantMessage: AssistantMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response,
      };

      setMessages((prev) => [...prev, newAssistantMessage]);

      // Save to database
      createMessages(conversationId, newAssistantMessage, newUserMessage);
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewConversation = () => {
    setInput("");
    setCurrentConversation(null);
    setMessages([]);
  };

  const handlePredefinedQuestion = async (question: string) => {
    const newUserMessage: UserMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: question,
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      setCurrentConversation({title: "", conversation_id: 0, created_at: "" });
      const newConversation = await createConversation(question);
      setCurrentConversation(newConversation);
      SetConversations((prev) => [newConversation, ...prev]);

      const response = await getChatResponse(question);
      const newAssistantMessage: AssistantMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response
      };

      setMessages((prev) => [...prev, newAssistantMessage]);

      // insert messages into db
      createMessages(newConversation.conversation_id, newAssistantMessage, newUserMessage);
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-full">
      {/* Contenedor del chat */}
      <div className="flex flex-col justify-between w-full h-full bg-white border rounded-3xl shadow-md shadow-gray-100 overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center px-8 pt-4 pb-2">
          <h2 className="text-lg font-medium text-gray-800">
            {currentConversation ? currentConversation.title : "Chat With AI"}
          </h2>

          <div className="flex gap-3">
            <button
              onClick={() => handleNewConversation()}
              className={`bg-[#8EC63F] hover:bg-[#7BB836] text-white p-3 rounded-full shadow-md transition ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
              disabled={isLoading}
            >
              <SquarePen />
            </button>

            <button
              onClick={() => setShowHistory(true)}
              className={`bg-[#8EC63F] hover:bg-[#7BB836] text-white p-3 rounded-full shadow-md transition ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
              disabled={isLoading}
            >
              <Clock className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Initial View */}
        {!currentConversation ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center w-full justify-center flex-1 text-center p-8"
          >
            <div className="bg-gradient-to-br from-[#A5E866] to-[#8EC63F] rounded-full h-20 w-20 mb-5 shadow-md shadow-[#8EC63F]/40" />
            <h1 className="text-2xl font-semibold text-gray-800 mb-1">
              Welcome
            </h1>
            <p className="text-gray-500 mb-8 text-sm">
              Start by choosing a question or typing your own message below.
            </p>

            {/* Suggested Questions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-5xl">
              {[
                "Give me a bar chart with the top 5 of the sum of the values for each type of metric",
                "Can you create a line chart of the value of the PROCESS_Time metric over time?",
                "Tell me all the different metric names and their average value",
              ].map((q, i) => (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handlePredefinedQuestion(q)}
                  className="border rounded-xl p-4 bg-white text-gray-700 hover:shadow-md shadow-sm transition text-sm text-left"
                >
                  {q}
                </motion.button>
              ))}
            </div>
          </motion.div>
        ) : (
          <Messages
            messages={messages}
            isLoading={isLoading}
            bottomRef={bottomRef}
            isLoadingMessageHistory={isLoadingMessageHistory}
            /** Pass Generative UI callback */
            onAddChartToDashboard={
              onAddChartToDashboard as unknown as (chartData: ChatResponse) => void
            }
          />
        )}
        <div className="border-t bg-gray-50 px-6 py-3 shadow-inner">
          <ChatForm handleSubmit={handleSend} isPending={isLoading}>
            {({ files, setFiles }) => (
              <MessageInput
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a message..."
                files={files}
                setFiles={setFiles}
                isGenerating={isLoading}
                className="w-full"
              />
            )}
          </ChatForm>
        </div>
      </div>

      {/* Chat History Drawer */}
      <ChatHistory
        showHistory={showHistory}
        setShowHistory={setShowHistory}
        conversations={conversations}
        setMessages={setMessages}
        setCurrentConversation={setCurrentConversation}
        setIsLoadingMessageHistory={setIsLoadingMessageHistory}
        setIsLoading={setIsLoading}
      />
    </div>
  );
}
