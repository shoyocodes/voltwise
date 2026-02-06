# STEP 1: Import required libraries
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, ConfusionMatrixDisplay

# STEP 2: Generate synthetic motor data
np.random.seed(42)

samples = 200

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

# STEP 3: Create DataFrame
data = pd.DataFrame({
    "Current": current,
    "Temperature": temperature,
    "Vibration": vibration,
    "Load": load,
    "Condition": labels
})

# STEP 4: Split features and labels
X = data[["Current", "Temperature", "Vibration", "Load"]]
y = data["Condition"]

# STEP 5: Train-test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, random_state=42
)

# STEP 6: Train Decision Tree model
model = DecisionTreeClassifier()
model.fit(X_train, y_train)

# STEP 7: Test the model
y_pred = model.predict(X_test)

# STEP 8: Accuracy
accuracy = accuracy_score(y_test, y_pred)
print("Model Accuracy:", accuracy)

# STEP 9: Confusion Matrix
cm = confusion_matrix(y_test, y_pred, labels=model.classes_)
disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=model.classes_)
disp.plot()
plt.title("Motor Operating Condition Classification")
plt.show()

# STEP 10: Bar chart of classified states
data["Condition"].value_counts().plot(kind="bar")
plt.xlabel("Motor Condition")
plt.ylabel("Number of Samples")
plt.title("Distribution of Motor Operating States")
plt.show()

