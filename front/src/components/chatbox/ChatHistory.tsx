import { getMessages, type Conversation } from "@/api/chat";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import type { Message } from "./ChatBox";

interface ChatHistoryProps {
  showHistory: boolean;
  setShowHistory: React.Dispatch<React.SetStateAction<boolean>>;
  conversations: Conversation[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  setCurrentConversation: React.Dispatch<React.SetStateAction<Conversation | null>>;
  setIsLoadingMessageHistory: React.Dispatch<React.SetStateAction<boolean>>;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

export function ChatHistory({showHistory, setShowHistory, conversations, setMessages, setCurrentConversation, setIsLoadingMessageHistory, setIsLoading} : ChatHistoryProps) {  
  
  const handleConversationClick = async (conversation: Conversation) => {
    setShowHistory(false);
    setCurrentConversation(conversation);
    setIsLoading(true);
    setIsLoadingMessageHistory(true);
   try {
    const res = await getMessages(conversation.conversation_id);
    // Ensure all messages have IDs (in case backend doesn't provide them)
    const messagesWithIds = res.messages.map((msg, index) => ({
      ...msg,
      id: msg.id || `${msg.role}-${conversation.conversation_id}-${index}-${Date.now()}`,
    }));
    setMessages(messagesWithIds);
   }
   catch (error) {
    console.log(`Error retrieving and setting conversation id ${conversation.conversation_id} messages`)
   }
   finally {
    setIsLoadingMessageHistory(false);
    setIsLoading(false);
   }
  };
  
  return (
    <>    
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black z-40"
                onClick={() => setShowHistory(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 100, damping: 20 }}
              className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl border-l rounded-l-3xl z-50 overflow-hidden"
            >
              <div className="flex justify-between items-center px-4 py-3 border-b bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-800">
                  Chats
                </h2>
                <button
                  onClick={() => setShowHistory(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-3 overflow-y-auto h-[calc(100%-60px)]">
                {conversations.map((conversation) => (
                  <div
                    key={conversation.conversation_id}
                    className="border rounded-xl p-3 hover:bg-gray-50 cursor-pointer shadow-sm transition"
                    onClick={() => handleConversationClick(conversation)}
                  >
                    <p className="font-semibold text-gray-800">
                      {conversation.title}
                    </p>
                    <p className="text-sm font-medium text-gray-500">
                      {conversation.created_at}
                    </p>                    
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}