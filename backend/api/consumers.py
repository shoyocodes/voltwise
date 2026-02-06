"""
WebSocket Consumer for Real-Time Motor Monitoring
"""
import json
from channels.generic.websocket import AsyncWebsocketConsumer


class MotorMonitorConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer that handles group broadcasting for motor monitoring.
    It joins the 'motor_monitor' group to receive updates from API views.
    """
    
    async def connect(self):
        self.group_name = "motor_monitor"
        
        # Join group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        await self.accept()
    
    async def disconnect(self, close_code):
        # Leave group
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name
        )    
    async def sensor_update(self, event):
        """
        Handle 'sensor_update' events sent to the group.
        This sends the data to the actual WebSocket client.
        """
        # Send data to client
        await self.send(text_data=json.dumps({
            'type': 'sensor_update',
            'timestamp': event['timestamp'],
            'readings': event['readings'],
            'prediction': event['prediction']
        }))
    
    async def receive(self, text_data):
        """Handle incoming messages from client (e.g. ping)."""
        data = json.loads(text_data)
        if data.get('type') == 'ping':
            await self.send(text_data=json.dumps({'type': 'pong'}))
