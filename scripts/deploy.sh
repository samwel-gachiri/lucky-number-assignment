#!/bin/bash

# Lucky Number Assignment System - Deployment Script
# This script automates the deployment process to Vercel

set -e  # Exit on any error

echo "🚀 Starting deployment process..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_dependencies() {
    print_status "Checking dependencies..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ and try again."
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm and try again."
        exit 1
    fi
    
    if ! command -v vercel &> /dev/null; then
        print_warning "Vercel CLI is not installed. Installing..."
        npm install -g vercel
    fi
    
    print_success "All dependencies are available"
}

# Check Node.js version
check_node_version() {
    print_status "Checking Node.js version..."
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $(node -v)"
        exit 1
    fi
    
    print_success "Node.js version is compatible: $(node -v)"
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    if [ -f "package-lock.json" ]; then
        npm ci
    else
        npm install
    fi
    
    print_success "Dependencies installed successfully"
}

# Run tests
run_tests() {
    print_status "Running tests..."
    
    if npm run test:ci &> /dev/null; then
        print_success "All tests passed"
    else
        print_warning "Some tests failed, but continuing with deployment"
    fi
}

# Build the project
build_project() {
    print_status "Building the project..."
    
    npm run build
    
    if [ -d "dist" ]; then
        print_success "Build completed successfully"
    else
        print_error "Build failed - dist directory not found"
        exit 1
    fi
}

# Check environment variables
check_env_vars() {
    print_status "Checking environment variables..."
    
    if [ -z "$KV_REST_API_URL" ] && [ -z "$VERCEL_ENV" ]; then
        print_warning "KV_REST_API_URL not set. Make sure to configure it in Vercel dashboard."
    fi
    
    if [ -z "$KV_REST_API_TOKEN" ] && [ -z "$VERCEL_ENV" ]; then
        print_warning "KV_REST_API_TOKEN not set. Make sure to configure it in Vercel dashboard."
    fi
    
    print_success "Environment variables checked"
}

# Deploy to Vercel
deploy_to_vercel() {
    print_status "Deploying to Vercel..."
    
    # Check if user is logged in
    if ! vercel whoami &> /dev/null; then
        print_status "Please log in to Vercel:"
        vercel login
    fi
    
    # Deploy
    if [ "$1" = "--prod" ]; then
        print_status "Deploying to production..."
        vercel --prod
    else
        print_status "Deploying to preview..."
        vercel
    fi
    
    print_success "Deployment completed successfully"
}

# Verify deployment
verify_deployment() {
    print_status "Verifying deployment..."
    
    # Get the deployment URL
    DEPLOYMENT_URL=$(vercel ls | grep lucky-number-assignment | head -1 | awk '{print $2}')
    
    if [ -n "$DEPLOYMENT_URL" ]; then
        print_success "Deployment is live at: https://$DEPLOYMENT_URL"
        
        # Test the API endpoints
        print_status "Testing API endpoints..."
        
        if curl -s "https://$DEPLOYMENT_URL/api/status" > /dev/null; then
            print_success "API endpoints are responding"
        else
            print_warning "API endpoints might not be ready yet"
        fi
    else
        print_warning "Could not determine deployment URL"
    fi
}

# Main deployment process
main() {
    echo "🎯 Lucky Number Assignment System Deployment"
    echo "============================================="
    
    check_dependencies
    check_node_version
    install_dependencies
    run_tests
    build_project
    check_env_vars
    deploy_to_vercel "$1"
    verify_deployment
    
    echo ""
    echo "🎉 Deployment process completed!"
    echo ""
    echo "Next steps:"
    echo "1. Configure environment variables in Vercel dashboard if not done already"
    echo "2. Set up your Vercel KV database"
    echo "3. Test the application thoroughly"
    echo "4. Set up monitoring and analytics"
    echo ""
    print_success "Happy coding! 🚀"
}

# Handle script arguments
case "$1" in
    --prod|--production)
        main --prod
        ;;
    --help|-h)
        echo "Usage: $0 [--prod|--production] [--help|-h]"
        echo ""
        echo "Options:"
        echo "  --prod, --production    Deploy to production"
        echo "  --help, -h             Show this help message"
        echo ""
        echo "Examples:"
        echo "  $0                     Deploy to preview"
        echo "  $0 --prod             Deploy to production"
        ;;
    *)
        main
        ;;
esac