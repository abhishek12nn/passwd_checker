import math
import re
import secrets
import string
from flask import Flask, request, jsonify, render_template

app = Flask(__name__)

# Common weak passwords
COMMON_PASSWORDS = ["password", "123456", "12345678", "qwerty", "admin", "welcome", "password123"]

# Sequential patterns
SEQUENCES = [
    "1234567890", "0987654321",
    "abcdefghijklmnopqrstuvwxyz", "zyxwvutsrqponmlkjihgfedcba",
    "qwertyuiop", "asdfghjkl", "zxcvbnm"
]

def check_sequential(password):
    password = password.lower()
    for seq in SEQUENCES:
        for i in range(len(password) - 2):
            sub = password[i:i+3]
            if sub in seq:
                return True
    return False

def check_repeated(password):
    # Check for 3+ consecutive repeated characters
    return bool(re.search(r'(.)\1\1', password))

def calculate_entropy(password):
    if not password:
        return 0
    
    character_set_size = 0
    if re.search(r'[a-z]', password): character_set_size += 26
    if re.search(r'[A-Z]', password): character_set_size += 26
    if re.search(r'[0-9]', password): character_set_size += 10
    if re.search(r'[^a-zA-Z0-9]', password): character_set_size += 33
    
    if character_set_size == 0: return 0
    
    entropy = len(password) * math.log2(character_set_size)
    return round(entropy, 2)

def estimate_crack_time(entropy):
    # Guesses per second for a high-end cracking rig (100 Billion / sec)
    GUESSES_PER_SEC = 100_000_000_000 
    
    if entropy <= 0: return "Instantly"
    
    total_combinations = 2 ** entropy
    seconds = total_combinations / GUESSES_PER_SEC
    
    if seconds < 1: return "Instantly"
    if seconds < 60: return f"{round(seconds)} seconds"
    if seconds < 3600: return f"{round(seconds/60)} minutes"
    if seconds < 86400: return f"{round(seconds/3600)} hours"
    if seconds < 31536000: return f"{round(seconds/86400)} days"
    if seconds < 3153600000: return f"{round(seconds/31536000)} years"
    if seconds < 3153600000000: return f"{round(seconds/31536000000)} centuries"
    return "Eons"

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/check-password', methods=['POST'])
def check_password_api():
    data = request.json
    password = data.get('password', '')
    username = data.get('username', '').lower()
    email = data.get('email', '').lower()
    
    warnings = []
    
    # 1. Common Password Detection
    if password.lower() in COMMON_PASSWORDS:
        warnings.append("Highly vulnerable — common password detected")
    
    # 2. Sequential Pattern Detection
    if check_sequential(password):
        warnings.append("Sequential pattern detected (e.g., 123, abc, qwerty)")
    
    # 3. Repeated Character Detection
    if check_repeated(password):
        warnings.append("Repeated pattern detected (e.g., aaa, 111)")
    
    # 4. Personal Info Detection
    if username and username in password.lower():
        warnings.append("Password contains personal identifier (username)")
    if email and email.split('@')[0] in password.lower():
        warnings.append("Password contains personal identifier (email)")
        
    # Calculate Strength Level
    entropy = calculate_entropy(password)
    
    # Granular Metrics for Radar Chart
    length_score = min(len(password) * 5, 100) # 20 chars = 100%
    
    variety_count = 0
    if re.search(r'[a-z]', password): variety_count += 25
    if re.search(r'[A-Z]', password): variety_count += 25
    if re.search(r'[0-9]', password): variety_count += 25
    if re.search(r'[^a-zA-Z0-9]', password): variety_count += 25
    variety_score = variety_count

    uniqueness_score = 100
    if check_sequential(password): uniqueness_score -= 40
    if check_repeated(password): uniqueness_score -= 40
    uniqueness_score = max(0, uniqueness_score)

    audit_score = 100
    if password.lower() in COMMON_PASSWORDS: audit_score -= 50
    if username and username in password.lower(): audit_score -= 25
    if email and email.split('@')[0] in password.lower(): audit_score -= 25
    audit_score = max(0, audit_score)

    # Re-calculate overall score for visual meter (0-100)
    score = (length_score * 0.3) + (variety_score * 0.3) + (uniqueness_score * 0.2) + (audit_score * 0.2)
    score = round(min(100, score))
    
    strength = "Very Weak"
    if score >= 80: strength = "Very Strong"
    elif score >= 60: strength = "Strong"
    elif score >= 40: strength = "Medium"
    elif score >= 20: strength = "Weak"
    
    crack_time = estimate_crack_time(entropy)
    
    return jsonify({
        "strength": strength,
        "score": score,
        "entropy": entropy,
        "warnings": warnings,
        "crack_time": crack_time,
        "metrics": {
            "length": length_score,
            "variety": variety_score,
            "uniqueness": uniqueness_score,
            "audit": audit_score,
            "complexity": min(100, round((entropy / 128) * 100))
        }
    })


@app.route('/generate-password')
def generate_password():
    length = int(request.args.get('length', 16))
    length = max(8, min(64, length)) # Bound check
    
    alphabet = string.ascii_letters + string.digits + "!@#$%^&*()-_=+"
    # Ensure at least one of each type for a "strong" start
    password = [
        secrets.choice(string.ascii_uppercase),
        secrets.choice(string.ascii_lowercase),
        secrets.choice(string.digits),
        secrets.choice("!@#$%^&*")
    ]
    password += [secrets.choice(alphabet) for _ in range(length - 4)]
    
    # Shuffle the list to avoid predictable positions
    secrets.SystemRandom().shuffle(password)
    
    return jsonify({
        "password": "".join(password)
    })

if __name__ == '__main__':
    app.run(debug=True, port=5001)
