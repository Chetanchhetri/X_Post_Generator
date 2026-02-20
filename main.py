import os
from flask import Flask, request, jsonify, render_template
from dotenv import load_dotenv
import ollama
import tweepy

# 1. Load the .env file BEFORE initializing the client
load_dotenv()

app = Flask(__name__, static_folder='templates/static', static_url_path='/static')

def get_x_client():
    """Fetches keys from .env. If any are missing, os.getenv returns None."""
    consumer_key = os.getenv("X_CONSUMER_KEY")
    consumer_secret = os.getenv("X_CONSUMER_SECRET")
    access_token = os.getenv("X_ACCESS_TOKEN")
    access_token_secret = os.getenv("X_ACCESS_TOKEN_SECRET")

    # Safety Check: Warn the user if keys are missing
    if not all([consumer_key, consumer_secret, access_token, access_token_secret]):
        print("⚠️ ERROR: One or more X API keys are missing from the .env file!")
        return None

    return tweepy.Client(
        consumer_key=consumer_key,
        consumer_secret=consumer_secret,
        access_token=access_token,
        access_token_secret=access_token_secret
    )

@app.route('/')
def home():
    """Connects to and loads the index.html from the /templates folder."""
    return render_template('index.html')

@app.route('/api/generate', methods=['POST'])
def generate():
    """Generates 3 variations using Llama 3."""
    prompt = request.json.get('prompt')
    
    if not prompt:
        return jsonify({"status": "error", "message": "Prompt is required"}), 400
    
    # System instruction forces the model to create 3 separate posts for X/Twitter
    system_msg = """You are an expert X (Twitter) post writer. Create 3 distinct, viral X post variations for the given topic.

REQUIREMENTS:
- Make each post engaging, witty, and shareable (max 280 characters)
- Include relevant hashtags (2-3 per post) that boost engagement
- Use trending formats: questions, hot takes, threads hooks, or punchy statements
- Keep language casual and conversational
- Add emojis strategically for visual appeal
- Create posts that encourage replies/retweets

Separate each post with ONLY '---'. No numbers, no labels, no extra text."""
    
    try:
        response = ollama.chat(model='llama3', messages=[
            {'role': 'system', 'content': system_msg},
            {'role': 'user', 'content': prompt}
        ])
        
        content = response['message']['content']
        # Split the output into a list of 3 items
        variations = [v.strip() for v in content.split('---') if v.strip()]
        
        return jsonify({"variations": variations[:3]})
    except Exception as e:
        error_message = str(e)
        if "refused" in error_message.lower() or "connection" in error_message.lower():
            return jsonify({"status": "error", "message": "Cannot connect to Ollama. Make sure Ollama is running on localhost:11434"}), 503
        return jsonify({"status": "error", "message": error_message}), 500

@app.route('/api/post', methods=['POST'])
def post():
    """Sends the chosen variation to X using the client initialized from .env."""
    text = request.json.get('text')
    client = get_x_client()
    
    if client is None:
        return jsonify({"status": "error", "message": "API keys not configured in .env"}), 500

    try:
        client.create_tweet(text=text)
        return jsonify({"status": "success"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 400

if __name__ == '__main__':
    # Launch the server on port 5000
    # use_reloader=False fixes signal error on Windows
    app.run(port=5000, debug=True, use_reloader=False)