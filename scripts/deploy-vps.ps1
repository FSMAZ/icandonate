# Push to GitHub (fsmaz) and deploy to Hostinger VPS.
# Usage:
#   .\scripts\deploy-vps.ps1           # push + deploy
#   .\scripts\deploy-vps.ps1 -NoPush   # deploy only (already pushed)
#   .\scripts\deploy-vps.ps1 -Upload   # force upload from local (no git pull on VPS)

param(
  [switch]$NoPush,
  [switch]$Upload
)

$ErrorActionPreference = "Stop"
$Key = Join-Path $env:USERPROFILE ".ssh\id_ed25519_icandonate"
$HostName = "187.127.213.99"
$User = "root"
$RemoteApp = "/var/www/icandonate"
$RepoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

if (-not (Test-Path $Key)) {
  Write-Error "SSH key missing: $Key"
}

Set-Location $RepoRoot

if (-not $NoPush) {
  Write-Host "==> Pushing to fsmaz/main..." -ForegroundColor Cyan
  git push fsmaz main
}

if ($Upload) {
  Write-Host "==> Uploading local code to VPS..." -ForegroundColor Cyan
  $Tar = Join-Path $env:TEMP "icandonate-deploy.tar.gz"
  if (Test-Path $Tar) { Remove-Item $Tar -Force }
  tar -czf $Tar --exclude=node_modules --exclude=.next --exclude=.git --exclude=.env -C $RepoRoot .
  scp -i $Key $Tar "${User}@${HostName}:/tmp/icandonate-deploy.tar.gz"
  ssh -i $Key "${User}@${HostName}" @"
set -e
cd $RemoteApp
# keep .env and .git if present
tar -xzf /tmp/icandonate-deploy.tar.gz -C $RemoteApp
rm -f /tmp/icandonate-deploy.tar.gz
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
pm2 restart icandonate --update-env || pm2 start npm --name icandonate -- start
pm2 save
curl -s -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:3000/
"@
} else {
  Write-Host "==> Deploying on VPS via git pull..." -ForegroundColor Cyan
  ssh -i $Key "${User}@${HostName}" "bash $RemoteApp/scripts/vps-deploy.sh"
}

Write-Host "==> Deploy finished. Check http://$HostName" -ForegroundColor Green
