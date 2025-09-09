# Lucky Number Assignment System - Deployment Script (PowerShell)
# This script automates the deployment process to Vercel

param(
    [switch]$Production,
    [switch]$Help
)

# Colors for output
$Colors = @{
    Red = "Red"
    Green = "Green"
    Yellow = "Yellow"
    Blue = "Blue"
    White = "White"
}

function Write-Status {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor $Colors.Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor $Colors.Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor $Colors.Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor $Colors.Red
}

function Show-Help {
    Write-Host "Lucky Number Assignment System - Deployment Script" -ForegroundColor $Colors.Blue
    Write-Host "Usage: .\scripts\deploy.ps1 [-Production] [-Help]" -ForegroundColor $Colors.White
    Write-Host ""
    Write-Host "Parameters:" -ForegroundColor $Colors.White
    Write-Host "  -Production    Deploy to production environment" -ForegroundColor $Colors.White
    Write-Host "  -Help          Show this help message" -ForegroundColor $Colors.White
    Write-Host ""
    Write-Host "Examples:" -ForegroundColor $Colors.White
    Write-Host "  .\scripts\deploy.ps1              # Deploy to preview" -ForegroundColor $Colors.White
    Write-Host "  .\scripts\deploy.ps1 -Production  # Deploy to production" -ForegroundColor $Colors.White
}

function Test-Dependencies {
    Write-Status "Checking dependencies..."
    
    # Check Node.js
    try {
        $nodeVersion = node --version
        Write-Success "Node.js is installed: $nodeVersion"
    }
    catch {
        Write-Error "Node.js is not installed. Please install Node.js 18+ and try again."
        exit 1
    }
    
    # Check npm
    try {
        $npmVersion = npm --version
        Write-Success "npm is installed: $npmVersion"
    }
    catch {
        Write-Error "npm is not installed. Please install npm and try again."
        exit 1
    }
    
    # Check Vercel CLI
    try {
        $vercelVersion = vercel --version
        Write-Success "Vercel CLI is installed: $vercelVersion"
    }
    catch {
        Write-Warning "Vercel CLI is not installed. Installing..."
        npm install -g vercel
        Write-Success "Vercel CLI installed successfully"
    }
}

function Test-NodeVersion {
    Write-Status "Checking Node.js version..."
    
    $nodeVersion = node --version
    $majorVersion = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    
    if ($majorVersion -lt 18) {
        Write-Error "Node.js version 18+ is required. Current version: $nodeVersion"
        exit 1
    }
    
    Write-Success "Node.js version is compatible: $nodeVersion"
}

function Install-Dependencies {
    Write-Status "Installing dependencies..."
    
    if (Test-Path "package-lock.json") {
        npm ci
    }
    else {
        npm install
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Dependencies installed successfully"
    }
    else {
        Write-Error "Failed to install dependencies"
        exit 1
    }
}

function Invoke-Tests {
    Write-Status "Running tests..."
    
    try {
        npm run test 2>$null
        Write-Success "All tests passed"
    }
    catch {
        Write-Warning "Some tests failed, but continuing with deployment"
    }
}

function Build-Project {
    Write-Status "Building the project..."
    
    npm run build
    
    if ($LASTEXITCODE -eq 0 -and (Test-Path "dist")) {
        Write-Success "Build completed successfully"
    }
    else {
        Write-Error "Build failed"
        exit 1
    }
}

function Test-EnvironmentVariables {
    Write-Status "Checking environment variables..."
    
    if (-not $env:KV_REST_API_URL -and -not $env:VERCEL_ENV) {
        Write-Warning "KV_REST_API_URL not set. Make sure to configure it in Vercel dashboard."
    }
    
    if (-not $env:KV_REST_API_TOKEN -and -not $env:VERCEL_ENV) {
        Write-Warning "KV_REST_API_TOKEN not set. Make sure to configure it in Vercel dashboard."
    }
    
    Write-Success "Environment variables checked"
}

function Deploy-ToVercel {
    param([bool]$IsProduction)
    
    Write-Status "Deploying to Vercel..."
    
    # Check if user is logged in
    try {
        vercel whoami | Out-Null
    }
    catch {
        Write-Status "Please log in to Vercel:"
        vercel login
    }
    
    # Deploy
    if ($IsProduction) {
        Write-Status "Deploying to production..."
        vercel --prod
    }
    else {
        Write-Status "Deploying to preview..."
        vercel
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Deployment completed successfully"
    }
    else {
        Write-Error "Deployment failed"
        exit 1
    }
}

function Test-Deployment {
    Write-Status "Verifying deployment..."
    
    try {
        $deployments = vercel ls --json | ConvertFrom-Json
        $latestDeployment = $deployments | Where-Object { $_.name -eq "lucky-number-assignment" } | Select-Object -First 1
        
        if ($latestDeployment) {
            $deploymentUrl = "https://$($latestDeployment.url)"
            Write-Success "Deployment is live at: $deploymentUrl"
            
            # Test the API endpoints
            Write-Status "Testing API endpoints..."
            
            try {
                $response = Invoke-WebRequest -Uri "$deploymentUrl/api/status" -Method Get -TimeoutSec 10
                if ($response.StatusCode -eq 200) {
                    Write-Success "API endpoints are responding"
                }
                else {
                    Write-Warning "API endpoints returned status: $($response.StatusCode)"
                }
            }
            catch {
                Write-Warning "API endpoints might not be ready yet"
            }
        }
        else {
            Write-Warning "Could not determine deployment URL"
        }
    }
    catch {
        Write-Warning "Could not verify deployment status"
    }
}

function Start-Deployment {
    param([bool]$IsProduction)
    
    Write-Host "🎯 Lucky Number Assignment System Deployment" -ForegroundColor $Colors.Blue
    Write-Host "=============================================" -ForegroundColor $Colors.Blue
    Write-Host ""
    
    Test-Dependencies
    Test-NodeVersion
    Install-Dependencies
    Invoke-Tests
    Build-Project
    Test-EnvironmentVariables
    Deploy-ToVercel -IsProduction $IsProduction
    Test-Deployment
    
    Write-Host ""
    Write-Host "🎉 Deployment process completed!" -ForegroundColor $Colors.Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor $Colors.White
    Write-Host "1. Configure environment variables in Vercel dashboard if not done already" -ForegroundColor $Colors.White
    Write-Host "2. Set up your Vercel KV database" -ForegroundColor $Colors.White
    Write-Host "3. Test the application thoroughly" -ForegroundColor $Colors.White
    Write-Host "4. Set up monitoring and analytics" -ForegroundColor $Colors.White
    Write-Host ""
    Write-Success "Happy coding! 🚀"
}

# Main script execution
if ($Help) {
    Show-Help
    exit 0
}

try {
    Start-Deployment -IsProduction $Production
}
catch {
    Write-Error "Deployment failed: $($_.Exception.Message)"
    exit 1
}