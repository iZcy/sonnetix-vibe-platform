(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD. Register as an anonymous module.
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        // Node. Does not work with strict CommonJS, but
        // only CommonJS-like environments that support module.exports,
        // like Node.
        module.exports = factory();
    } else {
        // Browser globals (root is window)
        root.AI_Chatbot = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    // --- Start of the actual chatbot code ---

    // Private variables and functions
    let chatForm, questionInput, sendButton, recordButton, langSelect, chatMessages, aiActionsContainer, chatbotPopup, launcherButton, closeButton;
    let sessionId = null;
    let currentQuestion = '';
    let sessionStarted = false;
    let recognition, isRecording = false;

    const injectHTML = () => {
        const chatbotHTML = `
            <div id="ai-chat-popup">
                <div id="chat-header">
                    <span>AI Web Assistant</span>
                    <button id="chat-close-button">&times;</button>
                </div>
                <div id="chat-messages"></div>
                <div id="ai-actions"></div>
                <form id="chat-input-form">
                    <div class="input-group">
                        <input type="text" id="question-input" placeholder="Ask a question..." required>
                        <select id="lang-select">
                            <option value="id-ID">ID</option>
                            <option value="en-US">EN</option>
                        </select>
                        <button type="button" id="record-button">🎤</button>
                    </div>
                    <button type="submit" id="send-button">Send</button>
                </form>
            </div>
            <button id="chatbot-launcher">💬</button>
        `;
        document.body.insertAdjacentHTML('beforeend', chatbotHTML);
    };

    const cacheDOMElements = () => {
        chatbotPopup = document.getElementById('ai-chat-popup');
        launcherButton = document.getElementById('chatbot-launcher');
        closeButton = document.getElementById('chat-close-button');
        chatForm = document.getElementById('chat-input-form');
        questionInput = document.getElementById('question-input');
        sendButton = document.getElementById('send-button');
        recordButton = document.getElementById('record-button');
        langSelect = document.getElementById('lang-select');
        chatMessages = document.getElementById('chat-messages');
        aiActionsContainer = document.getElementById('ai-actions');
    };

    const analyzePage = async (url, question) => {
        setLoading(true);
        aiActionsContainer.innerHTML = '';
        try {
            addMessage(`Analyzing page...`, 'ai');
            const response = await fetch('http://localhost:3000/ask-ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, url, question }),
            });
            chatMessages.removeChild(chatMessages.lastChild);
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'AI service error.');
            addMessageWithActions(data.answer);
        } catch (error) {
            console.error('Error in analyzePage:', error);
            addMessage(`Error: ${error.message}`, 'error');
        } finally {
            setLoading(false);
        }
    };

    const executeAction = async (action) => {
        setLoading(true);
        aiActionsContainer.innerHTML = '';
        try {
            addMessage(`Executing: ${action.type}...`, 'ai');
            const response = await fetch('http://localhost:3000/execute-action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, action }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Failed to execute action.');
            chatMessages.removeChild(chatMessages.lastChild);
            addMessage(`Action successful.`, 'ai');
            if (action.type === 'navigate') {
                addMessage(`Navigated to ${data.newUrl}. Re-analyzing...`, 'ai');
                await analyzePage(data.newUrl, currentQuestion);
            } else {
                await analyzePage(window.location.href, currentQuestion);
            }
        } catch (error) {
            console.error('Error in executeAction:', error);
            addMessage(`Action failed: ${error.message}`, 'error');
            setLoading(false);
        }
    };

    const addMessage = (text, type) => {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', type);
        messageElement.textContent = text;
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    };

    const addMessageWithActions = (text) => {
        const parts = text.split('```json');
        const aiText = parts[0].trim();
        if(aiText) addMessage(aiText, 'ai');
        if (parts.length > 1) {
            try {
                const actionsJson = parts[1].replace(/```/g, '').trim();
                const actions = JSON.parse(actionsJson);
                if (actions.length > 0) {
                   displayActions(actions);
                } else {
                   addMessage("I can't find any further actions on this page for your request.", 'ai');
                }
            } catch (error) {
                console.error('Error parsing actions JSON:', error);
                addMessage('Could not parse the suggested actions.', 'error');
            }
        }
    };

    const displayActions = (actions) => {
        aiActionsContainer.innerHTML = '<h5>Suggested Actions:</h5>';
        actions.forEach(action => {
            const button = document.createElement('button');
            button.classList.add('action-button');
            let buttonText = `${action.type.charAt(0).toUpperCase() + action.type.slice(1)}`;
            if (action.url) {
                buttonText = `Navigate to ${action.url}`;
            } else if (action.selector) {
                buttonText += `: ${action.selector}='${action.value}'`;
            }
            if (action.text) {
                buttonText += ` with text "${action.text}"`;
            }
            button.textContent = buttonText;
            button.onclick = () => executeAction(action);
            aiActionsContainer.appendChild(button);
        });
    };

    const setLoading = (isLoading) => {
        questionInput.disabled = isLoading;
        sendButton.disabled = isLoading;
        recordButton.disabled = isLoading;
        langSelect.disabled = isLoading;
        sendButton.textContent = isLoading ? 'Thinking...' : 'Send';
        aiActionsContainer.querySelectorAll('.action-button').forEach(b => b.disabled = isLoading);
    };

    const startSession = async () => {
        try {
            const response = await fetch('http://localhost:3000/start-session', { method: 'POST' });
            const data = await response.json();
            if (response.ok) {
                sessionId = data.sessionId;
                addMessage('Session started. How can I help you with this page?', 'ai');
            } else {
                throw new Error(data.error || 'Failed to start session.');
            }
        } catch (error) {
            console.error('Error starting session:', error);
            addMessage(`Critical Error: ${error.message}`, 'error');
        }
    };

    const initSpeechRecognition = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            isRecording = false;
            recognition.onstart = () => {
                isRecording = true;
                recordButton.classList.add('recording');
                recordButton.textContent = '🛑';
            };
            recognition.onend = () => {
                isRecording = false;
                recordButton.classList.remove('recording');
                recordButton.textContent = '🎤';
            };
            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                questionInput.value = transcript;
                chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
            };
            recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                addMessage(`Mic Error: ${event.error}`, 'error');
            };
        } else {
            recordButton.style.display = 'none';
            langSelect.style.display = 'none';
        }
    };

    const bindEvents = () => {
        launcherButton.addEventListener('click', () => {
            chatbotPopup.classList.add('is-open');
            if (!sessionStarted) {
                startSession();
                sessionStarted = true;
            }
        });
        closeButton.addEventListener('click', () => {
            chatbotPopup.classList.remove('is-open');
        });
        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const question = questionInput.value.trim();
            if (!question) return;
            currentQuestion = question;
            addMessage(question, 'user');
            questionInput.value = '';
            analyzePage(window.location.href, currentQuestion);
        });
        recordButton.addEventListener('click', () => {
            if (isRecording) {
                recognition.stop();
            } else {
                recognition.lang = langSelect.value;
                recognition.start();
            }
        });
        window.onbeforeunload = () => {
            if (sessionId) {
                fetch('http://localhost:3000/end-session', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sessionId }),
                    keepalive: true
                });
            }
        };
    };

    // Publicly exposed methods
    const publicMethods = {
        init: function() {
            if (document.getElementById('ai-chat-popup')) {
                return;
            }
            injectHTML();
            cacheDOMElements();
            initSpeechRecognition();
            bindEvents();
        }
    };

    return publicMethods;
}));