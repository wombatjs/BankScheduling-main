function Test-CommandExists {
  param([string]$Name)

  return $null -ne (Get-Command $Name -ErrorAction SilentlyContinue)
}

function Show-MissingCommand {
  param(
    [string]$Name,
    [string]$InstallHint
  )

  Write-Host ""
  Write-Host "$Name is not installed." -ForegroundColor Red
  Write-Host $InstallHint -ForegroundColor Yellow
}

$projectRoot = Split-Path -Parent $PSScriptRoot
$missingDependency = $false

if (-not (Test-CommandExists "node")) {
  Show-MissingCommand "Node.js" "Install Node.js 20+ from https://nodejs.org/."
  $missingDependency = $true
}

if (-not (Test-CommandExists "npm")) {
  Show-MissingCommand "npm" "Install Node.js, which includes npm."
  $missingDependency = $true
}

if (-not (Test-CommandExists "java")) {
  Show-MissingCommand "Java" "Install Java 17+ and make sure java is on PATH."
  $missingDependency = $true
}

if (-not (Test-CommandExists "mvn")) {
  Show-MissingCommand "Maven" "Install Maven 3.9+ and make sure mvn is on PATH."
  $missingDependency = $true
}

if ($missingDependency) {
  Write-Host ""
  Write-Host "After installing the missing tools, run this script again." -ForegroundColor Yellow
  exit 1
}

if (-not (Test-Path (Join-Path $projectRoot "node_modules"))) {
  Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
  Set-Location $projectRoot
  npm ci

  if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
  }
}

$backendCommand = "Set-Location '$projectRoot'; mvn spring-boot:run"

Write-Host "Starting Spring Boot backend in a new PowerShell window..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @("-NoExit", "-Command", $backendCommand) | Out-Null

Write-Host "Starting Vite frontend..." -ForegroundColor Cyan
Set-Location $projectRoot
npm run dev:frontend
exit $LASTEXITCODE
