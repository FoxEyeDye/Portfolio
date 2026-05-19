// AI Code Doctor - Debugger with AI
class CodeDoctor {
    constructor() {
        this.apiKey = ''; // User provides their own API key
        this.apiEndpoint = '';
        this.init();
    }

    init() {
        document.getElementById('fix-btn').addEventListener('click', () => this.fixCode());
        document.getElementById('clear-btn').addEventListener('click', () => {
            document.getElementById('buggy-code').value = '';
            this.clearResult();
        });
        document.getElementById('copy-btn').addEventListener('click', () => this.copyResult());
        document.getElementById('language-select').addEventListener('change', (e) => {
            this.updateLanguage(e.target.value);
        });

        document.querySelectorAll('.example-btn').forEach(btn => {
            btn.addEventListener('click', () => this.loadExample(btn.dataset.example));
        });

        // Show API key prompt
        const key = localStorage.getItem('ai_doctor_key');
        if (key) {
            this.apiKey = key;
            this.apiEndpoint = localStorage.getItem('ai_doctor_endpoint') || 'https://api.openai.com/v1/chat/completions';
        } else {
            this.showApiKeyPrompt();
        }
    }

    showApiKeyPrompt() {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <h3>🔑 Konfiguracja API</h3>
                <p>Wpisz swój klucz API (OpenAI lub inny kompatybilny):</p>
                <input type="password" id="api-key-input" placeholder="sk-..." class="modal-input">
                <button id="save-key-btn" class="btn-primary" style="margin-top:12px">Zapisz klucz</button>
                <p class="modal-note">Klucz jest przechowywany tylko lokalnie w przeglądarce.</p>
                <p class="modal-note demo-note">💡 Bez klucza - działa demo z lokalnymi przykładami!</p>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('save-key-btn').addEventListener('click', () => {
            const key = document.getElementById('api-key-input').value.trim();
            if (key) {
                this.apiKey = key;
                localStorage.setItem('ai_doctor_key', key);
                modal.remove();
            }
        });

        // Allow closing
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });

        // Demo mode after 3 seconds
        setTimeout(() => {
            if (document.querySelector('.modal')) {
                modal.querySelector('.demo-note').style.display = 'block';
            }
        }, 3000);
    }

    async fixCode() {
        const code = document.getElementById('buggy-code').value.trim();
        const language = document.getElementById('language-select').value;
        if (!code) return;

        this.showLoading(true);
        this.clearResult();

        try {
            let result;
            if (this.apiKey) {
                result = await this.callAPI(code, language);
            } else {
                result = this.demoAnalyze(code);
                // Simulate delay
                await new Promise(r => setTimeout(r, 1500));
            }

            this.displayResult(result, language);
            this.showLoading(false);
        } catch (error) {
            this.showError('Błąd API: ' + error.message);
            this.showLoading(false);
        }
    }

    async callAPI(code, language) {
        const prompt = `You are a code debugger. Analyze this ${language} code for bugs, fix them, and explain the issues.

Return ONLY valid JSON (no markdown, no code blocks):
{
  "fixed_code": "the corrected code here",
  "explanation": "brief explanation of what was wrong",
  "errors": [
    { "title": "Error name", "description": "What was wrong and how to fix it" }
  ],
  "severity": "critical|major|minor"
}

CODE TO FIX:
\`\`\`${language}
${code}
\`\`\``;

        const response = await fetch(this.apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                max_tokens: 2000
            })
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';
        return JSON.parse(content.replace(/```json\n?/g, '').replace(/```\n?/g, ''));
    }

    demoAnalyze(code) {
        // Local analysis for demo - detect common bugs
        const errors = [];
        let fixed = code;
        let explanation = '';

        if (code.includes('return a + c;') && !code.includes('let c')) {
            errors.push({ title: 'Undefined Variable', description: 'Zmienna "c" nie jest zdefiniowana. Prawdopodobnie chodziło o "b".' });
            fixed = fixed.replace('return a + c;', 'return a + b;');
            explanation = 'Użyto niezadeklarowanej zmiennej "c". Poprawnie powinno być "return a + b".';
        }

        if (code.includes('innerHTML') && !code.includes('textContent')) {
            errors.push({ title: 'XSS Vulnerability', description: 'Użycie innerHTML może prowadzić do ataków XSS. Zastosuj textContent.' });
            fixed = fixed.replace(/innerHTML/g, 'textContent');
            explanation = 'innerHTML jest podatne na ataki XSS. Użyj bezpieczniejszego textContent.';
        }

        if (code.includes('==') && !code.includes('===')) {
            errors.push({ title: 'Loose Equality', description: 'Operator == nie sprawdza typu. Użyj === dla bezpieczeństwa.' });
            fixed = fixed.replace(/== /g, '=== ');
            if (!explanation) explanation = 'Operator == porównuje wartości bez sprawdzania typu, co może prowadzić do błędów. Użyj ===.';
        }

        if (code.includes('var ')) {
            errors.push({ title: 'var Declaration', description: 'var ma funkcję scope, co może powodować bugi. Użyj let lub const.' });
            fixed = fixed.replace(/\bvar\b/g, 'let');
            if (!explanation) explanation = 'Zamiast var używaj let/const dla lepszego scoping.';
        }

        if (code.includes('catch (e)') && code.includes('console.error')) {
            errors.push({ title: 'Empty Catch Block', description: 'Catch blok tylko loguje błąd, ale go nie obsługuje. Dodaj proper handling.' });
            if (!explanation) explanation = 'Catch blok powinien nie tylko logować, ale też obsłużyć błąd.';
        }

        if (errors.length === 0) {
            errors.push({ title: 'No Critical Issues', description: 'Kod wygląda poprawnie. Brak wykrytych błędów krytycznych.' });
            explanation = 'Kod jest poprawny. Nie znaleziono oczywistych błędów.';
        }

        return {
            fixed_code: fixed,
            explanation: explanation,
            errors: errors,
            severity: errors.some(e => e.title.includes('XSS')) ? 'critical' : errors.length > 1 ? 'major' : 'minor'
        };
    }

    displayResult(result, language) {
        // Code
        document.getElementById('code-output').textContent = result.fixed_code;
        document.getElementById('code-output').className = `language-${language}`;
        document.getElementById('copy-btn').classList.remove('hidden');
        Prism.highlightElement(document.getElementById('code-output'));

        // Badge
        const badge = document.getElementById('status-badge');
        badge.classList.remove('hidden', 'success', 'error');
        if (result.severity === 'critical') {
            badge.textContent = '🔴 Krytyczne błędy';
            badge.classList.add('error');
        } else if (result.severity === 'major') {
            badge.textContent = '🟡 Znaleziono błędy';
            badge.classList.add('error');
        } else {
            badge.textContent = '🟢 Drobne uwagi';
            badge.classList.add('success');
        }

        // Explanation
        document.getElementById('explanation').classList.remove('hidden');
        document.getElementById('explanation-text').textContent = result.explanation;

        // Error list
        const errorList = document.getElementById('error-list');
        errorList.innerHTML = '';
        result.errors.forEach(err => {
            const div = document.createElement('div');
            div.className = 'error-item';
            div.innerHTML = `<div class="error-title">${err.title}</div><div class="error-desc">${err.description}</div>`;
            errorList.appendChild(div);
        });
    }

    clearResult() {
        document.getElementById('code-output').textContent = '// Kliknij "Napraw kod" aby zobaczyć wynik';
        document.getElementById('copy-btn').classList.add('hidden');
        document.getElementById('explanation').classList.add('hidden');
        document.getElementById('status-badge').classList.add('hidden');
        document.getElementById('error-list').innerHTML = '';
    }

    showLoading(show) {
        document.getElementById('fix-btn').classList.toggle('hidden', show);
        document.getElementById('loading-indicator').classList.toggle('hidden', !show);
    }

    showError(msg) {
        document.getElementById('explanation').classList.remove('hidden');
        document.getElementById('explanation-text').textContent = msg;
        document.getElementById('explanation-text').style.color = '#f85149';
    }

    updateLanguage(lang) {
        document.getElementById('buggy-code').dataset.language = lang;
    }

    loadExample(type) {
        const examples = {
            xss: `// XSS Vulnerability Example
function displayUserInput(input) {
  document.getElementById('output').innerHTML = input;
}

// Usage
const userInput = "<img src=x onerror=alert('XSS')>";
displayUserInput(userInput);`,
            logic: `// Logic Error Example
function calculateDiscount(price, isMember) {
  if (isMember = true) {
    return price * 0.8;
  }
  return price;
}

// Usage
console.log(calculateDiscount(100, false)); // Should be 100, but returns 80`,
            null: `// Null Reference Example
function getUserName(user) {
  return user.name.toUpperCase();
}

// Usage
const user = null;
console.log(getUserName(user));`,
            async: `// Async/Await Error Example
async function fetchData() {
  const response = fetch('/api/data');
  const data = response.json();
  return data;
}

// Usage
fetchData().then(console.log);`
        };

        document.getElementById('buggy-code').value = examples[type] || '';
        this.clearResult();
    }

    copyResult() {
        const text = document.getElementById('code-output').textContent;
        navigator.clipboard.writeText(text).then(() => {
            const btn = document.getElementById('copy-btn');
            btn.textContent = '✅ Skopiowano!';
            setTimeout(() => { btn.textContent = '📋 Kopiuj'; }, 2000);
        });
    }
}

// Modals style
const style = document.createElement('style');
style.textContent = `
.modal {
    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.7); display: flex; align-items: center;
    justify-content: center; z-index: 1000;
}
.modal-content {
    background: #161b22; border: 1px solid #30363d; border-radius: 12px;
    padding: 30px; max-width: 420px; width: 90%;
}
.modal-content h3 { margin-bottom: 12px; color: #f0e6d2; }
.modal-content p { color: #8b949e; font-size: 0.85rem; margin-bottom: 12px; }
.modal-input {
    width: 100%; padding: 10px 14px; background: #0d1117;
    border: 1px solid #30363d; border-radius: 6px; color: #c9d1d9;
    font-size: 0.9rem;
}
.modal-note { font-size: 0.75rem; color: #484f58; margin-top: 8px; }
.demo-note { display: none; color: #58a6ff !important; font-weight: 600; }
`;
document.head.appendChild(style);

// Start
document.addEventListener('DOMContentLoaded', () => new CodeDoctor());