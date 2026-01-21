from flask import Blueprint, jsonify, request
from config.postgre import execute_query
from langchain_openai import ChatOpenAI
from config.firebase import require_auth, get_current_user
from datetime import datetime
from services.firebase import firebase_auth_service
import json
import os 

postmortem_bp = Blueprint('postmortem', __name__, url_prefix='/postmortem')

@postmortem_bp.route('/closed-incidents', methods=['GET'])
def get_closed_incidents():
    """Fetch Closed incidents with matching metric_name"""

    query = """
        SELECT 
            i.incident_id AS id,
            i.importance_level,
            l.metric_name,
            i.resolved_at,
            i.resolved_by
        FROM incident i
        INNER JOIN logs l ON i.row_key = l.row_key
        WHERE i.status = 'Closed'
        AND (has_postmortem IS NULL OR has_postmortem = FALSE)
        ORDER BY i.resolved_at DESC;
    """

    try:
        results = execute_query(query)

        if results is None:
            return jsonify({"success": False, "error": "Database query failed"}), 500

        incidents = [
            {
                "id": row['id'],
                "importance_level": row['importance_level'],
                "metric_name": row['metric_name'],
                "resolved_at": row['resolved_at'],
                "resolved_by": row['resolved_by']
            }
            for row in results
        ]

        return jsonify({"success": True, "incidents": incidents})

    except Exception as e:
        print(f"Error fetching closed incidents: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

@postmortem_bp.route('/check/<int:incident_id>', methods=['GET'])
def check_incident_exists(incident_id):
    """Check if a CLOSED incident exists"""

    query = """
        SELECT incident_id
        FROM incident
        WHERE incident_id = %s
          AND status = 'Closed'
          AND (has_postmortem IS NULL OR has_postmortem = FALSE)
        LIMIT 1;
    """

    result = execute_query(query, (incident_id,))

    return jsonify({
        "exists": bool(result),
        "incident_id": incident_id
    })

@postmortem_bp.route("/generate/<int:incident_id>", methods=["POST"])
def generate_postmortem(incident_id):
    """
    Generate a Post-Mortem draft using LLM based on incident logs.
    """

    # 1. Fetch logs for this incident (using execute_query)
    query = """
        SELECT 
            l.timestamp,
            l.metric_name,
            l.value,
            l.anomaly,
            l.status
        FROM incident i
        INNER JOIN logs l ON i.row_key = l.row_key
        WHERE i.incident_id = %s
        ORDER BY l.timestamp ASC;
    """

    rows = execute_query(query, (incident_id,))

    if not rows:
        return jsonify({"success": False, "error": "No logs found"}), 404

    # 2. Build logs text for prompt
    logs_text = "\n".join([
        f"[{row['timestamp']}] metric={row['metric_name']} value={row['value']} anomaly={row['anomaly']} status={row['status']}"
        for row in rows
    ])

    # 3. call LLM
    llm = ChatOpenAI(
        model="gpt-4o-mini",
        api_key=os.getenv("OPEN_AI_KEY"),
        base_url=os.getenv("OPEN_AI_BASE_URL"),
        temperature=0.3
    )

    prompt = f"""
    You are an Incident Analyst. Your job is to analyze and summarize an incident
    STRICTLY based on the logs provided below.

    ---------------------------
    LOG DATA
    ---------------------------
    {logs_text}

    IMPORTANT RULES:

    1. Use ONLY information from the logs.
    2. DO NOT assume infrastructure (no servers, DBs, microservices, APIs, queues, etc.)
    3. DO NOT invent timestamps — use ONLY timestamps present in logs.
    4. If something is missing, use: "Insufficient data in logs".

    ---------------------------
    METRIC DESCRIPTION RULE
    ---------------------------
    If logs lack human-readable context, generate a short generic description
    based **only** on metric_name. The description must:
    - be 1 sentence,
    - be generic,
    - not assume system architecture.

    ---------------------------
    IMPACT SUMMARY RULE (UPDATED)
    ---------------------------
    Generate a simple, generic impact summary based ONLY on:
    - the metric_name,
    - the anomaly flag,
    - and the pattern of values.

    Examples:
    - "Abnormal processing times may cause internal delays."
    - "Unusual number of attempts may indicate repeated failed operations."
    - "Unexpected behavior in completion events may affect process continuity."

    DO NOT mention users, SLAs, customers, downtime, or system components.

    If logs contain no meaningful pattern, output:
    "Insufficient data in logs".

    ---------------------------
    ROOT CAUSE RULE 
    ---------------------------
    Infer a possible cause ONLY from log patterns.
    Examples:
    - "Anomaly suggests the metric exceeded expected thresholds."
    - "Repeated spikes indicate irregular behavior."
    - "Abrupt value changes suggest unexpected system conditions."

    If the logs do not provide enough evidence, output:
    "Insufficient data in logs".

    ---------------------------
    RESOLUTION RULE
    ---------------------------
    - Use ONLY the final log timestamp.
    - Format: "Final event occurred at <timestamp>"
    - If no timestamp exists: "Insufficient data in logs"

    ---------------------------
    OUTPUT FORMAT (MUST BE VALID JSON)
    ---------------------------

    {{
    "incidentSummary": "Short summary of what happened, based strictly on logs.",
    "impactSummary": "",
    "timeline": [
        {{
        "timestamp": "",
        "event": "Short event derived only from metric_name, value, anomaly or status"
        }}
    ],
    "rootCause": "",
    "resolution": "",
    "preventiveActions": [
        "Action 1 based on patterns",
        "Action 2",
        "Action 3"
    ]
    }}

    Return ONLY valid JSON.
    """

    try:
        response = llm.invoke(prompt)
        content = response.content if hasattr(response, "content") else str(response)

        try:
            generated = json.loads(content)
        except:
            # Try to extract valid JSON if model adds extra text
            first = content.find("{")
            last = content.rfind("}")
            if first != -1 and last != -1:
                generated = json.loads(content[first:last+1])
            else:
                return jsonify({
                    "success": False,
                    "error": "Invalid JSON from LLM",
                    "raw": content
                }), 500

        return jsonify({
            "success": True,
            "incident_id": incident_id,
            "postmortem": generated
        })

    except Exception as e:
        print("Error generating postmortem:", str(e))
        return jsonify({"success": False, "error": str(e)}), 500


@postmortem_bp.route("/save", methods=["POST"])
@require_auth
def save_postmortem():
    data = request.get_json()
    print("Incoming POST data:", data)

    incident_id = data.get("incident_id")
    
    content = data.get("content")
    print("Incoming content:", content)

    if not incident_id or not content:
        return jsonify({"error": "incident_id and content are required"}), 400

    # current Firebase user from JWT
    current_user = get_current_user()
    if not current_user:
        return jsonify({"error": "User not authenticated"}), 401

    firebase_uid = current_user.get("uid") or current_user.get("user_id")
    user_email = current_user.get("email")

    if not firebase_uid:
        return jsonify({"error": "Invalid user data"}), 401
    
    # user id from database
    user_info = firebase_auth_service.get_user_by_uid(firebase_uid)
    if not user_info:
        return jsonify({"error": "User not found in database"}), 404
    
    db_user_id = user_info.get("user_id")

    # insert user_name and user_email into JSON
    content["user_id"] = db_user_id     
    content["user_email"] = user_email


    # Insert postmortem 
    query = """
        INSERT INTO postmortem (incident_id, content, created_by)
        VALUES (%s, %s::jsonb, %s)
        RETURNING postmortem_id;
    """

    try:
        result = execute_query(query, (
            incident_id,
            json.dumps(content),
            db_user_id    
        ))

        # generate report id
        postmortem_id = result["postmortem_id"]
        year = datetime.utcnow().year
        reportId = f"PM-{year}-{str(postmortem_id).zfill(3)}"

        # save report id inside JSON content
        content["reportId"] = reportId

        # update postmortem with report id in content
        update_content_query = """

            UPDATE postmortem
            SET content = %s::jsonb
            WHERE postmortem_id = %s;
        """

        execute_query(update_content_query, (
            json.dumps(content),
            postmortem_id
        ))
        print("Updated postmortem with reportId.")

        # query update incident to set has_postmortem = True
        update_query = """
            UPDATE incident 
            SET has_postmortem = TRUE
            WHERE incident_id = %s;
        """
        execute_query(update_query, (incident_id,))

        return jsonify({
            "success": True,
            "postmortem_id": result["postmortem_id"],
        }),201

    except Exception as e:
        print("Error saving postmortem:", e)
        return jsonify({"error": str(e)}), 500
    
@postmortem_bp.route("/list", methods=["GET"])

def list_postmortems():
    """List ALL Existing Postmortems"""
    query = """
        SELECT 
            p.postmortem_id,
            p.incident_id,
            p.content,
            p.created_at,
            u.email AS created_by
        FROM postmortem p
        INNER JOIN users u ON p.created_by = u.user_id
        ORDER BY p.created_at DESC;

    """

    results = execute_query(query)

    postmortems = []
    if results:
        for row in results:
            postmortems.append({
                "postmortem_id": row["postmortem_id"],
                "incident_id": row["incident_id"],
                "content": row["content"],
                "created_at": row["created_at"],
                "created_by": row["created_by"]
            })

    return jsonify({"success": True, "postmortems": postmortems})


