"""
API Views for Motor Monitoring
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .ml_service import ml_service


class HomeView(APIView):
    """
    GET /
    Home page - API info
    """
    
    def get(self, request):
        return Response({
            'name': 'Voltwise Motor Monitoring API',
            'version': '1.0',
            'endpoints': {
                'status': '/api/status/',
                'predict': '/api/predict/ (POST)',
                'websocket': 'ws://localhost:8000/ws/monitor/'
            },
            'frontend': 'http://localhost:5173'
        })


class PredictView(APIView):
    """
    POST /api/predict/
    Predict motor condition from sensor readings.
    """
    
    def post(self, request):
        try:
            current = float(request.data.get('current', 5))
            temperature = float(request.data.get('temperature', 50))
            vibration = float(request.data.get('vibration', 1))
            load = float(request.data.get('load', 50))
            voltage = float(request.data.get('voltage', 230))
            
            condition = ml_service.predict(current, temperature, vibration, load, voltage)
            color = ml_service.get_status_color(condition)
            
            response_data = {
                'condition': condition,
                'color': color,
                'readings': {
                    'current': current,
                    'temperature': temperature,
                    'vibration': vibration,
                    'load': load,
                    'voltage': voltage
                }
            }

            # Broadcast to WebSocket group
            from channels.layers import get_channel_layer
            from asgiref.sync import async_to_sync
            import time

            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                "motor_monitor",
                {
                    "type": "sensor_update",
                    "timestamp": time.time(),
                    "readings": response_data['readings'],
                    "prediction": {
                        "condition": condition,
                        "color": color
                    }
                }
            )
            
            return Response(response_data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class StatusView(APIView):
    """
    GET /api/status/
    Get system status.
    """
    
    def get(self, request):
        return Response({
            'model_ready': ml_service.is_model_ready(),
            'status': 'online'
        })
