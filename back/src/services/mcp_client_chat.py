import os
from langchain_openai import ChatOpenAI
from mcp_use import MCPAgent, MCPClient
import asyncio

host = os.getenv('DB_HOST', 'host_here')
port = os.getenv('DB_PORT', '5432')
database = os.getenv('DB_NAME', 'db_name_here')
user = os.getenv('DB_USER', 'user_here')
password = os.getenv('DB_PASSWORD', "password")
sslmode = os.getenv('DB_SSLMODE', 'require') 

CONFIG = {
    "mcpServers": {
        "postgres": {
            "command": "uv",
            "args": [
                "run",
                "postgres-mcp",
                "--access-mode=restricted"
            ],
            "env": {
                "DATABASE_URI": f"postgres://{user}:{password}@{host}:{port}/{database}?sslmode={sslmode}"
            }
        }
    }
}


loop = asyncio.new_event_loop()
asyncio.set_event_loop(loop)

# This runs once when the module is imported
def init_singleton():
    client = MCPClient.from_dict(CONFIG)

    loop.run_until_complete(client.create_all_sessions())

    llm = ChatOpenAI(
        model="gpt-4o-mini",
        api_key=os.getenv("OPEN_AI_KEY"),
        base_url=os.getenv("OPEN_AI_BASE_URL"),
        stream_usage=True,
        temperature=0.3
    )

    agent = MCPAgent(
        llm=llm,
        client=client,
        max_steps=30,
        verbose=True,
        memory_enabled=False,
        auto_initialize=True
    )

    return agent

# Initialize once only
mcp_agent = init_singleton()
