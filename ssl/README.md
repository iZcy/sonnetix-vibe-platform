# SSL Certificates for SonneTix Platform

This directory contains SSL certificates for the `sonnetix.izcy.tech` domain.

## Development Setup (Self-Signed Certificates)

For development environments, you can generate self-signed certificates:

```bash
# Create the ssl directory if it doesn't exist
mkdir -p ssl

# Generate self-signed certificate
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout ssl/sonnetix.izcy.tech.key \
  -out ssl/sonnetix.izcy.tech.crt \
  -subj "/C=US/ST=State/L=City/O=SonneTix/CN=sonnetix.izcy.tech"

# Set appropriate permissions
chmod 600 ssl/sonnetix.izcy.tech.key
chmod 644 ssl/sonnetix.izcy.tech.crt
```

## Production Setup

For production, use certificates from a trusted Certificate Authority:

1. **Let's Encrypt (Recommended)**:
   ```bash
   # Install certbot
   sudo apt-get install certbot

   # Generate certificate
   sudo certbot certonly --standalone -d sonnetix.izcy.tech

   # Copy certificates to ssl directory
   sudo cp /etc/letsencrypt/live/sonnetix.izcy.tech/fullchain.pem ssl/sonnetix.izcy.tech.crt
   sudo cp /etc/letsencrypt/live/sonnetix.izcy.tech/privkey.pem ssl/sonnetix.izcy.tech.key
   ```

2. **Commercial Certificate Authority**:
   - Purchase SSL certificate from a trusted CA
   - Place certificate files in this directory with the correct names

## File Structure

```
ssl/
├── sonnetix.izcy.tech.crt  # Certificate file
├── sonnetix.izcy.tech.key  # Private key file
└── README.md               # This file
```

## Security Notes

- **Never commit private keys to version control**
- Set restrictive permissions on key files (600)
- Use strong certificates in production (at least 2048-bit RSA)
- Regularly update certificates before expiration

## Docker Volume Mapping

The SSL certificates are mounted as read-only volumes in nginx containers:

```yaml
volumes:
  - ./ssl:/etc/ssl:ro
```

This maps the local `ssl/` directory to `/etc/ssl/` inside the nginx container.

## Troubleshooting

1. **Certificate not found**: Ensure files exist and have correct names
2. **Permission denied**: Check file permissions and ownership
3. **Certificate invalid**: Verify certificate format and expiration date
4. **Browser warnings**: Expected with self-signed certificates in development