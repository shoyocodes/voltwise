/*
  Voltwise - Real-Time Motor Monitoring
  ESP32 / ESP8266 Sensor Monitoring Sketch

  Reads Current, Temperature, and Vibration sensors and sends data to the Django
  API.
*/

#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h> // Use #include <ESP8266WiFi.h> for ESP8266

// --- WiFi Configuration ---
const char *ssid = "YOUR_WIFI_SSID";
const char *password = "YOUR_WIFI_PASSWORD";

// --- API Configuration ---
// Adjust to your computer's local IP address
const char *serverUrl = "http://192.168.1.XX:8000/api/predict/";

// --- Sensor Pins ---
const int PIN_CURRENT = 34;   // SCT-013 or similar
const int PIN_TEMP = 35;      // LM35 or DS18B20 (analog for simplicity)
const int PIN_VIBRATION = 32; // SW-420 or ADXL345

void setup() {
  Serial.begin(115200);

  // Connect to WiFi
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\n✅ WiFi Connected!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // 1. Read Sensors
    // Note: These are simplified readings. In production, use calibration
    // for Current (RMS) and Temp (Celsius conversion).
    float currentVal =
        analogRead(PIN_CURRENT) * (10.0 / 4095.0);             // Map to 0-10A
    float tempVal = analogRead(PIN_TEMP) * (100.0 / 4095.0);   // Map to 0-100C
    float vibVal = analogRead(PIN_VIBRATION) * (5.0 / 4095.0); // Map to 0-5
    float loadVal = (currentVal / 10.0) * 100.0; // Simplified Load %
    float voltVal =
        analogRead(33) * (300.0 / 4095.0); // New: Map Pin 33 to 0-300V

    // 2. Prepare JSON Payload
    StaticJsonDocument<256> doc;
    doc["current"] = currentVal;
    doc["temperature"] = tempVal;
    doc["vibration"] = vibVal;
    doc["load"] = loadVal;
    doc["voltage"] = voltVal;

    String jsonPayload;
    serializeJson(doc, jsonPayload);

    // 3. Send HTTP POST to Backend
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    Serial.print("Sending Data: ");
    Serial.println(jsonPayload);

    int httpResponseCode = http.POST(jsonPayload);

    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.print("HTTP Response code: ");
      Serial.println(httpResponseCode);
      Serial.print("Server says: ");
      Serial.println(response);
    } else {
      Serial.print("❌ Error in HTTP request: ");
      Serial.println(httpResponseCode);
    }

    http.end();
  }

  delay(1000); // Send data every 1 second
}
