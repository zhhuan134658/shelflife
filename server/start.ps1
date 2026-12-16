$ErrorActionPreference = 'Stop'
$credentialPath = Join-Path $env:LOCALAPPDATA 'PostgreSQL\G-freshguard_app.credential.xml'
if (-not (Test-Path -LiteralPath $credentialPath)) {
    throw "Database credential not found: $credentialPath"
}
$credential = Import-Clixml -LiteralPath $credentialPath
$env:DATABASE_URL = "postgresql://freshguard_app:$($credential.GetNetworkCredential().Password)@127.0.0.1:5432/freshguard"
$env:PUBLIC_BASE_URL = 'http://192.168.3.33:3000'
$env:PORT = '3000'
$deepseekCredentialPath = Join-Path $env:LOCALAPPDATA 'Freshguard\deepseek.credential.xml'
if (Test-Path -LiteralPath $deepseekCredentialPath) {
    $deepseekCredential = Import-Clixml -LiteralPath $deepseekCredentialPath
    $env:DEEPSEEK_API_KEY = $deepseekCredential.GetNetworkCredential().Password
}
$targetUrl = [uri]'https://api.deepseek.com'
$proxyUrl = [System.Net.WebRequest]::GetSystemWebProxy().GetProxy($targetUrl)
if ($proxyUrl.AbsoluteUri -ne $targetUrl.AbsoluteUri) {
    $env:DEEPSEEK_PROXY_URL = $proxyUrl.AbsoluteUri
}
Set-Location -LiteralPath $PSScriptRoot
& node index.js
