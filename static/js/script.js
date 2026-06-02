document.addEventListener('DOMContentLoaded', () => {
    const passwordInput = document.getElementById('password-input');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const strengthBar = document.getElementById('strength-bar');
    const strengthText = document.getElementById('strength-text');
    const entropyScore = document.getElementById('entropy-score');
    const warningsContainer = document.getElementById('warnings-container');
    const warningsList = document.getElementById('warnings-list');
    const generateBtn = document.getElementById('generate-btn');
    const copyBtn = document.getElementById('copy-btn');
    const crackTimeBadge = document.getElementById('crack-time-badge');
    const crackTimeText = document.getElementById('crack-time-text');
    const copyFeedback = document.getElementById('copy-feedback');
    const recommendationsContainer = document.getElementById('recommendations-container');
    const recommendationsList = document.getElementById('recommendations-list');
    const sentinelCard = document.querySelector('.sentinel-card');
    
    // 0. Initialize Cyber Background
    initMatrixBackground();
    
    // 1. Initialize Radar Chart
    const ctx = document.getElementById('strengthRadarChart').getContext('2d');
    let radarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Length', 'Variety', 'Uniqueness', 'Audit', 'Complexity'],
            datasets: [{
                label: 'Security Profile',
                data: [0, 0, 0, 0, 0],
                backgroundColor: 'rgba(56, 189, 248, 0.2)',
                borderColor: 'rgba(56, 189, 248, 0.8)',
                pointBackgroundColor: '#38BDF8',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: '#38BDF8',
                borderWidth: 2,
                fill: true
            }]
        },
        options: {
            scales: {
                r: {
                    angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    pointLabels: { 
                        color: '#94A3B8', 
                        font: { size: 11, weight: '500', family: "'Poppins', sans-serif" } 
                    },
                    ticks: { display: false },
                    suggestedMin: 0,
                    suggestedMax: 100
                }
            },
            plugins: { legend: { display: false } },
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 800, easing: 'easeOutQuart' }
        }
    });


    // Rules elements
    const rules = {
        length8: document.getElementById('rule-length8'),
        length12: document.getElementById('rule-length12'),
        upper: document.getElementById('rule-upper'),
        lower: document.getElementById('rule-lower'),
        number: document.getElementById('rule-number'),
        special: document.getElementById('rule-special')
    };

    async function triggerAnalysis() {
        const password = passwordInput.value;
        const username = usernameInput.value;
        const email = emailInput.value;

        if (!password) {
            resetUI();
            return;
        }

        // 1. Local Basic Rule Checks
        updateBasicRules(password);

        // 2. Fetch Advanced Analytics from Flask Backend
        try {
            const response = await fetch('/check-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    password: password,
                    username: username,
                    email: email
                })
            });

            const data = await response.json();
            updateUI(data);
            generateRecommendations(data, password);
        } catch (error) {
            console.error('Error fetching password strength:', error);
        }
    }

    passwordInput.addEventListener('input', triggerAnalysis);
    usernameInput.addEventListener('input', triggerAnalysis);
    emailInput.addEventListener('input', triggerAnalysis);

    generateBtn.addEventListener('click', async () => {
        try {
            const response = await fetch('/generate-password?length=16');
            const data = await response.json();
            passwordInput.value = data.password;
            if (passwordInput.type === 'password') togglePassword();
            triggerAnalysis();
            passwordInput.style.borderColor = 'var(--neon-accent)';
            setTimeout(() => passwordInput.style.borderColor = '', 1000);
        } catch (error) {
            console.error('Error generating password:', error);
        }
    });

    copyBtn.addEventListener('click', () => {
        if (!passwordInput.value) return;
        navigator.clipboard.writeText(passwordInput.value).then(() => {
            const icon = copyBtn.querySelector('i');
            icon.className = 'bi bi-check2 text-success';
            copyFeedback.style.display = 'block';
            setTimeout(() => {
                icon.className = 'bi bi-clipboard';
                copyFeedback.style.display = 'none';
            }, 2000);
        });
    });

    function updateBasicRules(password) {
        const checks = {
            length8: password.length >= 8,
            length12: password.length >= 12,
            upper: /[A-Z]/.test(password),
            lower: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[^a-zA-Z0-9]/.test(password)
        };
        for (const [key, valid] of Object.entries(checks)) {
            const element = rules[key];
            if (valid) {
                element.classList.add('valid');
                element.querySelector('i').className = 'bi bi-check-circle-fill me-2';
            } else {
                element.classList.remove('valid');
                element.querySelector('i').className = 'bi bi-dash-circle me-2';
            }
        }
    }

    function updateUI(data) {
        strengthBar.style.width = `${data.score}%`;
        strengthText.innerText = `Strength: ${data.score}% — ${data.strength}`;
        entropyScore.innerText = `${data.entropy} bits`;

        if (data.crack_time) {
            crackTimeBadge.style.display = 'inline-block';
            crackTimeText.innerText = data.crack_time;
        } else {
            crackTimeBadge.style.display = 'none';
        }

        // Radar Chart Update
        radarChart.data.datasets[0].data = [
            data.metrics.length,
            data.metrics.variety,
            data.metrics.uniqueness,
            data.metrics.audit,
            data.metrics.complexity
        ];
        radarChart.update();

        // Color coding
        if (data.score < 40) {
            strengthBar.className = 'progress-bar bg-danger';
            strengthText.style.color = '#EF4444';
            sentinelCard.classList.remove('secure-glow');
        } else if (data.score < 75) {
            strengthBar.className = 'progress-bar bg-warning';
            strengthText.style.color = '#F59E0B';
            sentinelCard.classList.remove('secure-glow');
        } else {
            strengthBar.className = 'progress-bar bg-success';
            strengthText.style.color = '#22C55E';
            sentinelCard.classList.add('secure-glow');
        }

        if (data.warnings.length > 0) {
            warningsContainer.style.display = 'block';
            warningsList.innerHTML = data.warnings.map(w => `<div class="warning-item"><i class="bi bi-exclamation-triangle-fill me-2"></i>${w}</div>`).join('');
        } else {
            warningsContainer.style.display = 'none';
        }
    }

    function generateRecommendations(data, password) {
        const recs = [];
        if (password.length < 12) recs.push('Increase length to 16+ characters for better entropy.');
        if (!/[A-Z]/.test(password)) recs.push('Add uppercase letters to expand character set.');
        if (!/[^a-zA-Z0-9]/.test(password)) recs.push('Include symbols (e.g., @, #, $) to resist pattern matching.');
        if (data.metrics.uniqueness < 100) recs.push('Avoid sequential characters or repeated patterns.');
        if (data.metrics.audit < 100) recs.push('Avoid using personal identifiers or common words.');

        if (recs.length > 0) {
            recommendationsContainer.style.display = 'block';
            recommendationsList.innerHTML = recs.map(r => `<div class="recommendation-item"><i class="bi bi-arrow-right-short"></i>${r}</div>`).join('');
        } else {
            recommendationsContainer.style.display = 'none';
        }
    }

    function resetUI() {
        strengthBar.style.width = '0%';
        strengthText.innerText = 'Strength: 0% — Waiting...';
        strengthText.style.color = '#94A3B8';
        entropyScore.innerText = '0 bits';
        crackTimeBadge.style.display = 'none';
        warningsContainer.style.display = 'none';
        recommendationsContainer.style.display = 'none';
        sentinelCard.classList.remove('secure-glow');
        radarChart.data.datasets[0].data = [0, 0, 0, 0, 0];
        radarChart.update();
        for (const element of Object.values(rules)) {
            element.classList.remove('valid');
            element.querySelector('i').className = 'bi bi-dash-circle me-2';
        }
    }
});

function togglePassword() {
    const passwordInput = document.getElementById('password-input');
    const toggleIcon = document.getElementById('toggle-icon');
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleIcon.classList.replace('bi-eye-fill', 'bi-eye-slash-fill');
    } else {
        passwordInput.type = 'password';
        toggleIcon.classList.replace('bi-eye-slash-fill', 'bi-eye-fill');
    }
}


function initMatrixBackground() {
    const canvas = document.getElementById('cyber-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    const chars = '01'.split(''); // Binary rain for more "cyber" feel
    const fontSize = 16;
    const columns = width / fontSize;
    const drops = [];
    for (let i = 0; i < columns; i++) drops[i] = 1;
    function draw() {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.font = fontSize + 'px monospace';
        for (let i = 0; i < drops.length; i++) {
            const text = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            if (drops[i] * fontSize > height && Math.random() > 0.975) drops[i] = 0;
            drops[i]++;
        }
    }
    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });
    setInterval(draw, 40);
}

