# Деплой голосового релея: проверка токена, секрет, публикация Worker-а.
# Секреты в лог не печатаются. Запуск из D:\neuroexpert-vitrina:
#   powershell -ExecutionPolicy Bypass -File voice\deploy.ps1

$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

function Read-Env {
    $map = @{}
    foreach ($line in Get-Content ".env" -ErrorAction SilentlyContinue) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
            $map[$matches[1]] = $matches[2]
        }
    }
    return $map
}

$env = Read-Env
$polyKey = $env["POLYAI_API_KEY"]
$cfToken = $env["CLOUDFLARE_API_TOKEN"]
$cfAccount = $env["CLOUDFLARE_ACCOUNT_ID"]

foreach ($pair in @(@("POLYAI_API_KEY", $polyKey), @("CLOUDFLARE_API_TOKEN", $cfToken))) {
    if (-not $pair[1]) { Write-Host "НЕ ЗАПОЛНЕНО: $($pair[0]) в .env"; exit 1 }
}

# 1. Токен Cloudflare живой?
Write-Host "— проверяю токен Cloudflare"
$headers = @{ Authorization = "Bearer $cfToken" }
try {
    $verify = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/user/tokens/verify" -Headers $headers -TimeoutSec 20
} catch {
    Write-Host "ТОКЕН НЕ ПРОШЁЛ: $($_.Exception.Message)"; exit 1
}
if (-not $verify.success) { Write-Host "ТОКЕН ОТКЛОНЁН"; exit 1 }
Write-Host "  токен рабочий, статус: $($verify.result.status)"

# 2. Account ID: из .env, иначе тянем сами
if (-not $cfAccount) {
    Write-Host "— Account ID не задан, запрашиваю у Cloudflare"
    $acc = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/accounts" -Headers $headers -TimeoutSec 20
    if ($acc.success -and $acc.result.Count -ge 1) {
        $cfAccount = $acc.result[0].id
        Write-Host "  взят Account ID (первый в списке): $cfAccount"
        if ($acc.result.Count -gt 1) {
            Write-Host "  ВНИМАНИЕ: аккаунтов несколько — впиши нужный в .env строкой CLOUDFLARE_ACCOUNT_ID"
            $acc.result | ForEach-Object { Write-Host "    $($_.id)  $($_.name)" }
        }
    } else {
        Write-Host "АККАУНТЫ НЕ ПРОЧИТАЛИСЬ: впиши CLOUDFLARE_ACCOUNT_ID в .env вручную"; exit 1
    }
}

# 3. Секрет для релея
Write-Host "— загружаю POLY_API_KEY в релей"
$env:CLOUDFLARE_API_TOKEN = $cfToken
$env:CLOUDFLARE_ACCOUNT_ID = $cfAccount
Push-Location voice
try {
    $polyKey | npx --yes wrangler secret put POLY_API_KEY --name "vitrina-voice-relay" 2>&1 | Select-Object -Last 3

    # 4. Публикация Worker-а с маршрутом ai-deryabin.ru/realtime-relay*
    Write-Host "— публикую Worker"
    npx --yes wrangler deploy 2>&1 | Select-Object -Last 12
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "Готово. Проверь релей:"
Write-Host "  wscat -c wss://ai-deryabin.ru/realtime-relay   (или просто открой витрину)"