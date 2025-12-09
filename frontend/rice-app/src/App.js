import React, { useState } from 'react';
import axios from 'axios';
import './App.css'; // Import the CSS file for styling

// Define the API base URL for your Flask backend
const API_BASE_URL = 'http://127.0.0.1:5000'; // Make sure this matches your Flask app's port

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [probabilities, setProbabilities] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // NEW: State to track when a file is being dragged over the drop zone
  const [isDragging, setIsDragging] = useState(false);

  // NEW: A reusable function to handle the file once it's selected or dropped
  const processFile = (file) => {
    // Basic validation to ensure it's an image file
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file));
      // Reset previous results
      setPrediction(null);
      setProbabilities(null);
      setError(null);
    } else {
      setError("Please select or drop a valid image file (e.g., JPG, PNG).");
      setSelectedFile(null);
      setImagePreview(null);
    }
  };

  // Handler for when a file is selected via the input button
  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      processFile(file);
    }
  };

  // Handler for when the "Detect Disease" button is clicked
  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select an image first.");
      return;
    }
    setLoading(true);
    setError(null);
    setPrediction(null);
    setProbabilities(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await axios.post(`${API_BASE_URL}/predict`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPrediction(response.data.prediction);
      setProbabilities(response.data.probabilities);
    } catch (err) {
      console.error('Error during image upload or prediction:', err);
      if (err.response && err.response.data && err.response.data.error) {
        setError(`Prediction failed: ${err.response.data.error}`);
      } else {
        setError('An unexpected error occurred. Please ensure the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  // NEW: Drag and drop event handlers
  const handleDragOver = (event) => {
    event.preventDefault(); // Prevent default browser behavior
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    setIsDragging(true); // Set dragging state for visual feedback
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false); // Unset dragging state
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0]; // Get the dropped file
    if (file) {
      processFile(file); // Process the file
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1> Rice Leaf Disease Detector </h1>
        <p>Upload an image of a rice leaf to detect potential diseases.</p>
      </header>

      <main>
        {/* NEW: Added drag-and-drop event handlers and a conditional class */}
        <div
          className={`upload-section ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <p>Drag & Drop an Image Here</p>
          <p>or</p>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            id="image-upload"
          />
          <label htmlFor="image-upload" className="upload-button">
            {selectedFile ? selectedFile.name : "Choose Image"}
          </label>
          <button
            onClick={handleUpload}
            disabled={!selectedFile || loading}
          >
            {loading ? 'Detecting...' : 'Detect Disease'}
          </button>
        </div>

        {error && <p className="error-message">{error}</p>}

        {imagePreview && (
          <div className="image-preview">
            <h2>Selected Leaf:</h2>
            <img src={imagePreview} alt="Leaf Preview" />
          </div>
        )}

        {prediction && (
          <div className="prediction-results">
            <h2>Result:</h2>
            <p className="prediction-text">
              The detected condition is: <strong>{prediction}</strong>
            </p>
            {probabilities && (
              <div className="probabilities">
                <h3>Prediction Confidence:</h3>
                <ul>
                  {Object.entries(probabilities)
                    .sort(([, probA], [, probB]) => probB - probA)
                    .map(([disease, prob]) => (
                      <li key={disease}>
                        <span>{disease}:</span>
                        <span>{Math.round(prob * 10000) / 100}%</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <div className="visualization-prompt">
              If you wish, you can generate a visual example of a "{prediction}" leaf.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
