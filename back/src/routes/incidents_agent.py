from flask import Blueprint, request, jsonify
import asyncio
import logging
import io
import sys
from contextlib import redirect_stdout, redirect_stderr
from langchain_openai import ChatOpenAI
from mcp_use import MCPAgent, MCPClient
import os
from datetime import datetime
from dotenv import load_dotenv, find_dotenv
from config.postgre import get_db_connection, return_db_connection
from config.firebase import require_auth, get_current_user
from services.firebase import firebase_auth_service

incidents_agent_bp = Blueprint('incidents_agent', __name__, url_prefix='/incidents_agent')

# Load environment variables
load_dotenv(find_dotenv())

def save_agent_execution(incident_id, execution_log, result, started_at, finished_at, escalated=False, user_id=None):
    """
    Save agent execution data to the database.
    
    Args:
        incident_id (int): The ID of the incident being analyzed
        execution_log (str): The complete raw log from the agent execution
        result (str): The result/output from the agent
        started_at (datetime): When the execution started
        finished_at (datetime): When the execution finished
        escalated (bool): Whether this execution was an escalation
        user_id (int, optional): The database user_id of the user who triggered the execution
    """
    connection = get_db_connection()
    if not connection:
        print("No database connection available for saving agent execution")
        return False
    
    try:
        cursor = connection.cursor()
        
        # Insert the agent execution record
        insert_query = """
        INSERT INTO agent_execution (incident_id, execution_log, result, started_at, finished_at, escalated, user_id)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(insert_query, (
            incident_id,
            execution_log,
            result,
            started_at,
            finished_at,
            escalated,
            user_id
        ))
        
        connection.commit()
        print(f"Agent execution saved to database for incident {incident_id} by user {user_id}")
        return True
        
    except Exception as e:
        print(f"Error saving agent execution to database: {e}")
        connection.rollback()
        return False
    finally:
        if connection:
            if cursor:
                cursor.close()
            return_db_connection(connection)

# Step 1: Get the absolute path to this file (.../back/src/routes/incidents_agent.py)
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))

# Step 2: Go two levels up → .../back (or /app in Docker)
BACK_DIR = os.path.dirname(os.path.dirname(CURRENT_DIR))

# Step 3: Join with 'server_data'
SERVER_PATH = os.path.join(BACK_DIR, "server_data")

# Docker fix: If we're in /app, use /app/server_data directly
if os.path.exists("/app/server_data"):
    SERVER_PATH = "/app/server_data"

CONFIG = {
    "mcpServers": {
        "filesystem": {
            "command": "npx",
            "args": [
                "-y",
                "@modelcontextprotocol/server-filesystem",
                SERVER_PATH
            ],
        },
        "slack": {
           "command": "npx",
           "args": [
                "-y",
                 "@modelcontextprotocol/server-slack"
             ],
            "env": {
                "SLACK_MCP_ADD_MESSAGE_TOOL": os.getenv("SLACK_MCP_ADD_MESSAGE_TOOL"),
                "SLACK_BOT_TOKEN": os.getenv("SLACK_BOT_TOKEN"),
                "SLACK_TEAM_ID": os.getenv("SLACK_TEAM_ID")
            }
        }
    }
}

# Helper function to create MCP agent
async def run_mcp_agent(prompt: str):
    # Capture stdout and stderr
    stdout_capture = io.StringIO()
    stderr_capture = io.StringIO()
    
    # Set up logging to capture mcp_use logs
    logger = logging.getLogger('mcp_use')
    logger.setLevel(logging.INFO)
    
    # Create a string handler to capture logs
    log_capture = io.StringIO()
    handler = logging.StreamHandler(log_capture)
    handler.setLevel(logging.INFO)
    formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    
    try:
        with redirect_stdout(stdout_capture), redirect_stderr(stderr_capture):
            client = MCPClient.from_dict(CONFIG)
            llm = ChatOpenAI(
                model="gpt-4o-mini",
                api_key=os.getenv("OPEN_AI_KEY"),
                base_url=os.getenv("OPEN_AI_BASE_URL"),
                stream_usage=True,
                temperature=0.3
            )
            agent = MCPAgent(llm=llm, client=client, max_steps=30, verbose=True)
            result = await agent.run(prompt)
            
            # Get captured logs
            logs = log_capture.getvalue()
            stdout_output = stdout_capture.getvalue()
            stderr_output = stderr_capture.getvalue()
            
            return {
                "result": result,
                "logs": logs,
                "stdout": stdout_output,
                "stderr": stderr_output
            }
    finally:
        # Clean up the handler
        logger.removeHandler(handler)


@incidents_agent_bp.route("/run-agent", methods=["POST"])
@require_auth
def run_agent_endpoint():
    """
    Example request:
    POST /run-agent
    Authorization: Bearer <jwt_token>
    {
        "prompt": "make a tree of the current directory",
        "incident_id": 123
    }
    
    Returns detailed execution information including logs, stdout, and stderr.
    Saves execution data to the database with the current user's user_id.
    """
    data = request.get_json()
    prompt = data.get("prompt", "")
    incident_id = data.get("incident_id")
    escalated = data.get("escalated", False)  # Default to False for backward compatibility
    
    if not prompt:
        return jsonify({"error": "Missing 'prompt' field"}), 400
    
    if not incident_id:
        return jsonify({"error": "Missing 'incident_id' field"}), 400

    # Get current user from JWT token
    current_user = get_current_user()
    if not current_user:
        return jsonify({"error": "User not authenticated"}), 401
    
    # Extract Firebase UID from JWT (stored as 'user_id' in JWT payload, but it's actually Firebase UID)
    firebase_uid = current_user.get('user_id') or current_user.get('uid')
    if not firebase_uid:
        return jsonify({"error": "Could not identify user"}), 401
    
    # Get database user_id from Firebase UID
    user_info = firebase_auth_service.get_user_by_uid(firebase_uid)
    if not user_info:
        return jsonify({"error": "User not found in database"}), 404
    
    db_user_id = user_info['user_id']
    
    # Record start time
    started_at = datetime.now()
    
    try:
        execution_info = asyncio.run(run_mcp_agent(prompt))
        
        # Record finish time
        finished_at = datetime.now()
        
        # Combine all logs into execution_log
        execution_log = f"STDOUT:\n{execution_info['stdout']}\n\nSTDERR:\n{execution_info['stderr']}\n\nLOGS:\n{execution_info['logs']}"
        
        # Save to database with user_id
        save_success = save_agent_execution(
            incident_id=incident_id,
            execution_log=execution_log,
            result=execution_info["result"],
            started_at=started_at,
            finished_at=finished_at,
            escalated=escalated,
            user_id=db_user_id
        )
        
        response_data = {
            "result": execution_info["result"],
            "logs": execution_info["logs"],
            "stdout": execution_info["stdout"],
            "stderr": execution_info["stderr"],
            "execution_saved": save_success,
            "started_at": started_at.isoformat(),
            "finished_at": finished_at.isoformat()
        }
        
        return jsonify(response_data)
        
    except Exception as e:
        # Record finish time even for errors
        finished_at = datetime.now()
        
        # Try to save error execution to database with user_id
        error_log = f"ERROR: {str(e)}\nStarted at: {started_at.isoformat()}\nFinished at: {finished_at.isoformat()}"
        save_agent_execution(
            incident_id=incident_id,
            execution_log=error_log,
            result=f"Error: {str(e)}",
            started_at=started_at,
            finished_at=finished_at,
            escalated=escalated,
            user_id=db_user_id
        )
        
        return jsonify({"error": str(e)}), 500


@incidents_agent_bp.route("/executions/<int:incident_id>", methods=["GET"])
def get_agent_executions(incident_id):
    """
    Get all agent executions for a specific incident.
    
    Returns the complete chronology of agent executions for the incident.
    """
    try:
        connection = get_db_connection()
        if not connection:
            return jsonify({"success": False, "error": "Database connection failed"}), 500
        
        cursor = connection.cursor()
        
        # Query to get all executions for the incident with user information, ordered by execution time
        query = """
        SELECT 
            ae.execution_id, 
            ae.incident_id, 
            ae.execution_log, 
            ae.result, 
            ae.started_at, 
            ae.finished_at, 
            ae.escalated, 
            ae.user_id,
            u.email as user_email
        FROM agent_execution ae
        LEFT JOIN users u ON ae.user_id = u.user_id
        WHERE ae.incident_id = %s
        ORDER BY ae.started_at DESC
        """
        
        cursor.execute(query, (incident_id,))
        results = cursor.fetchall()
        
        # Convert to list of dictionaries
        executions = []
        for row in results:
            executions.append({
                "execution_id": row[0],
                "incident_id": row[1],
                "execution_log": row[2],
                "result": row[3],
                "started_at": row[4].isoformat() if row[4] else None,
                "finished_at": row[5].isoformat() if row[5] else None,
                "escalated": row[6] if len(row) > 6 else False,
                "user_id": row[7] if len(row) > 7 else None,
                "user_email": row[8] if len(row) > 8 else None
            })
        
        return jsonify({
            "success": True,
            "executions": executions
        })
        
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        if connection:
            if cursor:
                cursor.close()
            return_db_connection(connection)