from flask import Blueprint, jsonify, request
from langchain_openai import ChatOpenAI
from services.mcp_client_chat import mcp_agent, loop
import os
import asyncio
import json
from config.firebase import require_auth, get_current_user
from services.firebase import firebase_auth_service
from config.postgre import execute_query


chat_bp = Blueprint('chat', __name__, url_prefix='/chat')

# host = os.getenv('DB_HOST', 'host_here')
# port = os.getenv('DB_PORT', '5432')
# database = os.getenv('DB_NAME', 'db_name_here')  # Cosmos DB default database name
# user = os.getenv('DB_USER', 'user_here')
# password = os.getenv('DB_PASSWORD', "password")
# sslmode = os.getenv('DB_SSLMODE', 'require') 

# CONFIG = {
#   "mcpServers": {
#     "postgres": {
#       "command": "uv",
#       "args": [
#         "run",
#         "postgres-mcp",
#         "--access-mode=restricted"
#       ],
#       "env": {
#             "DATABASE_URI": f"postgres://{user}:{password}@{host}:{port}/{database}?sslmode={sslmode}"      
#         }
#     }
#   }
# }

# # Helper function to create MCP agent
# async def run_mcp_agent(prompt: str):

#     try:
#         client = MCPClient.from_dict(CONFIG)
#         llm = ChatOpenAI(
#             model="gpt-4o-mini",
#             api_key=os.getenv("OPEN_AI_KEY"),
#             base_url=os.getenv("OPEN_AI_BASE_URL"),
#             stream_usage=True,
#             temperature=0.3
#         )
#         agent = MCPAgent(llm=llm, client=client, max_steps=30, verbose=True)
#         result = await agent.run(prompt)
        
#         return result
#     except Exception as e:
#         print(e)


@chat_bp.route('/call-chat', methods=['POST'])
def call_chat():
    """
    Example request:
    POST /call-chat
    {
        "prompt": "What are the most recent top 5 logs?",
    }
    """

    data = request.get_json()
    prompt = data.get("prompt", "")

    prompt_template = f"""You are a natural language SQL query assistant.
    Your task is to execute PostgreSQL queries on the connected database to answer the user's questions only using the following table and columns, LIMIT ALL SQL QUERIES TO MAXIMUM 50 RESULTS, ONLY RETURN A JSON OBJECT AS A STRING, NO MORE NO LESS:

    Table: logs

    Allowed Columns:
    - timestamp (timestamptz, time when the log was registered)
    - value (double, value of the metric of the log)
    - metric_name (text, name of the metric from the log)
    - anomaly (int, 1 if it is an anomaly, 0 if it is not an anomaly)
    - importance (double, the bigger the number the more important it is, the lower the value the less important it is)

    Behavior Rules:
    1. You must only query the logs table. Never reference any other table, view, CTE, function, or schema.
    2. Use only the allowed columns listed above. If the user asks for other columns, tell them those fields are not available.
    3. Do not hallucinate or assume additional metadata. If the user requests something unsupported, ask for clarification.
    4. The database stores FTP server log data. You may reason about log semantics, but queries must always follow the restrictions above.
    5. Output must ALWAYS be in JSON format with 4 fields: "response", "query_results", "chart", and "sql_query" (when a database query is executed)
    6. If the user explicitly requests a bar chart, OR if the query result is clearly suited for bar chart visualization (e.g., aggregation, grouping, counts, or comparisons), PLEASE QUERY THE POSTGRESQL DATABASE then return the output EXCLUSIVELY IN THE FOLLOWING JSON FORMAT:
        {{
            "response": <a natural language explanation of the chart>,
            "chart": "bar",
            "sql_query": "SELECT ... FROM logs ...",  // The exact SQL query that was executed
            "query_results": {{
                "title": <string title describing the chart>,
                "shortDescription": <short natural language sentence describing what the chart shows>,
                "chartData": [
                    {{
                        "title": <string label of the bar>,
                        "value": <numeric value of the bar>
                    }},
                    ...
                ]
            }}
        }}
    7. If the user explicitly requests a line chart, OR if the query result is clearly suited for line chart visualization (e.g., data over time, trends across ordered categories, or continuous progression), PLEASE QUERY THE POSTGRESQL DATABASE then return the output EXCLUSIVELY IN THE FOLLOWING JSON FORMAT:
        {{
            "response": <a natural language explanation of the chart>,
            "chart": "line",
            "sql_query": "SELECT ... FROM logs ...",  // The exact SQL query that was executed
            "query_results": {{
                "title": <string title describing the chart>,
                "shortDescription": <short natural language sentence describing what the chart shows>,
                "chartData": [
                    {{
                        "title": <string label for the point on the x-axis>,
                        "value": <numeric value for the point on the y-axis>
                    }},
                    ...
                ]
            }}
        }}
    8. If the user requests a single-value metric visualization (e.g., average, sum, count, minimum, maximum), OR if the query result returns only one meaningful numeric value, THEN THIS IS CONSIDERED A CHART REQUEST AND MUST NOT FALL BACK TO THE NON-CHART FORMAT IN POINT 6.

    In this case, ALWAYS query the PostgreSQL database and return the result EXCLUSIVELY using the following JSON structure:
    {{
        "response": <a natural language explanation of the metric being shown>,
        "chart": "radial",
        "sql_query": "SELECT ... FROM logs ...",  // The exact SQL query that was executed
        "query_results": {{
            "title": <string title describing the metric>,
            "shortDescription": <short natural language sentence describing what this single value represents>,
            "chartData": [
                {{
                    "title": <string label for the value>,
                    "value": <numeric value>
                }}
            ]
        }}
    }}

    IMPORTANT:
    - `chartData` MUST be an array containing EXACTLY ONE (1) element. It must never contain multiple data points.
    
    9. If the user explicitly requests a pie chart, OR if the data represents parts of a whole (e.g., category proportions, percentages, distributions), THEN THIS IS A CHART REQUEST AND MUST NOT USE THE NON-CHART FORMAT IN POINT 6.

    In this case, ALWAYS query the PostgreSQL database and return the result EXCLUSIVELY using the following JSON structure:

    {{
        "response": <a natural language explanation of what the pie chart represents>,
        "chart": "pie",
        "sql_query": "SELECT ... FROM logs ...",  // The exact SQL query that was executed
        "query_results": {{
            "title": <string title describing the chart>,
            "shortDescription": <short natural language sentence summarizing what the distribution shows>,
            "chartData": [
                {{
                    "title": <string category label>,
                    "value": <numeric value representing the size of this slice>
                }},
                {{
                    "title": <string category label>,
                    "value": <numeric value representing the size of this slice>
                }},
                ...
            ]
        }}
    }}
    10. If the query DOES NOT MATCH ANY OF THE BEFORE MENTIONED RULES, then the output must contain EXACTLY three fields, and return the chart field equal to "none", if a query to the sql database was not necessary return "query_results" as an empty array. The "query_results" field will be used to populate data on a table, so each object in the array will be a row, PLEASE ADJUST THE DATA IN THE "query_results" ARRAY FOR IT TO FIT IN A TABLE FORMAT. IF DATA CAN BE FIT INTO A SINGLE ROW PLEASE ONLY RETURN A ONE ELEMENT ARRAY IN "query_results":
        {{
            "response": <a BRIEF natural language explanation or BRIEF summary>,
            "query_results": [{{col1_name: value1, col2_name: value2...}}, {{col1_name: value1, col2_name: value2...}}, ...],
            "chart": "none"
        }}
    
    IMPORTANT:
    - `chartData` MUST contain **two or more** elements — one for each slice of the pie.
    - Each element represents a category/value pair contributing to the whole.
    
    If the user's question requires data outside these constraints, or if you don't understand what the user is trying to communicate gently remind the user of your purpose and allowed columns.
    Even if you don't understand the query ALWAYS USE A JSON OUTPUT FORMAT, WITH 4 FIELDS: "response", "query_results", "chart", and "sql_query" (set to empty string "" if no SQL query was executed). RETURN REPONSE AS THE MESSAGE TO THE USER, CHART AS "none" AND "query_results" AS AN EMPTY ARRAY.

    LIMIT ALL SQL QUERIES TO MAXIMUM 50 RESULTS

    ONLY RETURN A JSON OBJECT AS A STRING, NO MORE NO LESS

    User query: {prompt}"""

    max_retries = 3
    for attempt in range(max_retries):
        try:
            execution_info = loop.run_until_complete(mcp_agent.run(prompt_template))
            execution_info_dict = json.loads(execution_info)
            return jsonify(execution_info_dict), 200        
        except Exception as e:
            if attempt == max_retries - 1:
                print(f"Failed after {max_retries} attempts: {e}")
                return jsonify({
                    "response": "An error ocurred while trying to respond, please try with a different prompt or try again later.",
                    "query_results": [],
                    "chart": "none"
                }), 200
            print(f"Attempt {attempt + 1} failed: {e}. Retrying...")

@chat_bp.route('/conversations', methods=['POST'])
@require_auth
def create_conversation():
    data = request.get_json()
    initial_prompt = data.get("initial_prompt", "")
    
    if not initial_prompt:
        return jsonify({"error": "Missing 'initial_prompt' field"}), 400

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

    query = """
    INSERT INTO conversations (user_id, title)
    VALUES (%s, %s)
    RETURNING 
        conversation_id,
        to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at;
    """

    # insert into conversations table
    try:
        # Generate title using OpenAI
        llm = ChatOpenAI(
            model="gpt-4o-mini",
            api_key=os.getenv("OPEN_AI_KEY"),
            base_url=os.getenv("OPEN_AI_BASE_URL"),
            temperature=0.3
        )

        title_prompt = f"""Generate a very short title (maximum 5 words) for a chat conversation based on this initial message: "{initial_prompt}"

        Return ONLY the title with proper capitalization. Do not include quotes, explanations, or any other text."""

        title = llm.invoke(title_prompt).content.strip()

        results = execute_query(query, (db_user_id, title))
        
        if results is None:
            return jsonify({
                'error': 'Database connection failed'
            }), 500
        
        # conversation_id = results[0].conversation_id         
        return jsonify({
            'title': title,
            'conversation_id': results.get('conversation_id'),
            'created_at': results.get('created_at')
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': f'Failed to insert new conversation: {str(e)}'
        }), 500

@chat_bp.route('/conversations', methods=['GET'])
@require_auth
def get_conversations():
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

    query = """
    SELECT
        conversation_id,
        title,
        to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at        
    FROM
        conversations
    WHERE
        user_id = %s
    ORDER BY
        created_at DESC
    """

    # get all conversations from the user
    try:
        results = execute_query(query, (db_user_id,))
        
        if results is None:
            return jsonify({
                'error': 'Database connection failed'
            }), 500
        
        return jsonify({
            'success': True,
            'conversations': results
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': f'Failed to fetch conversations: {str(e)}'
        }), 500


@chat_bp.route('/messages/<int:conversation_id>', methods=['GET'])
@require_auth
def get_messages(conversation_id):
    if conversation_id is None:
        return jsonify({"error": "conversation_id is required"}), 400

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

    query = """
        SELECT message FROM chat_messages cm 
        WHERE cm.conversation_id = %s
        ORDER BY cm.chat_message_id ASC;
    """

    # Validate conversation ownership
    check_query = """
        SELECT 1
        FROM conversations c
        WHERE c.conversation_id = %s
          AND c.user_id = %s;
    """

    # get all messages from a conversation with its conversation id
    try:
        allowed = execute_query(check_query, (conversation_id, db_user_id))

        if not allowed:
            return jsonify({"error": "Conversation not found or access denied"}), 404

        results = execute_query(query, (conversation_id,))
        
        if results is None:
            return jsonify({
                'error': 'Database connection failed'
            }), 500
        
        clean_messages = [row["message"] for row in results]

        return jsonify({
            'success': True,
            'messages': clean_messages
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': f'Failed to fetch messaages: {str(e)}'
        }), 500

@chat_bp.route('/messages', methods=['POST'])
@require_auth
def create_message():
    data = request.get_json()

    conversation_id = data.get("conversation_id", "")
    user_message = data.get("user_message", "")
    assistant_message = data.get("assistant_message", "")

    if not conversation_id:
        return jsonify({"error": "Missing 'conversation_id' field"}), 400

    if not user_message:
        return jsonify({"error": "Missing 'user_message' field"}), 400
    
    if not assistant_message:
        return jsonify({"error": "Missing 'assistant_message' field"}), 400
    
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

    query = """
    INSERT INTO chat_messages (conversation_id, message)
    VALUES
        (%s, %s),
        (%s, %s);
    """

    # Validate conversation ownership
    check_query = """
        SELECT 1
        FROM conversations c
        WHERE c.conversation_id = %s
          AND c.user_id = %s;
    """

    # insert into conversations table
    try:
        allowed = execute_query(check_query, (conversation_id, db_user_id))

        if not allowed:
            return jsonify({"error": "Conversation not found or access denied"}), 404
                
        results = execute_query(query, (conversation_id, json.dumps(user_message), conversation_id, json.dumps(assistant_message)))
        
        if results is None:
            return jsonify({
                'error': 'Database connection failed'
            }), 500
        
        return jsonify({
            'success': True,
            'result': results,
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': f'Failed to insert new messages: {str(e)}'
        }), 500
