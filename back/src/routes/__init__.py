from .dashboard import dashboard_bp
from .incidents import incidents_bp
from .incidents_agent import incidents_agent_bp
from .login import auth_bp
from .chat import chat_bp
from .post_mortem import postmortem_bp

all_blueprints = [dashboard_bp, incidents_bp, incidents_agent_bp, auth_bp, chat_bp, postmortem_bp]
