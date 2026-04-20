from pathlib import Path
import logging
import pickle

from flask import Flask, jsonify, render_template, request
import numpy as np

try:
    import pandas as pd
except ImportError:
    pd = None

app = Flask(__name__)
app.logger.setLevel(logging.INFO)

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / 'model.pkl'
ENCODER_PATH = BASE_DIR / 'encoder.pkl'
FEATURE_ORDER = ['location', 'online_order', 'book_table', 'cost']


def _unpack_artifact(artifact):
    if isinstance(artifact, dict):
        model = artifact.get('model') or artifact.get('pipeline') or artifact.get('estimator') or artifact.get('regressor')
        encoder = artifact.get('encoder') or artifact.get('preprocessor') or artifact.get('transformer')
        return model or artifact, encoder

    if isinstance(artifact, (list, tuple)) and artifact:
        model = artifact[0]
        encoder = artifact[1] if len(artifact) > 1 else None
        return model, encoder

    return artifact, None


def load_artifacts():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f'Model file not found: {MODEL_PATH}')

    with MODEL_PATH.open('rb') as model_file:
        model, encoder = _unpack_artifact(pickle.load(model_file))

    if encoder is None and ENCODER_PATH.exists():
        with ENCODER_PATH.open('rb') as encoder_file:
            encoder = pickle.load(encoder_file)

    return model, encoder


def build_input_row(data):
    missing_fields = [field for field in FEATURE_ORDER if field not in data]
    if missing_fields:
        raise ValueError(f"Missing required fields: {', '.join(missing_fields)}")

    row = {
        'location': str(data['location']).strip(),
        'online_order': int(data['online_order']),
        'book_table': int(data['book_table']),
        'cost': float(data['cost']),
    }

    if not row['location']:
        raise ValueError('Location is required.')

    if pd is not None:
        return pd.DataFrame([row], columns=FEATURE_ORDER)

    return np.array([[row[field] for field in FEATURE_ORDER]], dtype=object)


def run_prediction(model_input):
    try:
        prediction = MODEL.predict(model_input)
    except Exception as direct_error:
        if ENCODER is None:
            raise direct_error

        transformed_input = ENCODER.transform(model_input)
        prediction = MODEL.predict(transformed_input)

    return float(np.asarray(prediction).reshape(-1)[0])


MODEL, ENCODER = load_artifacts()


@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(silent=True) or {}

    try:
        model_input = build_input_row(data)
        rating = run_prediction(model_input)
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    except Exception as exc:
        app.logger.exception('Prediction failed with the available model artifacts.')
        return jsonify({
            'error': 'Prediction failed. model.pkl may require preprocessing that is not bundled with the model.'
        }), 500

    return jsonify({'rating': round(rating, 2)})

if __name__ == '__main__':
    app.run(debug=True)