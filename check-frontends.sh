#!/bin/bash

# Frontend Health Check Script for SonneTix Services
# Continuously checks until all frontends are working

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Service configurations
declare -A SERVICES=(
    ["Event Service"]="https://sonnetix.izcy.tech/events/"
    ["Payment Service"]="https://sonnetix.izcy.tech/payments/"
    ["Ticketing Service"]="https://sonnetix.izcy.tech/ticketing/"
    ["Venue Service"]="https://sonnetix.izcy.tech/venues/"
)

declare -A EXPECTED_CONTENT=(
    ["Event Service"]="Event Management Service"
    ["Payment Service"]="Payment Processing Service"
    ["Ticketing Service"]="SonneTix - Ticketing Platform"
    ["Venue Service"]="Venue Management Service"
)

declare -A LOCAL_SERVICES=(
    ["Event Service"]="http://localhost:3001/"
    ["Payment Service"]="http://localhost:3004/"
    ["Ticketing Service"]="http://localhost:3003/"
    ["Venue Service"]="http://localhost:8000/"
)

# Function to check if content is HTML (not JSON)
check_frontend() {
    local service_name="$1"
    local url="$2"
    local expected="$3"
    local is_local="$4"

    echo -n "Checking $service_name... "

    # Fetch content with timeout
    response=$(curl -s -k -m 10 "$url" 2>/dev/null)
    http_code=$(curl -s -k -m 10 -w "%{http_code}" -o /dev/null "$url" 2>/dev/null)

    if [ "$http_code" != "200" ]; then
        echo -e "${RED}❌ HTTP $http_code${NC}"
        return 1
    fi

    # Check if response contains HTML (frontend) instead of JSON (API)
    if echo "$response" | grep -q "<!DOCTYPE html" && echo "$response" | grep -q "$expected"; then
        echo -e "${GREEN}✅ Frontend Working${NC}"
        if [ "$is_local" = "true" ]; then
            echo -e "   ${BLUE}→ HTML page with title containing '$expected'${NC}"
        else
            echo -e "   ${BLUE}→ Live frontend deployed successfully${NC}"
        fi
        return 0
    elif echo "$response" | grep -q "<!DOCTYPE html"; then
        echo -e "${YELLOW}⚠️  HTML page but wrong content${NC}"
        echo -e "   ${YELLOW}→ Expected: '$expected', Got HTML but different title${NC}"
        return 1
    elif echo "$response" | grep -q "^{.*}$"; then
        echo -e "${RED}❌ JSON Response (API mode)${NC}"
        echo -e "   ${RED}→ Service returning JSON instead of HTML frontend${NC}"
        return 1
    else
        echo -e "${RED}❌ Unknown Response${NC}"
        echo -e "   ${RED}→ Unexpected response format${NC}"
        echo -e "   ${YELLOW}→ First 100 chars: $(echo "$response" | head -c 100)...${NC}"
        return 1
    fi
}

# Function to check all services
check_all_services() {
    local mode="$1"  # "live" or "local"
    local all_working=true

    if [ "$mode" = "live" ]; then
        echo -e "\n${BLUE}🌐 Checking Live Domain Frontends...${NC}"
        echo "============================================="

        for service in "${!SERVICES[@]}"; do
            if ! check_frontend "$service" "${SERVICES[$service]}" "${EXPECTED_CONTENT[$service]}" "false"; then
                all_working=false
            fi
        done
    else
        echo -e "\n${BLUE}🏠 Checking Local Service Frontends...${NC}"
        echo "============================================="

        for service in "${!LOCAL_SERVICES[@]}"; do
            if ! check_frontend "$service" "${LOCAL_SERVICES[$service]}" "${EXPECTED_CONTENT[$service]}" "true"; then
                all_working=false
            fi
        done
    fi

    if [ "$all_working" = true ]; then
        echo -e "\n${GREEN}🎉 All frontends are working correctly!${NC}"
        return 0
    else
        echo -e "\n${YELLOW}⏳ Some frontends need deployment or are not ready yet...${NC}"
        return 1
    fi
}

# Function to show deployment status
show_deployment_info() {
    echo -e "\n${YELLOW}📋 Deployment Status Analysis:${NC}"
    echo "============================================="

    # Check what's working vs not working
    echo -e "${BLUE}Live Domain Status:${NC}"
    for service in "${!SERVICES[@]}"; do
        response=$(curl -s -k -m 5 "${SERVICES[$service]}" 2>/dev/null)
        if echo "$response" | grep -q "<!DOCTYPE html" && echo "$response" | grep -q "${EXPECTED_CONTENT[$service]}"; then
            echo -e "  ✅ $service: Frontend deployed"
        elif echo "$response" | grep -q "<!DOCTYPE html"; then
            echo -e "  ⚠️  $service: HTML page but not our frontend"
        elif echo "$response" | grep -q "^{.*}$"; then
            echo -e "  🔧 $service: API working but no frontend"
        else
            echo -e "  ❌ $service: Not accessible or unknown response"
        fi
    done

    echo -e "\n${BLUE}Recommended Actions:${NC}"
    echo "1. Deploy services to live server with frontend configurations"
    echo "2. Update nginx routing on live server"
    echo "3. Test locally first: ./check-frontends.sh local"
    echo "4. For local testing, run: docker-compose -f docker-compose-unified.yml up -d"
}

# Main execution
case "${1:-live}" in
    "local")
        echo -e "${YELLOW}🔍 SonneTix Frontend Health Check - LOCAL MODE${NC}"
        echo -e "${YELLOW}Checking local development servers...${NC}"

        max_attempts=10
        attempt=1

        while [ $attempt -le $max_attempts ]; do
            echo -e "\n${YELLOW}Attempt $attempt of $max_attempts${NC}"

            if check_all_services "local"; then
                echo -e "\n${GREEN}✅ SUCCESS: All local frontends are working!${NC}"
                echo -e "\n${BLUE}Local URLs:${NC}"
                for service in "${!LOCAL_SERVICES[@]}"; do
                    echo -e "  • $service: ${LOCAL_SERVICES[$service]}"
                done
                exit 0
            fi

            if [ $attempt -lt $max_attempts ]; then
                echo -e "\n${YELLOW}⏳ Waiting 5 seconds before next check...${NC}"
                sleep 5
            fi

            ((attempt++))
        done

        echo -e "\n${RED}❌ Local services not ready after $max_attempts attempts${NC}"
        echo -e "${YELLOW}💡 Try starting services: docker-compose -f docker-compose-unified.yml up -d${NC}"
        exit 1
        ;;

    "live"|"")
        echo -e "${YELLOW}🔍 SonneTix Frontend Health Check - LIVE DOMAIN MODE${NC}"
        echo -e "${YELLOW}Checking live domain deployments...${NC}"

        max_attempts=5
        attempt=1

        while [ $attempt -le $max_attempts ]; do
            echo -e "\n${YELLOW}Attempt $attempt of $max_attempts${NC}"

            if check_all_services "live"; then
                echo -e "\n${GREEN}✅ SUCCESS: All live frontends are working!${NC}"
                echo -e "\n${BLUE}Live URLs:${NC}"
                for service in "${!SERVICES[@]}"; do
                    echo -e "  • $service: ${SERVICES[$service]}"
                done
                exit 0
            fi

            if [ $attempt -eq 1 ]; then
                show_deployment_info
            fi

            if [ $attempt -lt $max_attempts ]; then
                echo -e "\n${YELLOW}⏳ Waiting 10 seconds before next check...${NC}"
                sleep 10
            fi

            ((attempt++))
        done

        echo -e "\n${RED}❌ Live frontends not fully deployed after $max_attempts attempts${NC}"
        echo -e "${YELLOW}💡 Services may need deployment to the live server${NC}"
        exit 1
        ;;

    "help"|"-h"|"--help")
        echo -e "${BLUE}SonneTix Frontend Health Check Script${NC}"
        echo ""
        echo "Usage:"
        echo "  ./check-frontends.sh [mode]"
        echo ""
        echo "Modes:"
        echo "  live    - Check live domain frontends (default)"
        echo "  local   - Check local development servers"
        echo "  help    - Show this help message"
        echo ""
        echo "Examples:"
        echo "  ./check-frontends.sh              # Check live domain"
        echo "  ./check-frontends.sh live         # Check live domain"
        echo "  ./check-frontends.sh local        # Check local servers"
        ;;

    *)
        echo -e "${RED}❌ Unknown mode: $1${NC}"
        echo -e "${YELLOW}Use './check-frontends.sh help' for usage information${NC}"
        exit 1
        ;;
esac