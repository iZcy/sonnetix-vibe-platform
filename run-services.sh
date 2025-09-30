#!/bin/bash

# SonneTix Platform Service Management Script
# ==========================================

echo "🚀 SonneTix Platform Service Management"
echo "======================================="

case "${1:-help}" in
    "unified"|"all")
        echo "🔄 Starting all services with unified configuration..."
        cd /home/teamuser/project

        # Build Event frontend first
        echo "📦 Building Event frontend..."
        cd Event && npm run frontend:build && cd ..

        # Start all services
        echo "🐳 Starting unified services..."
        docker compose -f docker-compose-unified.yml up -d

        echo "✅ All services started!"
        echo "🌐 Event Frontend: https://sonnetix.izcy.tech/events"
        echo "🔗 API Endpoints:"
        echo "   - Events: https://sonnetix.izcy.tech/events/api/"
        echo "   - Payments: https://sonnetix.izcy.tech/payments/api/"
        echo "   - Ticketing: https://sonnetix.izcy.tech/ticketing/api/"
        echo "   - Venues: https://sonnetix.izcy.tech/venues/api/"
        ;;

    "event")
        echo "🔄 Starting Event service only..."
        cd /home/teamuser/project/Event

        # Start Event service
        echo "🐳 Starting Event service..."
        docker compose up -d --build

        echo "✅ Event service started!"
        echo "🌐 Frontend: http://localhost (via nginx)"
        echo "🔗 API: http://localhost/events/api/"
        ;;

    "stop")
        echo "🛑 Stopping all services..."

        # Stop unified services
        cd /home/teamuser/project
        docker compose -f docker-compose-unified.yml down 2>/dev/null

        # Stop individual services
        for service in Event Payment Ticketing; do
            if [ -d "$service" ]; then
                cd "$service" 2>/dev/null && docker compose down 2>/dev/null && cd .. 2>/dev/null
            fi
        done

        echo "✅ All services stopped!"
        ;;

    "status")
        echo "📊 Service Status:"
        echo "=================="
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
        ;;

    "logs")
        echo "📋 Service Logs:"
        echo "================"
        if [ -n "$2" ]; then
            docker logs -f "$2"
        else
            echo "Usage: $0 logs <container_name>"
            echo "Available containers:"
            docker ps --format "{{.Names}}"
        fi
        ;;

    "help"|*)
        echo "Usage: $0 <command>"
        echo ""
        echo "Commands:"
        echo "  unified|all  - Start all services with unified configuration (RECOMMENDED)"
        echo "  event        - Start Event service only (for development)"
        echo "  stop         - Stop all services"
        echo "  status       - Show running services"
        echo "  logs <name>  - Show logs for specific service"
        echo "  help         - Show this help"
        echo ""
        echo "Examples:"
        echo "  $0 unified   # Start all services (production-like)"
        echo "  $0 event     # Start only Event service (development)"
        echo "  $0 stop      # Stop everything"
        echo "  $0 logs sonnetix-nginx-gateway"
        ;;
esac