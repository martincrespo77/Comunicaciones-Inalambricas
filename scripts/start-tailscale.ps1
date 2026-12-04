# Operacion Espectro - FIE
# Modo tablet / celular: compila la version PWA y la sirve en la red (LAN + Tailscale) en el puerto 4173.
# Uso: doble clic en Iniciar-Tailscale.bat (o: powershell -ExecutionPolicy Bypass -File scripts\start-tailscale.ps1)
# Archivo en ASCII a proposito: Windows PowerShell 5.1 lee los .ps1 sin BOM como ANSI.

$ErrorActionPreference = 'Stop'
$Port = 4173

function Write-Step([string]$Text) { Write-Host ''; Write-Host "==> $Text" -ForegroundColor Cyan }
function Write-Warn([string]$Text) { Write-Host "    $Text" -ForegroundColor Yellow }

# 1. Ubicarse en la raiz del proyecto (carpeta padre de scripts\).
$Root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root
Write-Host "Operacion Espectro - Modo tablet / celular (Tailscale + PWA)" -ForegroundColor White
Write-Host "Carpeta: $Root"

if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
  Write-Host 'No se encontro npm. Instala Node.js desde https://nodejs.org y volve a intentar.' -ForegroundColor Red
  exit 1
}

# 2. Dependencias.
if (-not (Test-Path -LiteralPath (Join-Path $Root 'node_modules'))) {
  Write-Step 'Instalando dependencias por primera vez (npm install)...'
  & npm.cmd install
  if ($LASTEXITCODE -ne 0) { Write-Host 'Fallo npm install.' -ForegroundColor Red; exit 1 }
}

# 3. Build optimizado con Service Worker y manifest.
Write-Step 'Compilando la version de produccion (npm run build)...'
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { Write-Host 'Fallo la compilacion.' -ForegroundColor Red; exit 1 }

# 4. IP de Tailscale (si esta instalado y conectado) e IPs IPv4 de la red local.
Write-Step 'Detectando direcciones de red...'
$TailscaleIp = $null
$TailscaleExe = Get-Command tailscale.exe -ErrorAction SilentlyContinue
if (-not $TailscaleExe) {
  $Candidate = Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
  if (Test-Path -LiteralPath $Candidate) { $TailscaleExe = Get-Command $Candidate }
}
if ($TailscaleExe) {
  try {
    $Out = & $TailscaleExe.Source ip -4 2>$null
    if ($LASTEXITCODE -eq 0 -and $Out) { $TailscaleIp = (@($Out) | Select-Object -First 1).ToString().Trim() }
  } catch { $TailscaleIp = $null }
  if (-not $TailscaleIp) { Write-Warn 'Tailscale esta instalado pero no conectado. Abrilo e inicia sesion.' }
} else {
  Write-Warn 'Tailscale no esta instalado (https://tailscale.com/download). Igual podes usar la red local.'
}

$LanIps = @()
try {
  $LanIps = @(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction Stop |
    Where-Object {
      $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and
      $_.IPAddress -ne $TailscaleIp -and $_.IPAddress -notmatch '^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.'
    } | Select-Object -ExpandProperty IPAddress)
} catch { $LanIps = @() }

# 5. Firewall: solo consulta (no modifica nada).
Write-Step "Verificando el Firewall de Windows (puerto $Port)..."
# Se usa la API COM HNetCfg.FwPolicy2 porque Get-NetFirewallRule exige Administrador.
# Direction 1 = entrada, Action 1 = permitir, Protocol 6 = TCP.
$HasRule = $null
try {
  $Policy = New-Object -ComObject HNetCfg.FwPolicy2
  $HasRule = [bool](@($Policy.Rules) | Where-Object {
      $_.Enabled -and $_.Direction -eq 1 -and $_.Action -eq 1 -and $_.Protocol -eq 6 -and
      (($_.LocalPorts -split ',') -contains "$Port")
    } | Select-Object -First 1)
} catch { $HasRule = $null }
if ($HasRule) {
  Write-Host "    OK: existe una regla de entrada que permite TCP $Port." -ForegroundColor Green
} else {
  if ($null -eq $HasRule) { Write-Warn 'No se pudo consultar el Firewall.' }
  else { Write-Warn "No se encontro una regla de entrada para TCP $Port." }
  Write-Warn 'Si la tablet o el celular no conectan, abri PowerShell como Administrador y ejecuta:'
  Write-Host "    New-NetFirewallRule -DisplayName 'Operacion Espectro $Port' -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -RemoteAddress 100.64.0.0/10,LocalSubnet" -ForegroundColor White
}

# 6. Instrucciones.
Write-Host ''
Write-Host '================================================================' -ForegroundColor DarkCyan
Write-Host "  En esta PC:                    http://127.0.0.1:$Port/" -ForegroundColor Green
if ($TailscaleIp) {
  Write-Host "  Tablet / Celular (Tailscale):  http://${TailscaleIp}:$Port/" -ForegroundColor Green
}
foreach ($Ip in $LanIps) {
  Write-Host "  Misma red Wi-Fi / LAN:         http://${Ip}:$Port/"
}
Write-Host '================================================================' -ForegroundColor DarkCyan
Write-Host ''
Write-Host 'Instalar como app (PWA offline) en la tablet o el celular:' -ForegroundColor White
Write-Host '  - Chrome Android y Safari iPadOS/iOS exigen HTTPS para instalar y usar sin conexion.'
Write-Host '  - Con MagicDNS + HTTPS activados en Tailscale Admin -> DNS, en otra consola ejecuta:'
Write-Host "        tailscale serve --bg $Port" -ForegroundColor White
Write-Host '    y abri en el dispositivo la URL https://<tu-equipo>.<tu-tailnet>.ts.net/ que muestra Tailscale.'
Write-Host '    Tablet Android: Chrome -> boton o menu "Instalar app".'
Write-Host '    iPad:           Safari -> Compartir -> "Agregar a inicio".'
Write-Host "  - Sin HTTPS igual funciona en el navegador por http://<IP-TAILSCALE>:$Port/ (sin modo offline)."
Write-Host '  - Para dejar de publicar por HTTPS: tailscale serve reset'
Write-Host ''
Write-Host 'Para cerrar el servidor: Ctrl+C o cerra esta ventana.' -ForegroundColor White
Write-Host ''

# 7. Servidor de la build en todas las interfaces.
& npx.cmd vite preview --host 0.0.0.0 --port $Port --strictPort
exit $LASTEXITCODE
