#!/bin/bash

# SonneTix Platform Service Testing Script
# Tests all service endpoints to verify they show unique interfaces

echo "🔍 Testing SonneTix Platform Services..."
echo "============================================="

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

BASE_URL="https://sonnetix.izcy.tech"

# Function to test service endpoint
test_service() {
    local service_name="$1"
    local endpoint="$2"
    local expected_pattern="$3"

    echo -e "\n${YELLOW}Testing ${service_name}...${NC}"
    echo "Endpoint: ${BASE_URL}${endpoint}"

    response=$(curl -s -k -w "\n%{http_code}" "${BASE_URL}${endpoint}")
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n -1)

    if [ "$http_code" = "200" ]; then
        if echo "$body" | grep -q "$expected_pattern"; then
            echo -e "${GREEN}✅ ${service_name}: UNIQUE RESPONSE DETECTED${NC}"
            echo "Response contains: $expected_pattern"
        else
            echo -e "${RED}❌ ${service_name}: RESPONSE NOT UNIQUE${NC}"
            echo "Expected pattern: $expected_pattern"
            echo "Actual response: $(echo "$body" | head -c 200)..."
        fi
    else
        echo -e "${RED}❌ ${service_name}: HTTP ERROR $http_code${NC}"
        echo "Response: $body"
    fi
}

# Test each service with unique identifiers
echo -e "${YELLOW}Testing service health endpoints...${NC}"

test_service "Event Service" "/events/api/v1/health" "event"
test_service "Payment Service" "/payments/api/health" "payment"
test_service "Ticketing Service" "/ticketing/api/v1/health" "ticket"
test_service "Venue Service" "/venues/api/health" "venue"

# Test API documentation endpoints
echo -e "\n${YELLOW}Testing service documentation endpoints...${NC}"

test_service "Event API Docs" "/events/api/v1/docs" "Event"
test_service "Ticketing API Docs" "/ticketing/api/v1/docs" "Ticket"

# Test service-specific endpoints
echo -e "\n${YELLOW}Testing service-specific endpoints...${NC}"

test_service "Event Listing" "/events/api/v1/events" "events"
test_service "Payment Methods" "/payments/api/payment-methods" "payment"
test_service "Ticket Validation" "/ticketing/api/v1/validations/statistics" "validation"
test_service "Venue Admin" "/venues/admin" "filament"

# Test main gateway
echo -e "\n${YELLOW}Testing main gateway...${NC}"
test_service "Main Gateway" "/" "SonneTix Platform"

echo -e "\n${YELLOW}=============================================${NC}"
echo -e "${YELLOW}Service Testing Complete!${NC}"
echo -e "\n${YELLOW}If any services show identical responses, check:${NC}"
echo "1. Port conflicts in docker-compose files"
echo "2. nginx upstream configurations"
echo "3. Service container names and networking"
echo -e "\n${YELLOW}To fix issues, run:${NC}"
echo "docker-compose -f docker-compose-unified.yml down"
echo "docker-compose -f docker-compose-unified.yml up -d"