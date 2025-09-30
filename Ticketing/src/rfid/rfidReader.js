const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const EventEmitter = require('events');

class RFIDReader extends EventEmitter {
  constructor(options = {}) {
    super();

    this.port = null;
    this.parser = null;
    this.isConnected = false;
    this.isReading = false;

    this.config = {
      port: options.port || process.env.RFID_PORT || '/dev/ttyUSB0',
      baudRate: options.baudRate || parseInt(process.env.RFID_BAUDRATE) || 9600,
      timeout: options.timeout || parseInt(process.env.RFID_TIMEOUT) || 5000,
      autoReconnect: options.autoReconnect !== false,
      reconnectInterval: options.reconnectInterval || 3000
    };

    this.lastReadTime = 0;
    this.debounceTime = 1000;
    this.cardCache = new Map();
  }

  async connect() {
    try {
      if (this.isConnected) {
        console.log('RFID Reader already connected');
        return true;
      }

      console.log(`Connecting to RFID reader on ${this.config.port}...`);

      this.port = new SerialPort({
        path: this.config.port,
        baudRate: this.config.baudRate,
        autoOpen: false
      });

      this.parser = this.port.pipe(new ReadlineParser({ delimiter: '\r\n' }));

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error(`Connection timeout after ${this.config.timeout}ms`));
        }, this.config.timeout);

        this.port.open((err) => {
          clearTimeout(timeout);

          if (err) {
            console.error('Failed to open RFID port:', err);
            reject(err);
            return;
          }

          this.isConnected = true;
          console.log('✅ RFID Reader connected successfully');
          this.setupEventHandlers();
          resolve(true);
        });
      });

    } catch (error) {
      console.error('RFID Connection Error:', error);
      const rfidError = new Error('Failed to connect to RFID reader');
      rfidError.name = 'RFIDConnectionError';
      throw rfidError;
    }
  }

  setupEventHandlers() {
    this.parser.on('data', (data) => {
      this.handleCardRead(data.trim());
    });

    this.port.on('error', (err) => {
      console.error('RFID Port Error:', err);
      this.isConnected = false;
      this.emit('error', err);

      if (this.config.autoReconnect) {
        this.attemptReconnect();
      }
    });

    this.port.on('close', () => {
      console.log('RFID Port closed');
      this.isConnected = false;
      this.emit('disconnected');

      if (this.config.autoReconnect) {
        this.attemptReconnect();
      }
    });
  }

  handleCardRead(cardData) {
    const now = Date.now();

    if (now - this.lastReadTime < this.debounceTime) {
      return;
    }

    this.lastReadTime = now;

    if (!cardData || cardData.length === 0) {
      return;
    }

    console.log(`RFID Card detected: ${cardData.substring(0, 8)}...`);

    const parsedData = this.parseCardData(cardData);

    if (parsedData.valid) {
      this.emit('cardRead', parsedData);
    } else {
      this.emit('invalidCard', { raw: cardData, error: parsedData.error });
    }
  }

  parseCardData(rawData) {
    try {
      if (rawData.length < 8) {
        return { valid: false, error: 'Card data too short' };
      }

      if (!/^[0-9A-Fa-f]+$/.test(rawData)) {
        return { valid: false, error: 'Invalid hexadecimal format' };
      }

      const cardId = rawData.toUpperCase();
      const timestamp = Date.now();

      return {
        valid: true,
        cardId,
        timestamp,
        raw: rawData,
        formatted: this.formatCardId(cardId)
      };

    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  formatCardId(cardId) {
    return cardId.match(/.{1,4}/g)?.join(':') || cardId;
  }

  async validateCard(cardData) {
    try {
      if (!cardData.valid) {
        return {
          success: false,
          error: 'Invalid card data',
          details: cardData.error
        };
      }

      const cachedResult = this.cardCache.get(cardData.cardId);
      if (cachedResult && (Date.now() - cachedResult.timestamp < 5000)) {
        return cachedResult.result;
      }

      const result = {
        success: true,
        cardId: cardData.cardId,
        timestamp: cardData.timestamp,
        formatted: cardData.formatted
      };

      this.cardCache.set(cardData.cardId, {
        result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      return {
        success: false,
        error: 'Card validation failed',
        details: error.message
      };
    }
  }

  startReading() {
    if (!this.isConnected) {
      throw new Error('RFID reader not connected');
    }

    if (this.isReading) {
      console.log('RFID reader already reading');
      return;
    }

    this.isReading = true;
    console.log('📖 RFID reader started');
    this.emit('readingStarted');
  }

  stopReading() {
    this.isReading = false;
    console.log('⏹️  RFID reader stopped');
    this.emit('readingStopped');
  }

  async disconnect() {
    return new Promise((resolve) => {
      if (!this.isConnected || !this.port) {
        resolve();
        return;
      }

      this.stopReading();
      this.config.autoReconnect = false;

      this.port.close((err) => {
        if (err) {
          console.error('Error closing RFID port:', err);
        }

        this.isConnected = false;
        this.port = null;
        this.parser = null;
        console.log('RFID reader disconnected');
        resolve();
      });
    });
  }

  attemptReconnect() {
    if (this.reconnectTimeout) {
      return;
    }

    console.log(`Attempting to reconnect RFID reader in ${this.config.reconnectInterval}ms...`);

    this.reconnectTimeout = setTimeout(async () => {
      this.reconnectTimeout = null;

      try {
        await this.connect();
        if (this.isReading) {
          this.startReading();
        }
      } catch (error) {
        console.error('Reconnection failed:', error.message);
        this.attemptReconnect();
      }
    }, this.config.reconnectInterval);
  }

  getStatus() {
    return {
      connected: this.isConnected,
      reading: this.isReading,
      port: this.config.port,
      baudRate: this.config.baudRate,
      lastReadTime: this.lastReadTime,
      cacheSize: this.cardCache.size
    };
  }

  clearCache() {
    this.cardCache.clear();
  }

  async testConnection() {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      return {
        success: true,
        status: this.getStatus(),
        message: 'RFID reader connection test successful'
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
        status: this.getStatus()
      };
    }
  }
}

module.exports = RFIDReader;