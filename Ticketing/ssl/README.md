# SSL Certificates

Place your SSL certificates in this directory:

## Required Files:
- `sonnetix.izcy.tech.crt` - SSL certificate file
- `sonnetix.izcy.tech.key` - SSL private key file

## Certificate Generation:

### Using Let's Encrypt (Recommended):
```bash
# Install certbot
sudo apt-get install certbot

# Generate certificate
sudo certbot certonly --standalone -d sonnetix.izcy.tech

# Copy certificates to this directory
sudo cp /etc/letsencrypt/live/sonnetix.izcy.tech/fullchain.pem ./sonnetix.izcy.tech.crt
sudo cp /etc/letsencrypt/live/sonnetix.izcy.tech/privkey.pem ./sonnetix.izcy.tech.key
sudo chmod 644 ./sonnetix.izcy.tech.crt
sudo chmod 600 ./sonnetix.izcy.tech.key
```

### Using Self-Signed Certificates (Development):
```bash
# Generate self-signed certificate
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout sonnetix.izcy.tech.key \
  -out sonnetix.izcy.tech.crt \
  -subj "/C=IN/ST=State/L=City/O=SonneTix/CN=sonnetix.izcy.tech"
```

## Permissions:
Ensure proper permissions on certificate files:
```bash
chmod 644 sonnetix.izcy.tech.crt
chmod 600 sonnetix.izcy.tech.key
```

## Renewal:
For Let's Encrypt certificates, set up automatic renewal:
```bash
# Add to crontab
0 12 * * * /usr/bin/certbot renew --quiet && docker-compose restart nginx
```