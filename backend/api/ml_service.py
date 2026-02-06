"""
ML Service - Loads model and provides prediction interface for the API.
"""
import os
import sys

# Add scripts directory to path
SCRIPTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'scripts')
sys.path.insert(0, SCRIPTS_DIR)

from motor import load_model, predict_condition, MODEL_PATH

class MotorMLService:
    """Service class for motor condition predictions."""
    
    _instance = None
    _model = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._model is None:
            self._model = load_model()
    
    def predict(self, current, temperature, vibration, load, voltage=230):
        """Get motor condition prediction."""
        return predict_condition(current, temperature, vibration, load, voltage)
    
    def get_status_color(self, condition):
        """Get status color for UI."""
        colors = {
            "Normal": "#22c55e",       # green
            "Underloaded": "#3b82f6",  # blue
            "Inefficient": "#f59e0b",  # amber
            "Fault-Risk": "#ef4444"    # red
        }
        return colors.get(condition, "#6b7280")
    
    def is_model_ready(self):
        """Check if model is loaded."""
        return os.path.exists(MODEL_PATH)

# Singleton instance
ml_service = MotorMLService()
