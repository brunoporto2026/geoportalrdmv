$ErrorActionPreference = "Stop"

$RepoDir = "C:\Webgis"
$RemoteUrl = "https://github.com/brunoporto2026/geoportalrdmv.git"
$TempSync = Join-Path $env:TEMP "geoportalrdmv_sync"

# Localizar Git
$GitExe = Join-Path $env:LOCALAPPDATA "MinGit\cmd\git.exe"
if (-not (Test-Path $GitExe)) {
    $GitCmd = Get-Command git -ErrorAction SilentlyContinue
    if ($GitCmd) {
        $GitExe = $GitCmd.Source
    } else {
        Write-Host "[ERRO] Git nao encontrado no sistema." -ForegroundColor Red
        exit 1
    }
}

Write-Host "1. Verificando alteracoes locais em $RepoDir..." -ForegroundColor Cyan
Set-Location $RepoDir

& $GitExe add -A
$localStatus = & $GitExe status --porcelain
if ($localStatus) {
    & $GitExe commit -m "Atualizacao do Geo Portal Rio Doce Mais Vida"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERRO] Falha ao criar commit local." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "   Nenhuma alteracao local pendente de commit." -ForegroundColor Gray
}

Write-Host "2. Baixando estado atual do GitHub (branch main)..." -ForegroundColor Cyan
if (Test-Path $TempSync) {
    Remove-Item -Recurse -Force $TempSync
}

& $GitExe clone --depth 1 --branch main $RemoteUrl $TempSync
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERRO] Nao foi possivel clonar o repositorio do GitHub." -ForegroundColor Red
    exit 1
}

# Garantir identidade git no diretorio temporario
$userName = & $GitExe config user.name
$userEmail = & $GitExe config user.email
if (-not $userName) { $userName = "brunoporto2026" }
if (-not $userEmail) { $userEmail = "brunoporto2026@users.noreply.github.com" }
& $GitExe -C $TempSync config user.name $userName
& $GitExe -C $TempSync config user.email $userEmail

Write-Host "3. Sincronizando pasta Webgis/ com as camadas atuais..." -ForegroundColor Cyan
$TargetWebgis = Join-Path $TempSync "Webgis"
if (Test-Path $TargetWebgis) {
    Remove-Item -Recurse -Force $TargetWebgis
}
New-Item -ItemType Directory -Path $TargetWebgis -Force | Out-Null

$trackedFiles = & $GitExe -C $RepoDir ls-files
$copiedCount = 0
foreach ($relPath in $trackedFiles) {
    if (-not $relPath) { continue }
    $srcPath = Join-Path $RepoDir ($relPath -replace '/', '\')
    if (Test-Path $srcPath -PathType Leaf) {
        $dstPath = Join-Path $TargetWebgis ($relPath -replace '/', '\')
        $dstParent = Split-Path -Parent $dstPath
        if (-not (Test-Path $dstParent)) {
            New-Item -ItemType Directory -Path $dstParent -Force | Out-Null
        }
        Copy-Item -Path $srcPath -Destination $dstPath -Force
        $copiedCount++
    }
}
Write-Host "   $copiedCount arquivos preparados em Webgis/." -ForegroundColor Gray

Write-Host "4. Preparando commit para o GitHub..." -ForegroundColor Cyan
& $GitExe -C $TempSync add -A
$syncStatus = & $GitExe -C $TempSync status --porcelain
if (-not $syncStatus) {
    Write-Host "[INFO] O GitHub ja esta 100% atualizado com os arquivos locais!" -ForegroundColor Green
    Remove-Item -Recurse -Force $TempSync
    exit 0
}

& $GitExe -C $TempSync commit -m "Atualiza Webgis - Geo Portal Rio Doce Mais Vida"
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERRO] Falha ao criar commit de sincronizacao." -ForegroundColor Red
    exit 1
}

if ($env:DRY_RUN_SYNC -eq "1") {
    Write-Host "[DRY-RUN] Arquivos prontos no commit:" -ForegroundColor Yellow
    & $GitExe -C $TempSync show --stat HEAD
    Remove-Item -Recurse -Force $TempSync
    exit 0
}

Write-Host "5. Enviando para o GitHub (faca login se solicitado)..." -ForegroundColor Cyan
& $GitExe -C $TempSync push origin main
$pushExit = $LASTEXITCODE

Remove-Item -Recurse -Force $TempSync -ErrorAction SilentlyContinue

if ($pushExit -eq 0) {
    & $GitExe -C $RepoDir fetch origin main --quiet 2>$null
    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host " [SUCESSO] Geo Portal atualizado no GitHub!" -ForegroundColor Green
    Write-Host " Repositorio: https://github.com/brunoporto2026/geoportalrdmv" -ForegroundColor White
    Write-Host " Geo Portal (1-2 min): https://brunoporto2026.github.io/geoportalrdmv/Webgis/" -ForegroundColor Cyan
    Write-Host "========================================================" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Red
    Write-Host " [ATENCAO] Nao foi possivel concluir o envio (git push)." -ForegroundColor Red
    Write-Host " Verifique seu login/Personal Access Token no GitHub." -ForegroundColor Yellow
    Write-Host "========================================================" -ForegroundColor Red
    exit 1
}
