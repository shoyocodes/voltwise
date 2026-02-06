"""
Voltwise Motor Condition ML Model - Training Script
Trains a Random Forest classifier and saves the model for production use.
"""
import numpy as np
import pandas as pd
import pickle
import os

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score

# Path for the custom user model (prioritized)
CUSTOM_MODEL_PATH = os.path.join(os.path.dirname(__file__), 'sensor_model.pkl')
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'motor_model.joblib')

def generate_training_data(samples=500):
    """Generate synthetic motor sensor data for training."""
    np.random.seed(42)
    
    current = np.random.uniform(2, 10, samples)        # Amperes
    temperature = np.random.uniform(30, 90, samples)   # Celsius
    vibration = np.random.uniform(0.1, 5, samples)     # Arbitrary units
    load = np.random.uniform(10, 100, samples)         # Percentage
    
    labels = []
    for i in range(samples):
        if load[i] < 30 and current[i] < 5:
            labels.append("Underloaded")
        elif current[i] < 7 and vibration[i] < 2 and temperature[i] < 70:
            labels.append("Normal")
        elif current[i] >= 7 and vibration[i] < 3:
            labels.append("Inefficient")
        else:
            labels.append("Fault-Risk")
    
    return pd.DataFrame({
        "Current": current,
        "Temperature": temperature,
        "Vibration": vibration,
        "Load": load,
        "Condition": labels
    })

def train_and_save_model():
    """Train the model and save to disk."""
    print("Generating training data...")
    data = generate_training_data(500)
    
    X = data[["Current", "Temperature", "Vibration", "Load"]]
    y = data["Condition"]
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.3, random_state=42
    )
    
    print("Training Random Forest model...")
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"Model Accuracy: {accuracy:.2%}")
    
    # Save model
    joblib.dump(model, MODEL_PATH)
    print(f"Model saved to: {MODEL_PATH}")
    
    return model, accuracy

def load_model():
    """Load the trained model from disk. Prioritizes the custom .pkl file."""
    if os.path.exists(CUSTOM_MODEL_PATH):
        print(f"Loading custom model from: {CUSTOM_MODEL_PATH}")
        try:
            with open(CUSTOM_MODEL_PATH, 'rb') as f:
                return pickle.load(f)
        except Exception as e:
            print(f"Pickle load failed, trying joblib: {e}")
            import joblib
            try:
                return joblib.load(CUSTOM_MODEL_PATH)
            except Exception as e2:
                print(f"Joblib load also failed: {e2}")
                # Fallback to default if both fail
            
    if not os.path.exists(MODEL_PATH):
        print("No saved model found. Training new model...")
        train_and_save_model()
        
    import joblib
    return joblib.load(MODEL_PATH)

def predict_condition(current, temperature, vibration, load, voltage=230):
    """
    Predict motor condition from sensor readings using the prioritized custom model.
    
    Args:
        current: Current in Amperes
        temperature: Temperature in Celsius
        vibration: Vibration level
        load: Load percentage (Used by default model, ignored by custom)
        voltage: Voltage in Volts (Required by custom model, default 230)
    
    Returns:
        Predicted condition: Normal, Underloaded, Inefficient, or Fault-Risk
    """
    model = load_model()
    
    # Check if this is the custom model (expects feature names)
    if hasattr(model, 'feature_names_in_'):
        # Prepare data with feature names to match user's model
        df = pd.DataFrame([{
            "Voltage (V)": voltage,
            "Current (A)": current,
            "Temperature (°C)": temperature,
            "Vibration (mm/s)": vibration
        }])
        pred = model.predict(df)[0]
        
        # Map integer predictions to labels if necessary
        # Assuming 0:Normal, 1:Underloaded, 2:Inefficient, 3:Fault-Risk
        label_map = {0: "Normal", 1: "Underloaded", 2: "Inefficient", 3: "Fault-Risk"}
        if isinstance(pred, (int, np.integer)):
            return label_map.get(pred, "Unknown")
        return pred
    
    # Fallback for the original synthetic model
    features = np.array([[current, temperature, vibration, load]])
    return model.predict(features)[0]

if __name__ == "__main__":
    # Run training when script is executed directly
    train_and_save_model()
