bind = "0.0.0.0:8000"
workers = 2

# If you allow applications to spin up, say 100 connections,
# you may run out of DB/cache/whatever connections.
# # Not to mention what happens if you allow 1000 connections.
# (the default for gevent/eventlet worker type in gunicorn)
# worker_class = 'gevent' 
# worker_connections = 100

timeout = 60
preload = True

loglevel = 'info'

# Application module
module = 'main:app'