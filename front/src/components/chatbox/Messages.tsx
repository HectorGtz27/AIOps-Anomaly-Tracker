import { motion } from "framer-motion";
import { Plus, Loader2 } from "lucide-react";
import { ChartBarDefault } from "../charts/ChartBarDefault";
import { ChartLineDefault } from "../charts/ChartLineDefault";
import { TableChat } from "../charts/TableChat";
import type { Message } from "./ChatBox";
import { ChartRadialShape } from "../charts/ChartRadialShape";
import { ChartPieLabel } from "../charts/ChartPieLabel";
import { Button } from "@/components/ui/button";
import type { ChatResponse } from "@/api/chat";

type MessagesProps = {
  messages: Message[];
  isLoading: boolean;
  bottomRef: React.RefObject<HTMLDivElement | null>;
  isLoadingMessageHistory: boolean;
  onAddChartToDashboard?: (chartData: ChatResponse) => void;
};

export function Messages({
  messages,
  isLoading,
  bottomRef,
  isLoadingMessageHistory,
  onAddChartToDashboard,
}: MessagesProps) {
  return (
    <>
      {/* Mensajes */}
      {!isLoadingMessageHistory ? (
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-2 bg-gradient-to-b from-white to-gray-50">
          {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`inline-block max-w-[60%] px-4 py-2 rounded-2xl text-[15px] leading-snug shadow-sm ${
                    msg.role === "user"
                      ? "bg-gray-700 text-white rounded-br-none shadow-md"
                      : "bg-gray-100 text-gray-800 rounded-bl-none shadow-sm"
                  }`}
                  style={{ wordBreak: "break-word" }}
                >
                  {msg.role === "user" ? (
                    msg.content
                  ) : msg.role === "assistant" && msg.content.chart === "bar" ? (
                    <>
                      <div className="my-2">{msg.content.response}</div>

                      {/* Generative UI: Add to Dashboard button */}
                      {onAddChartToDashboard && (
                        <div className="my-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onAddChartToDashboard(msg.content)}
                            className="text-xs"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Add to Dashboard
                          </Button>
                        </div>
                      )}

                    <ChartBarDefault
                      title={msg.content.query_results.title}
                      shortDescription={msg.content.query_results.shortDescription}
                      chartData={msg.content.query_results.chartData}
                    />
                  </>
                ) : msg.role === "assistant" && msg.content.chart === "line" ? (
                  <>
                    <div className="my-2">{msg.content.response}</div>
                    {onAddChartToDashboard && (
                      <div className="my-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onAddChartToDashboard(msg.content)}
                          className="text-xs"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add to Dashboard
                        </Button>
                      </div>
                    )}
                    <ChartLineDefault
                      title={msg.content.query_results.title}
                      shortDescription={msg.content.query_results.shortDescription}
                      chartData={msg.content.query_results.chartData}
                    />
                  </>
                ) : msg.role === "assistant" && msg.content.chart === "radial" ? (
                  <>
                    <div className="my-2">{msg.content.response}</div>
                    {onAddChartToDashboard && (
                      <div className="my-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onAddChartToDashboard(msg.content)}
                          className="text-xs"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add to Dashboard
                        </Button>
                      </div>
                    )}
                    <ChartRadialShape
                      title={msg.content.query_results.title}
                      shortDescription={msg.content.query_results.shortDescription}
                      chartData={msg.content.query_results.chartData}
                    />
                  </>
                ) : msg.role === "assistant" && msg.content.chart === "pie" ? (
                  <>
                    <div className="my-2">{msg.content.response}</div>
                    {onAddChartToDashboard && (
                      <div className="my-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onAddChartToDashboard(msg.content)}
                          className="text-xs"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add to Dashboard
                        </Button>
                      </div>
                    )}
                    <ChartPieLabel
                      title={msg.content.query_results.title}
                      shortDescription={msg.content.query_results.shortDescription}
                      chartData={msg.content.query_results.chartData}
                    />
                  </>
                ) : (
                  <>
                    <div>{msg.content.response}</div>
                    {msg.content.chart === "none" && (
                      <TableChat rows={msg.content.query_results} />
                    )}
                  </>
                )}
              </div>
            </motion.div>
          ))}

          {/* Loading bubble */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-gray-100 text-gray-600 px-4 py-2 rounded-2xl rounded-bl-none shadow-sm inline-flex items-center gap-2">
                <div className="flex space-x-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:.15s]"></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:.3s]"></span>
                </div>
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>
      ) : (
        <div className="p-3 rounded-md">
          <div className="flex flex-col items-center gap-2 text-gray-600">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-sm">Loading Messages...</span>
          </div>
        </div>
      )}
    </>
  );
}
