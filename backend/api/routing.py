"""
WebSocket URL Routing
"""
from django.urls import path
from .consumers import MotorMonitorConsumer

websocket_urlpatterns = [
    path('ws/monitor/', MotorMonitorConsumer.as_asgi()),
]
