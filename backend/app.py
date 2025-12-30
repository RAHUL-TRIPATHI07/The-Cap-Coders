from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# --- Import your project components ---
from config.config import config
from models.models import db
from routes.auth_routes import auth_bp
from routes.trading_routes import trading_bp
from routes.analysis_routes import analysis_bp
from routes.investment_routes import investment_bp
from routes.portfolio_routes import portfolio_bp
from routes.p2p_routes import p2p_bp

# --- Application Factory Function ---
def create_app(config_name='default'):
    """
    Creates and configures the Flask application.
    """
    app = Flask(__name__, instance_relative_config=True)

    # --- THE CRITICAL FIX ---
    # This line enables Cross-Origin Resource Sharing for your entire app.
    # It tells your backend that it's okay to accept requests from your frontend HTML file.
    CORS(app, resources={r"/api/*": {"origins": "*", "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"], "allow_headers": ["Content-Type", "Authorization"]}})

    # Load configuration from the config.py file
    app.config.from_object(config[config_name])

    # Initialize extensions
    db.init_app(app)
    jwt = JWTManager(app)

    # Register the blueprints for different parts of your API
    app.register_blueprint(auth_bp)
    app.register_blueprint(trading_bp)
    app.register_blueprint(analysis_bp)
    app.register_blueprint(investment_bp)
    app.register_blueprint(portfolio_bp)
    app.register_blueprint(p2p_bp)

    # Create the database tables if they don't exist
    with app.app_context():
        db.create_all()

    # A simple route to confirm the API is running
    @app.route('/')
    def index():
        return jsonify({
            'name': 'Trading Platform API',
            'status': 'running',
            'version': '1.0.0'
        })

    return app

# --- Main execution block ---
if __name__ == '__main__':
    # Get the environment config (defaults to 'development')
    app_env = os.getenv('FLASK_ENV', 'development')
    app = create_app(app_env)
    
    # Run the application
    print("🚀 Starting Trading Platform Backend Server...")
    print("Backend is running and waiting for requests...")
    app.run(
        host='0.0.0.0',
        port=int(os.getenv('PORT', 5000)),
        debug=app.config.get('DEBUG', True)
    )