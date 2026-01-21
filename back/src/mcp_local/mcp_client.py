import asyncio
from langchain_openai import ChatOpenAI
from mcp_use import MCPAgent, MCPClient
import sys, os
from dotenv import find_dotenv, load_dotenv

async def main():
    load_dotenv(find_dotenv())

    # Create configuration dictionary
    config = {"mcpServers": {
                "filesystem": {
                    "command": "npx",
                    "args": [
                        "-y",
                        "@modelcontextprotocol/server-filesystem",
                        "D:/Users/Hector/Tec/Planeacion de sistemas de software/RETO",
                    ]
                    }
                }
            }

    # Create MCPClient from configuration dictionary
    client = MCPClient.from_dict(config)

    # Create LLM
    llm = ChatOpenAI(model="gpt-4o-mini", api_key=os.getenv("OPEN_AI_KEY"), base_url=os.getenv("OPEN_AI_BASE_URL"), stream_usage=True, temperature=0.3)

    agent = MCPAgent(llm=llm, client=client, max_steps=30)

    # Run the query
    result = await agent.run(
        "make a tree of the current directory",
    )

    print(f"\nResult: {result}")

if __name__ == "__main__":
    print("Python executable:", sys.executable)
    print("sys.path:", sys.path)

    asyncio.run(main())