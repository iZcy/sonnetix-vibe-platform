# Manual Deployment Commands

Since Docker requires elevated permissions, here are the exact commands to run:

## 1. Deploy the Services

```bash
cd /home/teamuser/project/Ticketing

# Build and start services
sudo docker compose -f docker-compose.simple.yml up -d --build

# Wait for services to start
sleep 10

# Check if services are running
sudo docker compose -f docker-compose.simple.yml ps
```

## 2. Run Database Migrations

```bash
# Wait for database to be ready
sleep 15

# Run migrations
sudo docker compose -f docker-compose.simple.yml exec ticketing-service npm run migrate
```

## 3. Test Service Health

```bash
# Test if service is responding
curl http://localhost:3003/api/v1/health

# Check service status
curl http://localhost:3003/api/v1/status

# View API documentation
curl http://localhost:3003/api/v1/docs
```

## 4. Check Service Logs (if needed)

```bash
# View logs
sudo docker compose -f docker-compose.simple.yml logs -f

# View specific service logs
sudo docker compose -f docker-compose.simple.yml logs ticketing-service
sudo docker compose -f docker-compose.simple.yml logs ticketing-db
```

## 5. Nginx Integration

Once the service is running on localhost:3003, you need to integrate with your existing Nginx configuration.

### Find your Nginx config:
```bash
sudo find /etc/nginx -name "*sonnetix*" -type f
# or check common locations:
ls -la /etc/nginx/sites-enabled/
ls -la /etc/nginx/conf.d/
```

### Add the configuration:
Copy the content from `nginx-ticketing-integration.conf` to your existing Nginx configuration for `sonnetix.izcy.tech`.

**Important:** Add the location blocks BEFORE any catch-all Laravel location.

### Test and reload:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

### Test integration:
```bash
curl https://sonnetix.izcy.tech/ticketing/api/v1/health
```

## Troubleshooting

If Docker commands fail:
```bash
# Check Docker status
sudo systemctl status docker

# Start Docker if stopped
sudo systemctl start docker

# Check Docker permissions
groups $USER
```

If service doesn't start:
```bash
# Check container status
sudo docker compose -f docker-compose.simple.yml ps

# View container logs
sudo docker compose -f docker-compose.simple.yml logs
```