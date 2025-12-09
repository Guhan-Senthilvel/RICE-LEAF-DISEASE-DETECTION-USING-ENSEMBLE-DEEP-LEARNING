from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
import numpy as np
import cv2
import os
# Import both model preprocessors
from tensorflow.keras.applications.efficientnet_v2 import preprocess_input as efficientnet_preprocess
from tensorflow.keras.applications.densenet import preprocess_input as densenet_preprocess

# Load BOTH expert models
EFFICIENTNET_PATH = os.path.join(os.path.dirname(__file__), "best_efficientnet_model.keras")
DENSENET_PATH = os.path.join(os.path.dirname(__file__), "best_densenet_model.keras")

print("Loading expert models...")
model_eff = tf.keras.models.load_model(EFFICIENTNET_PATH)
model_dense = tf.keras.models.load_model(DENSENET_PATH)
print("Models loaded successfully!")

# Class labels
class_names = [
    'bacterial_leaf_blight', 'brown_spot', 'healthy', 'leaf_blast', 'leaf_scald',
    'narrow_brown_spot', 'neck_blast', 'rice_hispa', 'sheath_blight', 'tungro'
]

app = Flask(__name__)
CORS(app)

def preprocess_for_model(image_bytes, model_type):
    """Preprocess the image differently based on the model type."""
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    if model_type == 'efficientnet':
        img_resized = cv2.resize(img, (300, 300))
        img_batch = np.expand_dims(img_resized, axis=0)
        return efficientnet_preprocess(img_batch)
    elif model_type == 'densenet':
        img_resized = cv2.resize(img, (224, 224))
        img_batch = np.expand_dims(img_resized, axis=0)
        return densenet_preprocess(img_batch)

@app.route("/predict", methods=["POST"])
def predict():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if not file:
        return jsonify({"error": "Empty file"}), 400

    try:
        image_bytes = file.read()
        
        # Preprocess for each model and get predictions
        img_eff = preprocess_for_model(image_bytes, 'efficientnet')
        probs_eff = model_eff.predict(img_eff)
        
        img_dense = preprocess_for_model(image_bytes, 'densenet')
        probs_dense = model_dense.predict(img_dense)
        
        # Average the predictions for the final ensemble result
        ensemble_probs = (probs_eff + probs_dense) / 2.0
        
        pred_class_index = np.argmax(ensemble_probs[0])
        prediction = class_names[pred_class_index]
        
        probabilities = {class_names[i]: float(ensemble_probs[0][i]) for i in range(len(class_names))}

        return jsonify({"prediction": prediction, "probabilities": probabilities})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
