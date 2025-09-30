/**
 * SonneTix AI Client Library
 * Universal JavaScript library for integrating SonneTix AI Agent across all frontend applications
 * Version: 1.0.0
 */

class SonneTixAI {
  constructor(options = {}) {
    this.apiUrl = options.apiUrl || this.detectApiUrl();
    this.sessionId = options.sessionId || this.generateSessionId();
    this.userId = options.userId || null;
    this.isOpen = false;
    this.conversations = [];
    this.container = null;
    this.speechEnabled = options.speechEnabled !== false;

    // Configuration
    this.config = {
      position: options.position || 'bottom-right',
      theme: options.theme || 'light',
      title: options.title || 'SonneTix AI Assistant',
      placeholder: options.placeholder || 'Ask me about events, tickets, payments...',
      showWelcome: options.showWelcome !== false,
      ...options.config
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.init());
    } else {
      this.init();
    }
  }

  detectApiUrl() {
    const currentHost = window.location.host;
    const currentProtocol = window.location.protocol;

    // Production detection
    if (currentHost.includes('sonnetix.izcy.tech')) {
      return `${currentProtocol}//sonnetix.izcy.tech/agent/api/agent`;
    }

    // Development detection
    return `${currentProtocol}//localhost:3002/api/agent`;
  }

  generateSessionId() {
    return 'sess_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
  }

  init() {
    this.createStyles();
    this.createWidget();
    this.bindEvents();

    if (this.config.showWelcome) {
      setTimeout(() => this.showWelcomeMessage(), 2000);
    }
  }

  createStyles() {
    const styles = `
      .sonnetix-ai-widget {
        position: fixed;
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .sonnetix-ai-widget.bottom-right {
        bottom: 20px;
        right: 20px;
      }

      .sonnetix-ai-widget.bottom-left {
        bottom: 20px;
        left: 20px;
      }

      .sonnetix-ai-toggle {
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: linear-gradient(135deg, #11998e, #38ef7d);
        border: none;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(17, 153, 142, 0.4);
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        color: white;
      }

      .sonnetix-ai-toggle:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 20px rgba(17, 153, 142, 0.6);
      }

      .sonnetix-ai-chat {
        position: absolute;
        bottom: 80px;
        right: 0;
        width: 350px;
        max-width: 90vw;
        height: 500px;
        max-height: 80vh;
        background: white;
        border-radius: 16px;
        box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
        display: none;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid #e0e0e0;
      }

      .sonnetix-ai-chat.open {
        display: flex;
        animation: slideUp 0.3s ease-out;
      }

      @keyframes slideUp {
        from { transform: translateY(20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }

      .sonnetix-ai-header {
        background: linear-gradient(135deg, #11998e, #38ef7d);
        color: white;
        padding: 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .sonnetix-ai-title {
        font-weight: 600;
        margin: 0;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .sonnetix-ai-close {
        background: none;
        border: none;
        color: white;
        font-size: 20px;
        cursor: pointer;
        opacity: 0.8;
        transition: opacity 0.2s;
      }

      .sonnetix-ai-close:hover {
        opacity: 1;
      }

      .sonnetix-ai-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        background: #f8f9fa;
      }

      .sonnetix-ai-message {
        max-width: 85%;
        padding: 12px 16px;
        border-radius: 16px;
        line-height: 1.4;
        font-size: 14px;
      }

      .sonnetix-ai-message.user {
        align-self: flex-end;
        background: #11998e;
        color: white;
        border-bottom-right-radius: 4px;
      }

      .sonnetix-ai-message.assistant {
        align-self: flex-start;
        background: white;
        border: 1px solid #e0e0e0;
        border-bottom-left-radius: 4px;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      }

      .sonnetix-ai-message.welcome {
        align-self: center;
        background: #e3f2fd;
        border: 1px solid #1976d2;
        color: #1565c0;
        text-align: center;
        font-size: 13px;
      }

      .sonnetix-ai-typing {
        align-self: flex-start;
        background: white;
        border: 1px solid #e0e0e0;
        border-radius: 16px;
        padding: 12px 16px;
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .sonnetix-ai-typing-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #11998e;
        animation: typing 1.4s infinite;
      }

      .sonnetix-ai-typing-dot:nth-child(2) {
        animation-delay: 0.2s;
      }

      .sonnetix-ai-typing-dot:nth-child(3) {
        animation-delay: 0.4s;
      }

      @keyframes typing {
        0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
        30% { transform: translateY(-10px); opacity: 1; }
      }

      .sonnetix-ai-input-container {
        padding: 16px;
        border-top: 1px solid #e0e0e0;
        background: white;
      }

      .sonnetix-ai-input-wrapper {
        display: flex;
        gap: 8px;
        align-items: flex-end;
      }

      .sonnetix-ai-input {
        flex: 1;
        border: 1px solid #e0e0e0;
        border-radius: 20px;
        padding: 10px 16px;
        font-size: 14px;
        resize: none;
        max-height: 100px;
        min-height: 40px;
        outline: none;
        transition: border-color 0.2s;
      }

      .sonnetix-ai-input:focus {
        border-color: #11998e;
      }

      .sonnetix-ai-send {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: #11998e;
        border: none;
        color: white;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }

      .sonnetix-ai-send:hover:not(:disabled) {
        background: #0f7c72;
        transform: scale(1.05);
      }

      .sonnetix-ai-send:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .sonnetix-ai-actions {
        display: flex;
        gap: 8px;
        margin-top: 8px;
        flex-wrap: wrap;
      }

      .sonnetix-ai-action {
        padding: 6px 12px;
        border: 1px solid #11998e;
        border-radius: 20px;
        background: white;
        color: #11998e;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.2s;
      }

      .sonnetix-ai-action:hover {
        background: #11998e;
        color: white;
      }

      .sonnetix-ai-notification {
        position: absolute;
        top: -8px;
        right: -8px;
        width: 20px;
        height: 20px;
        background: #ff4444;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        font-weight: bold;
        animation: pulse 2s infinite;
      }

      .sonnetix-ai-speech-button {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: #f5f5f5;
        border: 1px solid #ddd;
        color: #666;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        transition: all 0.2s;
      }

      .sonnetix-ai-speech-button:hover {
        background: #11998e;
        color: white;
      }

      .sonnetix-ai-speech-button.speaking {
        background: #ff6b6b;
        color: white;
        animation: pulse 1s infinite;
      }

      @media (max-width: 768px) {
        .sonnetix-ai-chat {
          width: 100vw;
          height: 100vh;
          max-height: 100vh;
          bottom: 0;
          right: 0;
          border-radius: 0;
        }
      }
    `;

    const styleSheet = document.createElement('style');
    styleSheet.textContent = styles;
    document.head.appendChild(styleSheet);
  }

  createWidget() {
    this.container = document.createElement('div');
    this.container.className = `sonnetix-ai-widget ${this.config.position}`;
    this.container.innerHTML = `
      <button class="sonnetix-ai-toggle" title="Open SonneTix AI Assistant">
        🤖
        <span class="sonnetix-ai-notification" style="display: none;">1</span>
      </button>

      <div class="sonnetix-ai-chat">
        <div class="sonnetix-ai-header">
          <h3 class="sonnetix-ai-title">
            🎫 ${this.config.title}
          </h3>
          <button class="sonnetix-ai-close">&times;</button>
        </div>

        <div class="sonnetix-ai-messages"></div>

        <div class="sonnetix-ai-input-container">
          <div class="sonnetix-ai-input-wrapper">
            <textarea
              class="sonnetix-ai-input"
              placeholder="${this.config.placeholder}"
              rows="1"
            ></textarea>
            ${this.speechEnabled ? '<button class="sonnetix-ai-speech-button" title="Play audio">🔊</button>' : ''}
            <button class="sonnetix-ai-send" title="Send message">
              <span>→</span>
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.container);

    // Get references to elements
    this.elements = {
      toggle: this.container.querySelector('.sonnetix-ai-toggle'),
      chat: this.container.querySelector('.sonnetix-ai-chat'),
      close: this.container.querySelector('.sonnetix-ai-close'),
      messages: this.container.querySelector('.sonnetix-ai-messages'),
      input: this.container.querySelector('.sonnetix-ai-input'),
      send: this.container.querySelector('.sonnetix-ai-send'),
      speechButton: this.container.querySelector('.sonnetix-ai-speech-button'),
      notification: this.container.querySelector('.sonnetix-ai-notification')
    };
  }

  bindEvents() {
    this.elements.toggle.addEventListener('click', () => this.toggleChat());
    this.elements.close.addEventListener('click', () => this.closeChat());
    this.elements.send.addEventListener('click', () => this.sendMessage());

    this.elements.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    this.elements.input.addEventListener('input', (e) => {
      this.autoResize(e.target);
    });

    if (this.elements.speechButton) {
      this.elements.speechButton.addEventListener('click', (e) => {
        const message = e.target.closest('.sonnetix-ai-message');
        if (message) {
          this.speakMessage(message.textContent);
        }
      });
    }

    // Auto-resize textarea
    this.autoResize(this.elements.input);
  }

  autoResize(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 100) + 'px';
  }

  toggleChat() {
    this.isOpen = !this.isOpen;
    this.elements.chat.classList.toggle('open', this.isOpen);

    if (this.isOpen) {
      this.elements.input.focus();
      this.hideNotification();
    }
  }

  openChat() {
    this.isOpen = true;
    this.elements.chat.classList.add('open');
    this.elements.input.focus();
    this.hideNotification();
  }

  closeChat() {
    this.isOpen = false;
    this.elements.chat.classList.remove('open');
  }

  showNotification() {
    if (!this.isOpen) {
      this.elements.notification.style.display = 'flex';
    }
  }

  hideNotification() {
    this.elements.notification.style.display = 'none';
  }

  showWelcomeMessage() {
    this.addMessage(
      `👋 Hi! I'm your SonneTix AI assistant. I can help you find events, book tickets, check payments, and more. How can I assist you today?`,
      'welcome'
    );
    this.showNotification();
  }

  async sendMessage() {
    const message = this.elements.input.value.trim();
    if (!message) return;

    // Disable send button and show user message
    this.elements.send.disabled = true;
    this.addMessage(message, 'user');
    this.elements.input.value = '';
    this.autoResize(this.elements.input);

    // Show typing indicator
    this.showTypingIndicator();

    try {
      const response = await this.callAI(message);
      this.hideTypingIndicator();

      this.addMessage(response.data.message, 'assistant');

      // Add action buttons if provided
      if (response.data.actions && response.data.actions.length > 0) {
        this.addActionButtons(response.data.actions);
      }

    } catch (error) {
      this.hideTypingIndicator();
      this.addMessage(
        "I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
        'assistant'
      );
      console.error('SonneTix AI Error:', error);
    } finally {
      this.elements.send.disabled = false;
    }
  }

  async callAI(message) {
    const context = this.gatherContext();

    const response = await fetch(`${this.apiUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message,
        userId: this.userId,
        sessionId: this.sessionId,
        context
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  }

  gatherContext() {
    const context = {
      userAgent: navigator.userAgent,
      url: window.location.href,
      timestamp: new Date().toISOString()
    };

    // Detect current service context
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;

    if (pathname.includes('/events') || hostname.includes('3001')) {
      context.currentService = 'events';
    } else if (pathname.includes('/payments') || hostname.includes('3004')) {
      context.currentService = 'payments';
    } else if (pathname.includes('/ticketing') || hostname.includes('3003')) {
      context.currentService = 'ticketing';
    } else if (pathname.includes('/venues') || hostname.includes('8000')) {
      context.currentService = 'venues';
    }

    return context;
  }

  addMessage(text, type = 'assistant') {
    const messageEl = document.createElement('div');
    messageEl.className = `sonnetix-ai-message ${type}`;
    messageEl.innerHTML = this.formatMessage(text);

    if (this.speechEnabled && type === 'assistant') {
      messageEl.addEventListener('click', () => this.speakMessage(text));
      messageEl.style.cursor = 'pointer';
      messageEl.title = 'Click to hear this message';
    }

    this.elements.messages.appendChild(messageEl);
    this.scrollToBottom();

    // Store conversation
    this.conversations.push({ text, type, timestamp: new Date().toISOString() });
  }

  addActionButtons(actions) {
    const actionsEl = document.createElement('div');
    actionsEl.className = 'sonnetix-ai-actions';

    actions.slice(0, 3).forEach(action => {
      const button = document.createElement('button');
      button.className = 'sonnetix-ai-action';
      button.textContent = this.getActionLabel(action);
      button.addEventListener('click', () => this.handleAction(action));
      actionsEl.appendChild(button);
    });

    this.elements.messages.appendChild(actionsEl);
    this.scrollToBottom();
  }

  getActionLabel(action) {
    const labels = {
      show_events: '🎭 Show Events',
      book_tickets: '🎫 Book Tickets',
      payment_support: '💳 Payment Help',
      check_status: '📋 Check Status',
      contact_support: '📞 Contact Support',
      retry: '🔄 Try Again',
      search_events: '🔍 Search Events',
      show_details: '📄 Show Details',
      view_pricing: '💰 View Pricing'
    };
    return labels[action] || action.replace(/_/g, ' ');
  }

  async handleAction(action) {
    const actionMessages = {
      show_events: 'Show me upcoming events',
      book_tickets: 'I want to book tickets',
      payment_support: 'I need help with payment',
      check_status: 'Check my order status',
      contact_support: 'How do I contact support?',
      search_events: 'Help me search for events',
      show_details: 'Show me more details',
      view_pricing: 'What are the ticket prices?'
    };

    const message = actionMessages[action] || action.replace(/_/g, ' ');
    this.elements.input.value = message;
    await this.sendMessage();
  }

  formatMessage(text) {
    // Basic markdown-like formatting
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>')
      .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');
  }

  showTypingIndicator() {
    const typingEl = document.createElement('div');
    typingEl.className = 'sonnetix-ai-typing';
    typingEl.innerHTML = `
      <div class="sonnetix-ai-typing-dot"></div>
      <div class="sonnetix-ai-typing-dot"></div>
      <div class="sonnetix-ai-typing-dot"></div>
    `;
    this.elements.messages.appendChild(typingEl);
    this.scrollToBottom();
  }

  hideTypingIndicator() {
    const typing = this.elements.messages.querySelector('.sonnetix-ai-typing');
    if (typing) {
      typing.remove();
    }
  }

  scrollToBottom() {
    this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
  }

  async speakMessage(text) {
    if (!this.speechEnabled || !text) return;

    try {
      const response = await fetch(`${this.apiUrl}/speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: text.replace(/<[^>]*>/g, ''), // Strip HTML
          language: 'en'
        })
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        if (this.elements.speechButton) {
          this.elements.speechButton.classList.add('speaking');
        }

        audio.onended = () => {
          if (this.elements.speechButton) {
            this.elements.speechButton.classList.remove('speaking');
          }
          URL.revokeObjectURL(audioUrl);
        };

        await audio.play();
      }
    } catch (error) {
      console.warn('Speech synthesis failed:', error);
    }
  }

  // Public API methods
  sendCustomMessage(message) {
    this.elements.input.value = message;
    return this.sendMessage();
  }

  getConversations() {
    return this.conversations;
  }

  clearConversations() {
    this.conversations = [];
    this.elements.messages.innerHTML = '';
    if (this.config.showWelcome) {
      this.showWelcomeMessage();
    }
  }

  setUserId(userId) {
    this.userId = userId;
  }

  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }
}

// Global initialization for easy usage
window.SonneTixAI = SonneTixAI;

// Auto-initialize if configured
if (typeof window !== 'undefined' && window.SONNETIX_AI_CONFIG) {
  window.sonneTixAI = new SonneTixAI(window.SONNETIX_AI_CONFIG);
}