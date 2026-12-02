@echo off
setlocal
title Barber-Sync Backend Doctor
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$text=[IO.File]::ReadAllText((Resolve-Path '%~f0')); $marker=':__POWERSHELL_DOCTOR__'; $i=$text.LastIndexOf($marker); if($i -lt 0){exit 10}; $script=$text.Substring($i+$marker.Length).TrimStart([char]13,[char]10); $path=Join-Path $env:TEMP 'BarberSyncBackendDoctor.ps1'; [IO.File]::WriteAllText($path,$script,[Text.UTF8Encoding]::new($false)); try { & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $path '%~dp0' } finally { Remove-Item $path -Force -ErrorAction SilentlyContinue }"
set "_DOCTOR_EXIT_CODE=%errorlevel%"
if not "%BARBERSYNC_DOCTOR_NO_PAUSE%"=="1" (
    echo.
    echo Pruebas finalizadas. El resumen permanece visible. Presione una tecla para cerrar.
    pause >nul
)
exit /b %_DOCTOR_EXIT_CODE%
:__POWERSHELL_DOCTOR__

param([string]$BackendRoot)

$ErrorActionPreference = "Continue"
Add-Type -AssemblyName System.Net.Http -ErrorAction SilentlyContinue
$BackendRoot = (Resolve-Path $BackendRoot).Path
$RunId = Get-Date -Format "yyyyMMddHHmmss"
$ClientEmail = "doctor_client_$RunId@example.test"
$EmployeeEmail = "doctor_employee_$RunId@example.test"
$BusinessEmail = "doctor_business_$RunId@example.test"
$ClientPassword = "Doctor!123"
$ClientPasswordUpdated = "DoctorNew!123"
$EmployeePassword = "Doctor!123"
$BusinessPassword = "Doctor!123"
$TestFiles = @()
$ClientAvatarUrl = $null
$OldAvatarUrl = $null
$SecondAvatarUrl = $null
$BarbershopProfileUrl = $null
$BarbershopCoverUrl = $null
$BarbershopId = $null
$CloudinaryAssets = New-Object System.Collections.Generic.List[object]
$ClientToken = $null
$EmployeeToken = $null
$ClientRefresh = $null
$EmployeeRefresh = $null
$BusinessToken = $null
$ClientUuid = $null
$EmployeeUuid = $null
$BusinessUuid = $null
$Results = New-Object System.Collections.Generic.List[object]
$InteractiveMode = $true
$ServerProcess = $null
$ServerStartTime = $null
$OwnServer = $false
$BaseUri = $null
$CloudinaryCleanupComplete = $false
$SkipCloudinary = $false
$DoctorSuitePassed = $true

function Read-DotEnv {
    param([string]$Path)
    if (!(Test-Path $Path)) { return }
    Get-Content $Path | ForEach-Object {
        $line = $_.Trim()
        if (!$line -or $line.StartsWith("#") -or !$line.Contains("=")) { return }
        $parts = $line.Split("=", 2)
        $name = $parts[0].Trim()
        $value = $parts[1].Trim()
        if (($value.StartsWith('"') -and $value.EndsWith('"')) -or
            ($value.StartsWith("'") -and $value.EndsWith("'"))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        Set-Item -Path "Env:$name" -Value $value
    }
}

function Test-Backend {
    param([string]$Uri)
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Uri $Uri -TimeoutSec 3
        return ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500)
    } catch {
        return $false
    }
}

function Stop-ProcessTree {
    param([int]$RootPid)
    $pids = New-Object System.Collections.Generic.List[int]
    $queue = New-Object System.Collections.Generic.Queue[int]
    $queue.Enqueue($RootPid)
    while ($queue.Count -gt 0) {
        $processId = $queue.Dequeue()
        if ($pids.Contains($processId)) { continue }
        $pids.Add($processId)
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$processId" -ErrorAction SilentlyContinue |
            ForEach-Object { $queue.Enqueue([int]$_.ProcessId) }
    }

    if ($script:ServerStartTime) {
        Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
            Where-Object {
                $_.CommandLine -and
                $_.CreationDate -ge $script:ServerStartTime.AddSeconds(-1) -and
                $_.CommandLine.IndexOf($BackendRoot, [StringComparison]::OrdinalIgnoreCase) -ge 0
            } |
            ForEach-Object {
                if (!$pids.Contains([int]$_.ProcessId)) {
                    $pids.Add([int]$_.ProcessId)
                }
            }
    }

    $supervisors = New-Object System.Collections.Generic.List[int]
    foreach ($process in (Get-CimInstance Win32_Process -ErrorAction SilentlyContinue)) {
        if ($pids.Contains([int]$process.ProcessId) -and
            $process.CommandLine -match "ts-node-dev[\\/]+lib[\\/]+bin\.js") {
            $supervisors.Add([int]$process.ProcessId)
        }
    }
    foreach ($pidToStop in $supervisors) {
        Stop-Process -Id $pidToStop -Force -ErrorAction SilentlyContinue
    }
    for ($i = $pids.Count - 1; $i -ge 0; $i--) {
        $pidToStop = $pids[$i]
        Stop-Process -Id $pidToStop -Force -ErrorAction SilentlyContinue
    }
}

function Start-Backend {
    param([string]$BaseUri)
    if (Test-Backend "$BaseUri/") {
        Write-Host "  El backend ya estaba en ejecucion. Se usara esa instancia." -ForegroundColor Yellow
        return $false
    }

    Write-Host "  Iniciando npm run dev..." -ForegroundColor Cyan
    $script:ServerStartTime = Get-Date
    $script:ServerProcess = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/d /k npm run dev" `
        -WorkingDirectory $BackendRoot `
        -WindowStyle Hidden `
        -PassThru
    $script:OwnServer = $true

    $deadline = (Get-Date).AddSeconds(90)
    while ((Get-Date) -lt $deadline) {
        if (Test-Backend "$BaseUri/") {
            Write-Host "  Backend disponible en $BaseUri" -ForegroundColor Green
            return $true
        }
        Start-Sleep -Milliseconds 500
    }

    Write-Host "  No se pudo iniciar el backend dentro de 90 segundos." -ForegroundColor Red
    return $false
}

function ConvertTo-PrettyJson {
    param([string]$Text)
    if ([string]::IsNullOrWhiteSpace($Text)) { return "<sin cuerpo>" }
    try {
        $obj = $Text | ConvertFrom-Json
        return ($obj | ConvertTo-Json -Depth 12)
    } catch {
        return $Text
    }
}

function Send-Http {
    param(
        [string]$Method,
        [string]$Uri,
        [string]$JsonBody,
        [hashtable]$Headers
    )
    $handler = New-Object Net.Http.HttpClientHandler
    $handler.AllowAutoRedirect = $false
    $client = New-Object Net.Http.HttpClient($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(20)
    $request = New-Object Net.Http.HttpRequestMessage([Net.Http.HttpMethod]::new($Method), $Uri)

    if ($Headers) {
        foreach ($key in $Headers.Keys) {
            [void]$request.Headers.TryAddWithoutValidation($key, [string]$Headers[$key])
        }
    }
    if (![string]::IsNullOrWhiteSpace($JsonBody)) {
        $request.Content = [Net.Http.StringContent]::new(
            $JsonBody,
            [Text.Encoding]::UTF8,
            "application/json"
        )
    }

    try {
        $response = $client.SendAsync($request).GetAwaiter().GetResult()
        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $bodyObj = $null
        if (![string]::IsNullOrWhiteSpace($body)) {
            try { $bodyObj = $body | ConvertFrom-Json } catch { $bodyObj = $null }
        }
        return [pscustomobject]@{
            Status = [int]$response.StatusCode
            Body = $body
            BodyObj = $bodyObj
        }
    } finally {
        $request.Dispose()
        $client.Dispose()
        $handler.Dispose()
    }
}

function Send-Multipart {
    param(
        [string]$Method,
        [string]$Uri,
        [hashtable]$Headers,
        [hashtable]$Fields,
        [string]$FilePath,
        [string]$FieldName = "user_avatar",
        [hashtable]$AdditionalFiles
    )
    $client = New-Object Net.Http.HttpClient
    $client.Timeout = [TimeSpan]::FromSeconds(30)
    $request = New-Object Net.Http.HttpRequestMessage([Net.Http.HttpMethod]::new($Method), $Uri)
    foreach ($key in $Headers.Keys) {
        [void]$request.Headers.TryAddWithoutValidation($key, [string]$Headers[$key])
    }

    $multipart = New-Object Net.Http.MultipartFormDataContent
    foreach ($field in $Fields.Keys) {
        $stringContent = New-Object Net.Http.StringContent([string]$Fields[$field])
        $multipart.Add($stringContent, [string]$field)
    }
    if ($FilePath -and (Test-Path $FilePath)) {
        Add-MultipartFile $multipart $FieldName $FilePath
    }
    if ($AdditionalFiles) {
        foreach ($additionalField in $AdditionalFiles.Keys) {
            Add-MultipartFile $multipart ([string]$additionalField) ([string]$AdditionalFiles[$additionalField])
        }
    }
    $request.Content = $multipart

    try {
        $response = $client.SendAsync($request).GetAwaiter().GetResult()
        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $bodyObj = $null
        if (![string]::IsNullOrWhiteSpace($body)) {
            try { $bodyObj = $body | ConvertFrom-Json } catch { $bodyObj = $null }
        }
        return [pscustomobject]@{
            Status = [int]$response.StatusCode
            Body = $body
            BodyObj = $bodyObj
        }
    } finally {
        $request.Dispose()
        $multipart.Dispose()
        $client.Dispose()
    }
}

function Add-MultipartFile {
    param(
        [Net.Http.MultipartFormDataContent]$Multipart,
        [string]$FieldName,
        [string]$Path
    )
    $bytes = [IO.File]::ReadAllBytes($Path)
    $fileContent = New-Object Net.Http.ByteArrayContent(,$bytes)
    $extension = [IO.Path]::GetExtension($Path).ToLowerInvariant()
    $mimeType = switch ($extension) {
        ".jpg" { "image/jpeg" }
        ".jpeg" { "image/jpeg" }
        ".png" { "image/png" }
        ".webp" { "image/webp" }
        ".webm" { "video/webm" }
        ".mp4" { "video/mp4" }
        ".mov" { "video/quicktime" }
        ".txt" { "text/plain" }
        default { "application/octet-stream" }
    }
    $fileContent.Headers.ContentType =
        [Net.Http.Headers.MediaTypeHeaderValue]::Parse($mimeType)
    $Multipart.Add($fileContent, $FieldName, [IO.Path]::GetFileName($Path))
}

function New-TestImage {
    param([string]$Name)
    $path = Join-Path $env:TEMP "$Name.png"
    Add-Type -AssemblyName System.Drawing -ErrorAction SilentlyContinue
    $bitmap = New-Object Drawing.Bitmap(96,96)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    $graphics.Clear([Drawing.Color]::FromArgb(245,247,250))
    $brush = New-Object Drawing.SolidBrush([Drawing.Color]::FromArgb(30,64,175))
    $graphics.FillEllipse($brush, 18, 18, 60, 60)
    $bitmap.Save($path, [Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $brush.Dispose()
    $bitmap.Dispose()
    $script:TestFiles += $path
    return $path
}

function New-TestCompressionImage {
    param([string]$Name)
    $path = Join-Path $env:TEMP "$Name.jpg"
    Add-Type -AssemblyName System.Drawing -ErrorAction SilentlyContinue
    $bitmap = [Drawing.Bitmap]::new(
        1200,
        900,
        [Drawing.Imaging.PixelFormat]::Format24bppRgb
    )
    $bitmapData = $null
    try {
        $rectangle = [Drawing.Rectangle]::new(0, 0, $bitmap.Width, $bitmap.Height)
        $bitmapData = $bitmap.LockBits(
            $rectangle,
            [Drawing.Imaging.ImageLockMode]::WriteOnly,
            [Drawing.Imaging.PixelFormat]::Format24bppRgb
        )
        $pixels = [byte[]]::new($bitmapData.Stride * $bitmapData.Height)
        $random = [Random]::new(12345)
        $random.NextBytes($pixels)
        [Runtime.InteropServices.Marshal]::Copy(
            $pixels,
            0,
            $bitmapData.Scan0,
            $pixels.Length
        )
        $bitmap.UnlockBits($bitmapData)
        $bitmapData = $null
        $jpegEncoder = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
            Where-Object { $_.MimeType -eq "image/jpeg" } |
            Select-Object -First 1
        $encoderParameters = [Drawing.Imaging.EncoderParameters]::new(1)
        $qualityParameter = [Drawing.Imaging.EncoderParameter]::new(
            [Drawing.Imaging.Encoder]::Quality,
            [long]100
        )
        try {
            $encoderParameters.Param[0] = $qualityParameter
            $bitmap.Save($path, $jpegEncoder, $encoderParameters)
        } finally {
            $qualityParameter.Dispose()
            $encoderParameters.Dispose()
        }
    } finally {
        if ($null -ne $bitmapData) {
            $bitmap.UnlockBits($bitmapData)
        }
        $bitmap.Dispose()
    }
    $script:TestFiles += $path
    return $path
}

function New-TestVideo {
    param([string]$Name)
    $fixturePath = Join-Path $BackendRoot "backend-doctor-test-video.webm"
    if (!(Test-Path -LiteralPath $fixturePath)) {
        throw "No se encontró el fixture WebM de pruebas: $fixturePath"
    }
    $path = Join-Path $env:TEMP "$Name.webm"
    Copy-Item -LiteralPath $fixturePath -Destination $path -Force
    $videoBytes = [IO.File]::ReadAllBytes($path)
    if ($videoBytes.Length -lt 4 -or
        [BitConverter]::ToString($videoBytes, 0, 4) -ne "1A-45-DF-A3") {
        throw "El fixture de video WebM del doctor no es válido."
    }
    $script:TestFiles += $path
    return $path
}

function Get-JwtUuid {
    param([string]$Token)
    try {
        $part = $Token.Split('.')[1].Replace('-','+').Replace('_','/')
        $part = $part.PadRight($part.Length + (4 - ($part.Length % 4)) % 4, '=')
        $json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($part))
        return ($json | ConvertFrom-Json).uuid
    } catch {
        return $null
    }
}

function Get-JwtLifetimeSeconds {
    param([string]$Token)
    try {
        $part = $Token.Split('.')[1].Replace('-','+').Replace('_','/')
        $part = $part.PadRight($part.Length + (4 - ($part.Length % 4)) % 4, '=')
        $payload = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($part)) | ConvertFrom-Json
        return [int]$payload.exp - [int]$payload.iat
    } catch {
        return -1
    }
}

function Invoke-DoctorNode {
    param(
        [string]$Code,
        [hashtable]$Environment
    )
    $previousValues = @{}
    foreach ($key in $Environment.Keys) {
        $previousValues[$key] = [Environment]::GetEnvironmentVariable($key, "Process")
        [Environment]::SetEnvironmentVariable($key, [string]$Environment[$key], "Process")
    }

    $codeB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($Code))
    try {
        $output = & node -e "eval(Buffer.from('$codeB64','base64').toString())" 2>&1
        if ($LASTEXITCODE -ne 0) {
            throw "Falló una operación SQL del doctor: $($output -join [Environment]::NewLine)"
        }
        return ($output -join [Environment]::NewLine).Trim()
    } finally {
        foreach ($key in $Environment.Keys) {
            [Environment]::SetEnvironmentVariable($key, $previousValues[$key], "Process")
        }
    }
}

function Initialize-DoctorSchedulingData {
    param(
        [int]$ShopId,
        [string]$BaseUri,
        [hashtable]$Headers
    )
    $schedule = @(
        for ($day = 0; $day -le 6; $day++) {
            @{
                day_of_week = $day
                open_time = "00:00"
                close_time = "23:55"
            }
        }
    )
    $scheduleUri = "$BaseUri/api/private/business/barbershops/$ShopId/schedule"

    $emptySchedule = Invoke-BackendTest `
        "Consultar horario inicial de barberia" `
        "GET" $scheduleUri $null @(200) "SUCCESS.BARBERSHOP.SCHEDULE_RECOVERED" $Headers
    $initiallyEmpty = $emptySchedule.Status -eq 200 -and
        @($emptySchedule.BodyObj.result.schedule).Count -eq 0
    $script:Results.Add([pscustomobject]@{
        Name = "Horario inicial de barberia esta vacio"
        Passed = $initiallyEmpty
        Status = if ($initiallyEmpty) { "vacio" } else { "no vacio o error" }
        ExpectedStatus = "200 con schedule vacio"
        ExpectedMessage = "Horarios aislados por barberia"
    })

    Invoke-BackendTest `
        "Rechazar dias duplicados en horario" `
        "PUT" $scheduleUri @{
            schedule = @(
                @{ day_of_week = 1; open_time = "09:00"; close_time = "17:00" }
                @{ day_of_week = 1; open_time = "10:00"; close_time = "18:00" }
            )
        } @(400) "ERROR.BARBERSHOP.INVALID_SCHEDULE" $Headers | Out-Null

    $savedSchedule = Invoke-BackendTest `
        "Guardar horario semanal por endpoint" `
        "PUT" $scheduleUri @{ schedule = $schedule } @(200) "SUCCESS.BARBERSHOP.SCHEDULE_SAVED" $Headers
    $readSchedule = Invoke-BackendTest `
        "Leer horario semanal por endpoint" `
        "GET" $scheduleUri $null @(200) "SUCCESS.BARBERSHOP.SCHEDULE_RECOVERED" $Headers
    $savedEntries = @($readSchedule.BodyObj.result.schedule)
    $scheduleValid = $savedSchedule.Status -eq 200 -and
        $readSchedule.Status -eq 200 -and
        $savedEntries.Count -eq 7 -and
        $savedEntries[0].day_of_week -eq 0 -and
        $savedEntries[0].open_time -eq "00:00" -and
        $savedEntries[0].close_time -eq "23:55" -and
        $savedEntries[6].day_of_week -eq 6
    $script:Results.Add([pscustomobject]@{
        Name = "Horario semanal guardado y recuperado por API"
        Passed = $scheduleValid
        Status = if ($scheduleValid) { "7 dias" } else { "respuesta inconsistente" }
        ExpectedStatus = "7 dias ordenados de 0 a 6"
        ExpectedMessage = "Horas normalizadas a HH:mm"
    })
    return $scheduleValid
}

function Set-DoctorSubscriptionActive {
  param(
      [string]$AdminUuid,
      [bool]$IsActive
  )
  $code = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  });
  try {
  const [result] = await connection.execute(
    `UPDATE active_subscriptions
     SET active_subscription_is_active = ?
     WHERE active_subscription_admin = (
       SELECT admin_id FROM admins WHERE admin_user = ?
     )`,
    [Number(process.env.DOCTOR_SUBSCRIPTION_ACTIVE), process.env.DOCTOR_ADMIN_UUID]
  );
  if (result.affectedRows !== 1) {
    throw new Error("No se encontró la suscripción temporal del admin.");
  }
  console.log("DOCTOR_SUBSCRIPTION_ACTIVE=" + process.env.DOCTOR_SUBSCRIPTION_ACTIVE);
  } finally {
  await connection.end();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
'@
  $output = Invoke-DoctorNode $code @{
      DOCTOR_ADMIN_UUID = $AdminUuid
      DOCTOR_SUBSCRIPTION_ACTIVE = [int]$IsActive
  }
  if ($output -notmatch "DOCTOR_SUBSCRIPTION_ACTIVE=$([int]$IsActive)") {
      throw "No se pudo cambiar temporalmente el estado de la suscripción del doctor."
  }
}

function Set-DoctorSubscriptionTier {
    param(
        [string]$AdminUuid,
        [int]$TierId
    )
    $code = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    const [result] = await connection.execute(
      `UPDATE active_subscriptions
       SET active_subscription_tier = ?
       WHERE active_subscription_admin = (
         SELECT admin_id FROM admins WHERE admin_user = ?
       )`,
      [Number(process.env.DOCTOR_TIER_ID), process.env.DOCTOR_ADMIN_UUID]
    );
    if (result.affectedRows !== 1) {
      throw new Error("No se encontro la suscripcion temporal para cambiar el tier.");
    }
    const [rows] = await connection.execute(
      `SELECT active_subscription_tier
       FROM active_subscriptions
       WHERE active_subscription_admin = (
         SELECT admin_id FROM admins WHERE admin_user = ?
       )`,
      [process.env.DOCTOR_ADMIN_UUID]
    );
    if (!rows.length || Number(rows[0].active_subscription_tier) !== Number(process.env.DOCTOR_TIER_ID)) {
      throw new Error("El tier de prueba no quedo persistido.");
    }
    console.log("DOCTOR_TIER_ID=" + rows[0].active_subscription_tier);
  } finally {
    await connection.end();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
'@
    $output = Invoke-DoctorNode $code @{
        DOCTOR_ADMIN_UUID = $AdminUuid
        DOCTOR_TIER_ID = $TierId
    }
    if ($output -notmatch "DOCTOR_TIER_ID=$TierId") {
        throw "No se pudo verificar el tier temporal $TierId."
    }
}

function Set-DoctorBarbershopActive {
    param(
        [int]$ShopId,
        [bool]$IsActive
    )
    $code = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    const [result] = await connection.execute(
      "UPDATE barbershops SET barbershop_is_active = ? WHERE barbershop_id = ?",
      [Number(process.env.DOCTOR_SHOP_ACTIVE), Number(process.env.DOCTOR_SHOP_ID)]
    );
    if (result.affectedRows !== 1) {
      throw new Error("No se encontro la barberia temporal para cambiar su estado.");
    }
    const [rows] = await connection.execute(
      "SELECT barbershop_is_active FROM barbershops WHERE barbershop_id = ?",
      [Number(process.env.DOCTOR_SHOP_ID)]
    );
    if (!rows.length || Number(rows[0].barbershop_is_active) !== Number(process.env.DOCTOR_SHOP_ACTIVE)) {
      throw new Error("El estado de prueba de la barberia no quedo persistido.");
    }
    console.log("DOCTOR_SHOP_ACTIVE=" + rows[0].barbershop_is_active);
  } finally {
    await connection.end();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
'@
    $output = Invoke-DoctorNode $code @{
        DOCTOR_SHOP_ID = $ShopId
        DOCTOR_SHOP_ACTIVE = [int]$IsActive
    }
    if ($output -notmatch "DOCTOR_SHOP_ACTIVE=$([int]$IsActive)") {
        throw "No se pudo cambiar el estado de la barberia temporal."
    }
}

function Assert-AndActivateDoctorBarbershop {
    param([int]$ShopId)
    $code = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    const [subscriptionRows] = await connection.execute(
      `SELECT s.active_subscription_tier, b.barbershop_is_active
       FROM barbershops b
       INNER JOIN active_subscriptions s
         ON s.active_subscription_admin = b.barbershop_admin
       WHERE b.barbershop_id = ?`,
      [Number(process.env.DOCTOR_SHOP_ID)]
    );
    if (!subscriptionRows.length) {
      throw new Error("No se encontró la barbería temporal con su suscripción.");
    }
    const tier = Number(subscriptionRows[0].active_subscription_tier);
    const isActive = Number(subscriptionRows[0].barbershop_is_active);
    console.log("DOCTOR_INITIAL_TIER=" + tier);
    console.log("DOCTOR_INITIAL_ACTIVE=" + isActive);
    if (tier !== 0 || isActive !== 0) {
      throw new Error("La barbería no nació con tier 0 e inactiva.");
    }
    await connection.execute(
      "UPDATE barbershops SET barbershop_is_active = 1 WHERE barbershop_id = ?",
      [Number(process.env.DOCTOR_SHOP_ID)]
    );
    console.log("DOCTOR_BARBERSHOP_ACTIVATED=1");
  } finally {
    await connection.end();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
'@
    $output = Invoke-DoctorNode $code @{ DOCTOR_SHOP_ID = $ShopId }
    if ($output -notmatch "DOCTOR_INITIAL_TIER=0" -or
        $output -notmatch "DOCTOR_INITIAL_ACTIVE=0" -or
        $output -notmatch "DOCTOR_BARBERSHOP_ACTIVATED=1") {
        throw "No se verificó la inicialización de estado de la barbería temporal."
    }
    return $true
}

function Get-DoctorPrivateCode {
    param([int]$ShopId)
    $code = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    const [rows] = await connection.execute(
      "SELECT barbershop_private_code FROM barbershops WHERE barbershop_id = ?",
      [Number(process.env.DOCTOR_SHOP_ID)]
    );
    if (!rows.length) throw new Error("No se encontró la barbería temporal.");
    console.log("DOCTOR_PRIVATE_CODE=" + rows[0].barbershop_private_code);
  } finally {
    await connection.end();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
'@
    $output = Invoke-DoctorNode $code @{ DOCTOR_SHOP_ID = $ShopId }
    $match = [regex]::Match($output, "DOCTOR_PRIVATE_CODE=(\S+)")
    if (!$match.Success) {
        throw "No se pudo recuperar el código privado vigente de la barbería temporal."
    }
    return $match.Groups[1].Value
}

function Get-DoctorEmployeeId {
    param(
        [string]$EmployeeUuid,
        [int]$ShopId
    )
    $code = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    const [rows] = await connection.execute(
      "SELECT employee_id FROM employees WHERE employee_user = ? AND employee_barbershop = ?",
      [process.env.DOCTOR_EMPLOYEE_UUID, Number(process.env.DOCTOR_SHOP_ID)]
    );
    if (!rows.length) throw new Error("No se encontró el vínculo temporal del empleado.");
    console.log("DOCTOR_EMPLOYEE_ID=" + rows[0].employee_id);
  } finally {
    await connection.end();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
'@
    $output = Invoke-DoctorNode $code @{
        DOCTOR_EMPLOYEE_UUID = $EmployeeUuid
        DOCTOR_SHOP_ID = $ShopId
    }
    $match = [regex]::Match($output, "DOCTOR_EMPLOYEE_ID=(\d+)")
    if (!$match.Success) {
        throw "No se pudo recuperar el ID del vínculo temporal del empleado."
    }
    return [int]$match.Groups[1].Value
}

function Get-DoctorReservationId {
    param(
        [string]$ClientUuid,
        [int]$ShopId
    )
    $code = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    const [rows] = await connection.execute(
      "SELECT reservation_id FROM reservations WHERE reservation_client = ? AND reservation_barbershop = ? ORDER BY reservation_id DESC LIMIT 1",
      [process.env.DOCTOR_CLIENT_UUID, Number(process.env.DOCTOR_SHOP_ID)]
    );
    if (!rows.length) throw new Error("No se encontró la reserva temporal recién creada.");
    console.log("DOCTOR_RESERVATION_ID=" + rows[0].reservation_id);
  } finally {
    await connection.end();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
'@
    $output = Invoke-DoctorNode $code @{
        DOCTOR_CLIENT_UUID = $ClientUuid
        DOCTOR_SHOP_ID = $ShopId
    }
    $match = [regex]::Match($output, "DOCTOR_RESERVATION_ID=(\d+)")
    if (!$match.Success) {
        throw "No se pudo recuperar el ID de la reserva temporal."
    }
    return [int]$match.Groups[1].Value
}

function Get-CloudinaryPublicId {
    param([string]$Url)
    if (!$Url) { return $null }
    $idx = $Url.IndexOf("barbernow/")
    if ($idx -lt 0) { return $null }
    $publicId = $Url.Substring($idx)
    $question = $publicId.IndexOf("?")
    if ($question -ge 0) { $publicId = $publicId.Substring(0, $question) }
    $dot = $publicId.LastIndexOf(".")
    if ($dot -ge 0) { $publicId = $publicId.Substring(0, $dot) }
    return $publicId
}

function Get-RemoteAssetMetrics {
    param([string]$Url)
    $handler = New-Object Net.Http.HttpClientHandler
    $client = New-Object Net.Http.HttpClient($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(60)
    $response = $null
    try {
        $response = $client.GetAsync(
            $Url,
            [Net.Http.HttpCompletionOption]::ResponseHeadersRead
        ).GetAwaiter().GetResult()
        if (!$response.IsSuccessStatusCode) {
            throw "Cloudinary devolvió HTTP $([int]$response.StatusCode) al descargar el asset."
        }
        $contentType = $null
        if ($response.Content.Headers.ContentType) {
            $contentType = $response.Content.Headers.ContentType.MediaType
        }
        $stream = $response.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
        $buffer = New-Object byte[] 81920
        $bytes = [long]0
        try {
            while (($read = $stream.ReadAsync(
                $buffer,
                0,
                $buffer.Length
            ).GetAwaiter().GetResult()) -gt 0) {
                $bytes += $read
            }
        } finally {
            $stream.Dispose()
        }
        return [pscustomobject]@{
            Bytes = $bytes
            ContentType = $contentType
        }
    } finally {
        if ($null -ne $response) { $response.Dispose() }
        $client.Dispose()
        $handler.Dispose()
    }
}

function Add-CloudinaryAsset {
    param(
        [string]$Url,
        [ValidateSet("image", "video")]
        [string]$ResourceType = "image"
    )
    $publicId = Get-CloudinaryPublicId $Url
    if (!$publicId) {
        if ($Url) {
            throw "No se pudo extraer el public_id del asset subido: $Url"
        }
        return
    }
    foreach ($asset in $script:CloudinaryAssets) {
        if ($asset.PublicId -eq $publicId -and
            $asset.ResourceType -eq $ResourceType) {
            return
        }
    }
    $script:CloudinaryAssets.Add([pscustomobject]@{
        publicId = $publicId
        resourceType = $ResourceType
    })
}

function Capture-CurrentClientAvatar {
    if (!$script:ClientToken -or !$script:BaseUri) { return }
    try {
        $headers = @{
            "Authorization" = "Bearer $script:ClientToken"
            "x-app-origin" = "x-client-app"
        }
        $response = Send-Http "GET" "$script:BaseUri/api/private/clients/getClientProfile" $null $headers
        if ($response.Status -eq 200) {
            $avatar = $response.BodyObj.result.profile.avatar
            if ($avatar) {
                Add-CloudinaryAsset $avatar
                $script:SecondAvatarUrl = $avatar
            }
        }
    } catch {
        Write-Host "  No se pudo recuperar el avatar actual para limpieza: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

function Invoke-BackendTest {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Uri,
        [object]$Sent,
        [int[]]$ExpectedStatus,
        [string]$ExpectedMessage,
        [hashtable]$Headers,
        [object]$ResponseOverride,
        [hashtable]$MultipartFiles,
        [switch]$ForceMultipart
    )

    Write-Host ""
    Write-Host ("PRUEBA: {0}" -f $Name) -ForegroundColor Cyan
    Write-Host ("ENVIA: {0} {1}" -f $Method, $Uri) -ForegroundColor White

    if ($null -ne $Sent -and $Sent -isnot [string]) {
        $sentText = $Sent | ConvertTo-Json -Depth 12
    } elseif ($Sent -is [string]) {
        $sentText = $Sent
    } else {
        $sentText = "<sin cuerpo>"
    }
    Write-Host "DATOS ENVIADOS:" -ForegroundColor DarkCyan
    Write-Host $sentText
    if ($MultipartFiles) {
        Write-Host "ARCHIVOS MULTIPART:" -ForegroundColor DarkCyan
        foreach ($fieldName in $MultipartFiles.Keys) {
            $filePath = [string]$MultipartFiles[$fieldName]
            $fileSize = if (Test-Path $filePath) { (Get-Item $filePath).Length } else { 0 }
            Write-Host ("  {0}: {1} ({2} bytes)" -f $fieldName, [IO.Path]::GetFileName($filePath), $fileSize)
        }
    }
    Write-Host ("ESPERA: HTTP {0}" -f ($ExpectedStatus -join " o ")) -ForegroundColor Yellow
    if ($ExpectedMessage) { Write-Host "MENSAJE ESPERADO: $ExpectedMessage" -ForegroundColor Yellow }

    if ($script:InteractiveMode) {
        Read-Host "Presione Enter para enviar"
    }

    if ($null -ne $ResponseOverride) {
        $response = $ResponseOverride
    } elseif ($MultipartFiles -or $ForceMultipart) {
        $response = Send-Multipart `
            -Method $Method `
            -Uri $Uri `
            -Headers $Headers `
            -Fields $Sent `
            -FilePath $null `
            -AdditionalFiles $MultipartFiles
    } else {
        $jsonBody = $null
        if ($null -ne $Sent -and $Sent -isnot [string]) {
            $jsonBody = $Sent | ConvertTo-Json -Depth 12
        } elseif ($Sent -is [string]) {
            $jsonBody = $Sent
        }
        $response = Send-Http -Method $Method -Uri $Uri -JsonBody $jsonBody -Headers $Headers
    }

    Write-Host "RECIBIO:" -ForegroundColor Green
    Write-Host ("HTTP {0}" -f $response.Status) -ForegroundColor $(if ($ExpectedStatus -contains $response.Status) { "Green" } else { "Red" })
    Write-Host (ConvertTo-PrettyJson $response.Body)

    $messageFound = $true
    if ($ExpectedMessage -and $response.BodyObj) {
        $messageFound = ($response.BodyObj.message -eq $ExpectedMessage)
    }

    $passed = ($ExpectedStatus -contains $response.Status) -and $messageFound
    if ($passed) {
        Write-Host "RESULTADO: APROBADO" -ForegroundColor Green
    } else {
        Write-Host "RESULTADO: FALLO" -ForegroundColor Red
    }

    $script:Results.Add([pscustomobject]@{
        Name = $Name
        Passed = $passed
        Status = $response.Status
        ExpectedStatus = ($ExpectedStatus -join "/")
        ExpectedMessage = $ExpectedMessage
    })

    if ($script:InteractiveMode) {
        Read-Host "Presione Enter para continuar y limpiar la consola"
        Clear-Host
    } else {
        Start-Sleep -Milliseconds 150
    }

    return $response
}

function Invoke-ConcurrentReservationTest {
    param(
        [string]$Name,
        [string]$Uri,
        [object]$Body,
        [hashtable]$Headers,
        [int]$Attempts = 20
    )

    Write-Host ""
    Write-Host "PRUEBA: $Name" -ForegroundColor Cyan
    Write-Host "ENVIA: $Attempts solicitudes concurrentes a $Uri"

    $handler = New-Object Net.Http.HttpClientHandler
    $handler.AllowAutoRedirect = $false
    $client = New-Object Net.Http.HttpClient($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(60)
    [Net.ServicePointManager]::DefaultConnectionLimit = [Math]::Max(
        [Net.ServicePointManager]::DefaultConnectionLimit,
        $Attempts
    )
    $requests = @()
    $tasks = @()
    $created = 0
    $conflicts = 0
    $unexpected = 0

    try {
        $jsonBody = $Body | ConvertTo-Json -Depth 12 -Compress
        for ($index = 0; $index -lt $Attempts; $index++) {
            $request = New-Object Net.Http.HttpRequestMessage(
                [Net.Http.HttpMethod]::Post,
                $Uri
            )
            foreach ($key in $Headers.Keys) {
                [void]$request.Headers.TryAddWithoutValidation(
                    $key,
                    [string]$Headers[$key]
                )
            }
            $request.Content = [Net.Http.StringContent]::new(
                $jsonBody,
                [Text.Encoding]::UTF8,
                "application/json"
            )
            $requests += ,$request
            $tasks += ,$client.SendAsync($request)
        }

        try {
            [System.Threading.Tasks.Task]::WhenAll(
                [System.Threading.Tasks.Task[]]$tasks
            ).GetAwaiter().GetResult()
        } catch {
            Write-Host "  Algunas solicitudes concurrentes fallaron a nivel HTTP: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        foreach ($task in $tasks) {
            if ($task.IsFaulted -or $task.IsCanceled) {
                $unexpected++
                continue
            }

            $response = $task.Result
            $bodyText = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            $bodyObject = $null
            if ($bodyText) {
                try { $bodyObject = $bodyText | ConvertFrom-Json } catch {}
            }

            if ($response.StatusCode -eq [Net.HttpStatusCode]::Created -and
                $bodyObject.message -eq "SUCCESS.RESERVATION.CREATED") {
                $created++
            } elseif ([int]$response.StatusCode -eq 409 -and
                $bodyObject.message -eq "ERROR.RESERVATION.TIME_SLOT_OVERLAP") {
                $conflicts++
            } else {
                $unexpected++
                Write-Host "  Respuesta inesperada: HTTP $([int]$response.StatusCode), $($bodyObject.message)" -ForegroundColor Yellow
            }
            $response.Dispose()
        }
    } finally {
        foreach ($request in $requests) { $request.Dispose() }
        $client.Dispose()
        $handler.Dispose()
    }

    $passed = $created -eq 1 -and
        $conflicts -eq ($Attempts - 1) -and
        $unexpected -eq 0
    Write-Host "Resultado: $(if ($passed) { 'APROBADO' } else { 'FALLO' }); creadas=$created; conflictos=$conflicts; inesperadas=$unexpected"
    $script:Results.Add([pscustomobject]@{
        Name = $Name
        Passed = $passed
        Status = "creadas=$created; conflictos=$conflicts; inesperadas=$unexpected"
        ExpectedStatus = "1 creada; $($Attempts - 1) conflictos"
        ExpectedMessage = "El slot no se duplica bajo concurrencia"
    })
    return [pscustomobject]@{
        Passed = $passed
        Created = $created
        Conflicts = $conflicts
        Unexpected = $unexpected
    }
}

function Cleanup-DoctorData {
    Write-Host ""
    Write-Host "Limpiando datos de prueba creados por el doctor..." -ForegroundColor Cyan
    Set-Location $BackendRoot
    $cleanupCode = @'
const mysql = require("mysql2/promise");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    const targetEmails = JSON.parse(process.env.DOCTOR_TEST_EMAILS || "[]");
    if (!targetEmails.length) {
      throw new Error("No se recibio la lista exacta de correos de prueba.");
    }
    const emailPlaceholders = targetEmails.map(() => "?").join(",");
    const [users] = await connection.query(
      "SELECT uuid, user_avatar FROM users WHERE user_email IN (" + emailPlaceholders + ") " +
        "OR user_email REGEXP '^doctor_(client|employee|business)_[0-9]{14}@example\\\\.test$'",
      targetEmails
    );
    const uuids = users.map((row) => row.uuid);
    if (uuids.length) {
      const inClause = uuids.map(() => "?").join(",");
      const staleAssets = users
        .map((row) => row.user_avatar)
        .filter(Boolean)
        .map((url) => ({ url, resourceType: "image" }));
      const [admins] = await connection.query(
        "SELECT admin_id FROM admins WHERE admin_user IN (" + inClause + ")",
        uuids
      );
      const adminIds = admins.map((row) => row.admin_id);
      if (adminIds.length) {
        const adminClause = adminIds.map(() => "?").join(",");
        const [shops] = await connection.query(
          "SELECT barbershop_id, barbershop_profile_url, barbershop_cover_url " +
            "FROM barbershops WHERE barbershop_admin IN (" + adminClause + ")",
          adminIds
        );
        const shopIds = shops.map((row) => row.barbershop_id);
        staleAssets.push(
          ...shops.flatMap((row) => [
            row.barbershop_profile_url,
            row.barbershop_cover_url,
          ]).filter(Boolean).map((url) => ({ url, resourceType: "image" }))
        );

        if (shopIds.length) {
          const shopClause = shopIds.map(() => "?").join(",");
          const [galleryAssets] = await connection.query(
            "SELECT gallery_url, gallery_media_type FROM barbershop_gallery " +
              "WHERE gallery_barbershop IN (" + shopClause + ")",
            shopIds
          );
          staleAssets.push(
            ...galleryAssets
              .filter((row) => row.gallery_url)
              .map((row) => ({
                url: row.gallery_url,
                resourceType: row.gallery_media_type === "video" ? "video" : "image",
              }))
          );
        }

        if (process.env.DOCTOR_SKIP_CLOUDINARY !== "1") {
          const cloudinary = require("cloudinary").v2;
          const stalePublicIds = [...new Map(staleAssets.map((asset) => {
            const marker = "barbernow/";
            const markerIndex = asset.url.indexOf(marker);
            if (markerIndex < 0) return null;
            const path = asset.url.slice(markerIndex).split("?")[0];
            const publicId = path.replace(/\.[^./]+$/, "");
            const key = asset.resourceType + ":" + publicId;
            return [key, { publicId, resourceType: asset.resourceType }];
          }).filter(Boolean))].map((entry) => entry[1]);
          if (stalePublicIds.length) {
            if (!process.env.CLOUD_NAME || !process.env.API_KEY || !process.env.API_SECRET) {
              throw new Error("Faltan credenciales Cloudinary para limpiar imagenes de datos de prueba anteriores.");
            }
            cloudinary.config({
              cloud_name: process.env.CLOUD_NAME,
              api_key: process.env.API_KEY,
              api_secret: process.env.API_SECRET,
            });
            for (const asset of stalePublicIds) {
              let removed = false;
              let lastError;
              for (let attempt = 1; attempt <= 3 && !removed; attempt++) {
                try {
                  const result = await cloudinary.uploader.destroy(asset.publicId, {
                    resource_type: asset.resourceType,
                    invalidate: true,
                  });
                  if (result.result === "ok" || result.result === "not found") {
                    console.log("STALE_CLOUDINARY_CLEAN " + asset.publicId + " " + result.result);
                    removed = true;
                  } else {
                    throw new Error("Cloudinary returned " + JSON.stringify(result));
                  }
                } catch (error) {
                  lastError = error;
                  if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 1000));
                }
              }
              if (!removed) {
                throw new Error("No se pudo limpiar el asset anterior " + asset.publicId + ": " +
                  (lastError ? lastError.message : "unknown error"));
              }
            }
          }
        }

        if (shopIds.length) {
          const shopClause = shopIds.map(() => "?").join(",");
          const childDeletes = [
            ["reservations", "reservation_barbershop"],
            ["barbershop_gallery", "gallery_barbershop"],
            ["barbershops_by_client", "bxc_barbershop"],
            ["schedule", "schedule_barbershop"],
            ["log", "log_barbershop"],
          ];
          for (const [table, column] of childDeletes) {
            await connection.query(
              "DELETE FROM `" + table + "` WHERE `" + column + "` IN (" + shopClause + ")",
              shopIds
            ).catch(() => undefined);
          }
          await connection.query(
            "DELETE FROM services_by_employees WHERE " +
              "sxe_employee IN (SELECT employee_id FROM employees WHERE employee_barbershop IN (" + shopClause + ")) OR " +
              "sxe_service IN (SELECT sxb_id FROM services_by_barbershop WHERE sxb_barbershop IN (" + shopClause + "))",
            [...shopIds, ...shopIds]
          ).catch(() => undefined);
          await connection.query(
            "DELETE FROM employees WHERE employee_barbershop IN (" + shopClause + ")",
            shopIds
          ).catch(() => undefined);
          await connection.query(
            "DELETE FROM services_by_barbershop WHERE sxb_barbershop IN (" + shopClause + ")",
            shopIds
          ).catch(() => undefined);
          await connection.query(
            "DELETE FROM barbershops WHERE barbershop_id IN (" + shopClause + ")",
            shopIds
          );
        }
      }
      const tables = [
        ["reservations", "reservation_client"],
        ["barbershops_by_client", "bxc_client"],
        ["employees", "employee_user"],
        ["services_by_employees", "sxe_employee"],
        ["log", "log_user"],
        ["refresh_tokens", "rt_user"],
        ["notification_tokens", "nt_user"],
        ["notification_preferences", "np_user"],
        ["clients", "client_user"],
        ["admins", "admin_user"],
      ];
      for (const [table, column] of tables) {
        await connection.query(
          "DELETE FROM `" + table + "` WHERE `" + column + "` IN (" + inClause + ")",
          uuids
        ).catch(() => undefined);
      }
      await connection.query(
        "DELETE FROM users WHERE uuid IN (" + inClause + ")",
        uuids
      );
    }
    console.log("CLEANUP_OK");
  } finally {
    await connection.end();
  }
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
'@
    $cleanupCodeB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($cleanupCode))
    $previousEmails = $env:DOCTOR_TEST_EMAILS
    $env:DOCTOR_TEST_EMAILS = ConvertTo-Json -InputObject @($ClientEmail, $EmployeeEmail, $BusinessEmail) -Compress
    try {
        & node -e "eval(Buffer.from('$cleanupCodeB64','base64').toString())" 2>&1 | ForEach-Object {
            if ($_ -eq "CLEANUP_OK") { Write-Host "  Datos de prueba anteriores/actuales eliminados." -ForegroundColor Green }
            elseif ($_ -match "^STALE_CLOUDINARY_CLEAN") { Write-Host "  $_" -ForegroundColor Green }
            elseif ($_ -match "error|Error|denied|Unknown") { Write-Host "  Limpieza SQL: $_" -ForegroundColor Yellow }
        }
        if ($LASTEXITCODE -ne 0) {
            throw "Falló la limpieza previa/final de datos temporales del doctor."
        }
    } finally {
        if ($null -eq $previousEmails) {
            Remove-Item Env:DOCTOR_TEST_EMAILS -ErrorAction SilentlyContinue
        } else {
            $env:DOCTOR_TEST_EMAILS = $previousEmails
        }
    }
}

function Cleanup-Cloudinary {
    if ($script:SkipCloudinary) {
        Write-Host "  Pruebas y limpieza Cloudinary omitidas por modo seguro." -ForegroundColor Yellow
        $script:CloudinaryCleanupComplete = $true
        return
    }

    Capture-CurrentClientAvatar
    foreach ($url in @(
        $ClientAvatarUrl,
        $OldAvatarUrl,
        $SecondAvatarUrl,
        $BarbershopProfileUrl,
        $BarbershopCoverUrl
    )) {
        Add-CloudinaryAsset $url
    }
    $assets = $script:CloudinaryAssets.ToArray()
    if ($assets.Count -eq 0) {
        Write-Host "  No se detectaron assets de Cloudinary creados por esta ejecucion." -ForegroundColor Yellow
        $script:CloudinaryCleanupComplete = $true
        return
    }
    if (!$Env:CLOUD_NAME -or !$Env:API_KEY -or !$Env:API_SECRET) {
        Write-Host "  ERROR: faltan credenciales Cloudinary; no se puede garantizar la limpieza de $($assets.Count) asset(s)." -ForegroundColor Red
        $script:Results.Add([pscustomobject]@{
            Name = "Limpieza de assets Cloudinary"
            Passed = $false
            Status = "sin credenciales"
            ExpectedStatus = "eliminadas"
            ExpectedMessage = "Cloudinary"
        })
        return
    }

    Set-Location $BackendRoot
    $destroyCode = @'
const cloudinary = require("cloudinary").v2;
cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});
(async () => {
  const assets = JSON.parse(process.env.DOCTOR_CLOUDINARY_ASSETS || "[]");
  let failed = false;
  for (const asset of assets) {
    let removed = false;
    let lastError;
    for (let attempt = 1; attempt <= 3 && !removed; attempt++) {
      try {
        const result = await cloudinary.uploader.destroy(asset.publicId, {
          resource_type: asset.resourceType,
          invalidate: true
        });
        if (result.result === "ok" || result.result === "not found") {
          console.log("CLOUDINARY_ASSET_CLEAN " + asset.resourceType + ":" +
            asset.publicId + " " + result.result);
          removed = true;
        } else {
          throw new Error("Cloudinary returned: " + JSON.stringify(result));
        }
      } catch (error) {
        lastError = error;
        if (attempt < 3) {
          await new Promise(resolve => setTimeout(resolve, attempt * 1000));
        }
      }
    }
    if (!removed) {
      failed = true;
      console.error("CLOUDINARY_ASSET_FAILED " + asset.resourceType + ":" +
        asset.publicId + " " +
        (lastError ? lastError.message : "unknown error"));
    }
  }
  process.exitCode = failed ? 1 : 0;
})().catch(error => {
  console.error("CLOUDINARY_CLEANUP_FATAL " + error.message);
  process.exitCode = 1;
});
'@
    $destroyCodeB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($destroyCode))
    $previousAssets = $env:DOCTOR_CLOUDINARY_ASSETS
    $env:DOCTOR_CLOUDINARY_ASSETS = ConvertTo-Json -InputObject $assets -Compress
    try {
        $cleanupOutput = & node -e "eval(Buffer.from('$destroyCodeB64','base64').toString())" 2>&1
        foreach ($line in $cleanupOutput) {
            if ($line -match "^CLOUDINARY_ASSET_CLEAN") {
                Write-Host "  $line" -ForegroundColor Green
            } elseif ($line -match "^CLOUDINARY_ASSET_FAILED|^CLOUDINARY_CLEANUP_FATAL") {
                Write-Host "  $line" -ForegroundColor Red
            }
        }
        if ($LASTEXITCODE -ne 0) {
            $script:Results.Add([pscustomobject]@{
                Name = "Limpieza de assets Cloudinary"
                Passed = $false
                Status = "error $LASTEXITCODE"
                ExpectedStatus = "eliminadas"
                ExpectedMessage = "Cloudinary"
            })
        } else {
            $script:Results.Add([pscustomobject]@{
                Name = "Limpieza de assets Cloudinary"
                Passed = $true
                Status = "eliminadas"
                ExpectedStatus = "eliminadas"
                ExpectedMessage = "Cloudinary"
            })
            $script:CloudinaryCleanupComplete = $true
        }
    } finally {
        if ($null -eq $previousAssets) {
            Remove-Item Env:DOCTOR_CLOUDINARY_ASSETS -ErrorAction SilentlyContinue
        } else {
            $env:DOCTOR_CLOUDINARY_ASSETS = $previousAssets
        }
    }
}

function Run-Suite {
    param([string]$BaseUri)

    Clear-Host
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "BARBER-SYNC BACKEND DOCTOR" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Base URL: $BaseUri"
    Write-Host "Modo: $(if($InteractiveMode){'INTERACTIVO'}else{'AUTOMATICO'})"
    Write-Host "Cloudinary: $(if($script:SkipCloudinary){'OMITIDO (modo seguro)'}else{'habilitado'})"
    Write-Host ""

    Invoke-BackendTest "Salud del servidor" "GET" "$BaseUri/" $null @(200) "backend en linea" @{} | Out-Null

    Invoke-BackendTest "Perfil privado sin Authorization" "GET" "$BaseUri/api/private/clients/getClientProfile" $null @(401) "ERROR.AUTH.MISSING_TOKEN" @{"x-app-origin"="x-client-app"} | Out-Null

    Invoke-BackendTest "Login con origen no permitido" "POST" "$BaseUri/api/public/auth/login" @{
        email=$ClientEmail
        password=$ClientPassword
    } @(403) "ERROR.ORIGIN.FORBIDDEN" @{} | Out-Null

    Invoke-BackendTest "Login con credenciales inexistentes" "POST" "$BaseUri/api/public/auth/login" @{
        email="doctor_missing_$RunId@example.test"
        password="Wrong!123"
    } @(401) "ERROR.AUTH.INVALID_CREDENTIALS" @{"x-app-origin"="x-client-app"} | Out-Null

    $registrationJson = @{
        user_name="Doctor"
        user_lastname="Cliente"
        user_email=$ClientEmail
        user_password=$ClientPassword
        user_phone="300$($RunId.Substring($RunId.Length - 7))"
    }
    if ($script:SkipCloudinary) {
        $clientRegister = Invoke-BackendTest `
            "Registro de cliente sin upload externo" `
            "POST" "$BaseUri/api/public/clients/register" $registrationJson `
            @(201) "SUCCESS.CLIENT.CREATED" @{"x-app-origin"="x-client-app"}
    } else {
        $clientImage = New-TestImage "barber-doctor-client-$RunId"
        $multipartFields = @{ data = ($registrationJson | ConvertTo-Json -Compress) }
        $clientRegisterMultipart = Send-Multipart "POST" "$BaseUri/api/public/clients/register" @{"x-app-origin"="x-client-app"} $multipartFields $clientImage
        $bodyObj = $null
        if ($clientRegisterMultipart.Body) { try { $bodyObj=$clientRegisterMultipart.Body|ConvertFrom-Json }catch{} }
        $clientRegister = [pscustomobject]@{
            Status=$clientRegisterMultipart.Status
            Body=$clientRegisterMultipart.Body
            BodyObj=$bodyObj
        }
        Invoke-BackendTest "Registro de cliente con avatar [multipart]" "POST" "$BaseUri/api/public/clients/register" $registrationJson @(201) "SUCCESS.CLIENT.CREATED" @{"x-app-origin"="x-client-app"} -ResponseOverride $clientRegister | Out-Null
    }

    if ($clientRegister.Status -eq 201 -and $clientRegister.BodyObj) {
        $script:ClientToken = $clientRegister.BodyObj.result.tokens.access_token
        $script:ClientRefresh = $clientRegister.BodyObj.result.tokens.refresh_token
        $script:ClientUuid = Get-JwtUuid $ClientToken
        Capture-CurrentClientAvatar
    }

    Invoke-BackendTest "Registro doble de cliente" "POST" "$BaseUri/api/public/clients/register" $registrationJson @(400) "ERROR.CREATE_USER.EMAIL_ALREADY_EXISTS" @{"x-app-origin"="x-client-app"} | Out-Null

    $loginResponse = Invoke-BackendTest "Login de cliente valido" "POST" "$BaseUri/api/public/auth/login" @{
        email=$ClientEmail
        password=$ClientPassword
    } @(200) "SUCCESS.LOGIN.AUTHENTICATED" @{"x-app-origin"="x-client-app"}
    if ($loginResponse.Status -eq 200) {
        $script:ClientToken = $loginResponse.BodyObj.result.tokens.access_token
        $script:ClientRefresh = $loginResponse.BodyObj.result.tokens.refresh_token
        $script:ClientUuid = Get-JwtUuid $ClientToken
    }
    $refreshFormatValid = $ClientRefresh -match '^\d+\.[0-9a-f]{64}$'
    $script:Results.Add([pscustomobject]@{
        Name = "Formato de refresh token emitido"
        Passed = $refreshFormatValid
        Status = if($refreshFormatValid){"valido"}else{"invalido"}
        ExpectedStatus = "id.secreto SHA-256"
        ExpectedMessage = "rt_id y secreto hexadecimal"
    })
    $loginAccessLifetime = Get-JwtLifetimeSeconds $ClientToken
    $script:Results.Add([pscustomobject]@{
        Name = "Vigencia de access token de login"
        Passed = $loginAccessLifetime -eq 420
        Status = "$loginAccessLifetime segundos"
        ExpectedStatus = "420 segundos"
        ExpectedMessage = "7 minutos"
    })

    Invoke-BackendTest "Login de cliente con password incorrecta" "POST" "$BaseUri/api/public/auth/login" @{
        email=$ClientEmail
        password="Incorrecta!123"
    } @(401) "ERROR.AUTH.INVALID_CREDENTIALS" @{"x-app-origin"="x-client-app"} | Out-Null
    Invoke-BackendTest "Password incorrecta no revela rol por origen" "POST" "$BaseUri/api/public/auth/login" @{
        email=$ClientEmail
        password="Incorrecta!123"
    } @(401) "ERROR.AUTH.INVALID_CREDENTIALS" @{"x-app-origin"="x-business-app"} | Out-Null
    Invoke-BackendTest "Origen de negocio rechaza cliente con password correcta" "POST" "$BaseUri/api/public/auth/login" @{
        email=$ClientEmail
        password=$ClientPassword
    } @(403) "ERROR.AUTH.ROLE_NOT_AUTHORIZED" @{"x-app-origin"="x-business-app"} | Out-Null

    Invoke-BackendTest "Refresh invalido" "POST" "$BaseUri/api/public/session/refresh" @{
        refresh_token="token-inexistente"
    } @(401) "ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN" @{"x-app-origin"="x-client-app"} | Out-Null

    $refreshTokenBeforeRotation = $ClientRefresh
    $refreshResponse = Invoke-BackendTest "Refresh valido" "POST" "$BaseUri/api/public/session/refresh" @{
        refresh_token=$refreshTokenBeforeRotation
    } @(200) "SUCCESS.SESSION.REFRESHED" @{"x-app-origin"="x-client-app"}
    if ($refreshResponse.Status -eq 200) {
        $script:ClientToken = $refreshResponse.BodyObj.result.tokens.access_token
        $script:ClientRefresh = $refreshResponse.BodyObj.result.tokens.refresh_token
    }
    $refreshAccessLifetime = Get-JwtLifetimeSeconds $ClientToken
    $script:Results.Add([pscustomobject]@{
        Name = "Vigencia de access token renovado"
        Passed = $refreshAccessLifetime -eq 420
        Status = "$refreshAccessLifetime segundos"
        ExpectedStatus = "420 segundos"
        ExpectedMessage = "7 minutos"
    })

    Invoke-BackendTest "Reutilizacion del refresh rotado" "POST" "$BaseUri/api/public/session/refresh" @{
        refresh_token=$refreshTokenBeforeRotation
    } @(401) "ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN" @{"x-app-origin"="x-client-app"} | Out-Null

    $authClient = @{"Authorization"="Bearer $ClientToken"; "x-app-origin"="x-client-app"}
    $revokeResponse = Invoke-BackendTest "Revocar sesion actual" "DELETE" "$BaseUri/api/private/session/revoke" @{
        refresh_token=$ClientRefresh
    } @(200) "SUCCESS.SESSION.REVOKED" $authClient
    if ($revokeResponse.Status -eq 200) {
        Invoke-BackendTest "Refresh revocado no se puede reutilizar" "POST" "$BaseUri/api/public/session/refresh" @{
            refresh_token=$ClientRefresh
        } @(401) "ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN" @{"x-app-origin"="x-client-app"} | Out-Null
    }
    Invoke-BackendTest "Perfil de cliente" "GET" "$BaseUri/api/private/clients/getClientProfile" $null @(200) "SUCCESS.CLIENT.PROFILE_RECOVERED" $authClient | Out-Null

    if (!$script:SkipCloudinary) {
        $profileImage1 = New-TestImage "barber-doctor-avatar1-$RunId"
        $profileData1 = @{ "update-profile" = @{ profile_info = @{ name = "DoctorActualizado"; phone = "304$($RunId.Substring($RunId.Length - 7))" } } }
        $multipart1 = Send-Multipart "PATCH" "$BaseUri/api/private/clients/updateClientProfile" $authClient @{ data = ($profileData1 | ConvertTo-Json -Compress) } $profileImage1
        $profileMultipart1Obj = $null
        if ($multipart1.Body) { try {$profileMultipart1Obj=$multipart1.Body|ConvertFrom-Json}catch{} }
        $profileMultipart1 = [pscustomobject]@{Status=$multipart1.Status;Body=$multipart1.Body;BodyObj=$profileMultipart1Obj}
        Invoke-BackendTest "Actualizar perfil con avatar [multipart]" "PATCH" "$BaseUri/api/private/clients/updateClientProfile" $profileData1 @(200) "SUCCESS.CLIENT.PROFILE_UPDATED" $authClient -ResponseOverride $profileMultipart1 | Out-Null

        $profileAfter1 = Send-Http "GET" "$BaseUri/api/private/clients/getClientProfile" $null $authClient
        if ($profileAfter1.Status -eq 200) {
            try {
                $script:ClientAvatarUrl = ($profileAfter1.Body|ConvertFrom-Json).result.profile.avatar
                Add-CloudinaryAsset $ClientAvatarUrl
            } catch {}
        }
        $clientProfileFolderValid = $ClientAvatarUrl -match "/barbernow/user_profile-pictures/"
        $script:Results.Add([pscustomobject]@{
            Name = "Avatar de usuario guardado en carpeta compartida"
            Passed = $clientProfileFolderValid
            Status = if($clientProfileFolderValid){"user_profile-pictures"}else{"carpeta inesperada"}
            ExpectedStatus = "/barbernow/user_profile-pictures/"
            ExpectedMessage = "El destino comun se usa para todos los avatares de usuario"
        })

        $profileImage2 = New-TestImage "barber-doctor-avatar2-$RunId"
        $profileData2 = @{ "update-profile" = @{ profile_info = @{ name = "DoctorRemplazo" } } }
        $multipart2 = Send-Multipart "PATCH" "$BaseUri/api/private/clients/updateClientProfile" $authClient @{ data = ($profileData2 | ConvertTo-Json -Compress) } $profileImage2
        $profileMultipart2Obj = $null
        if ($multipart2.Body) { try {$profileMultipart2Obj=$multipart2.Body|ConvertFrom-Json}catch{} }
        $profileMultipart2 = [pscustomobject]@{Status=$multipart2.Status;Body=$multipart2.Body;BodyObj=$profileMultipart2Obj}
        Invoke-BackendTest "Reemplazar avatar y borrar el anterior" "PATCH" "$BaseUri/api/private/clients/updateClientProfile" $profileData2 @(200) "SUCCESS.CLIENT.PROFILE_UPDATED" $authClient -ResponseOverride $profileMultipart2 | Out-Null

        $profileAfter2 = Send-Http "GET" "$BaseUri/api/private/clients/getClientProfile" $null $authClient
        if ($profileAfter2.Status -eq 200) {
            try {
                $script:SecondAvatarUrl = ($profileAfter2.Body|ConvertFrom-Json).result.profile.avatar
                Add-CloudinaryAsset $SecondAvatarUrl
            } catch {}
        }

        if ($ClientAvatarUrl) {
            $oldDeleted = $false
            try {
                Invoke-WebRequest -UseBasicParsing -Uri $ClientAvatarUrl -Method Head -TimeoutSec 15 | Out-Null
            } catch {
                $oldDeleted = $true
            }
            $headExpectedStatus = 410
            $headOverrideStatus = 200
            if ($oldDeleted) {
                $headExpectedStatus = 404
                $headOverrideStatus = 404
            }
            $headOverride = [pscustomobject]@{
                Status=$headOverrideStatus
                Body='{"test":"Verificacion HEAD"}'
                BodyObj=$null
            }
            Invoke-BackendTest "Verificar borrado del avatar anterior" "HEAD" $ClientAvatarUrl $null @($headExpectedStatus) "Recurso eliminado" @{} -ResponseOverride $headOverride | Out-Null
        }
    } else {
        Write-Host "Pruebas de avatar omitidas: BARBERSYNC_DOCTOR_SKIP_CLOUDINARY=1." -ForegroundColor Yellow
    }

    Invoke-BackendTest "Push token con datos invalidos" "POST" "$BaseUri/api/private/notifications/registerPushToken" @{
        pushTokenData=@{ push_token=""; device_type="desktop" }
    } @(400) "ERROR.PUSH_TOKEN.INVALID_DATA" $authClient | Out-Null

    Invoke-BackendTest "Registrar push token valido" "POST" "$BaseUri/api/private/notifications/registerPushToken" @{
        pushTokenData=@{ push_token="doctor_push_$RunId"; device_type="android" }
    } @(200) "SUCCESS.TOKEN.REGISTERED" $authClient | Out-Null

    Invoke-BackendTest "Listar barberias del cliente" "GET" "$BaseUri/api/private/clients/getBarbershops" $null @(200) "SUCCESS.BARBERSHOPS.RECOVERED" $authClient | Out-Null
    Invoke-BackendTest "Perfil de barberia con codigo invalido" "POST" "$BaseUri/api/private/clients/getBarbershopProfile" @{barbershop_code="INVALID"} @(400) "ERROR.BARBERSHOP_PROFILE.INVALID_DATA" $authClient | Out-Null
    Invoke-BackendTest "Unirse a barberia inexistente" "POST" "$BaseUri/api/private/clients/joinBarbershop" @{barbershop_code="BAD-999"} @(404) "ERROR.BARBERSHOP.NOT_FOUND" $authClient | Out-Null
    Invoke-BackendTest "Reservas con estado valido" "GET" "$BaseUri/api/private/clients/getClientReservations?status_id=1&page=1&limit=20" $null @(200) "SUCCESS.RESERVATIONS.RECOVERED" $authClient | Out-Null
    Invoke-BackendTest "Reservas con estado invalido" "GET" "$BaseUri/api/private/clients/getClientReservations?status_id=99" $null @(400) "ERROR.RESERVATIONS.INVALID_QUERY_PARAMS" $authClient | Out-Null
    Invoke-BackendTest "Crear reserva con datos invalidos" "POST" "$BaseUri/api/private/clients/createReservation" @{
        reservation_info=@{ reservation_barbershop=0; reservation_service=0; reservation_employee="no-es-un-uuid"; reservation_datetime="fecha-invalida" }
    } @(400) "ERROR.RESERVATION.INVALID_DATA" $authClient | Out-Null
    Invoke-BackendTest "Actualizar reserva sin datos" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
        reservation_info=@{ reservation_id=999999 }
    } @(400) "ERROR.RESERVATION.INVALID_DATA" $authClient | Out-Null
    Invoke-BackendTest "Estado de cancelacion de cliente no permitido" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
        reservation_info=@{ reservation_id=999999; reservation_status=4 }
    } @(400) "ERROR.RESERVATION.INVALID_DATA" $authClient | Out-Null
    Invoke-BackendTest "Actualizar reserva inexistente" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
        reservation_info=@{ reservation_id=999999; reservation_datetime="2099-01-01 10:00" }
    } @(404) "ERROR.RESERVATION.NOT_FOUND_OR_UNAUTHORIZED" $authClient | Out-Null

    $employeeRegistration = @{
        user_name="Doctor"
        user_lastname="Empleado"
        user_email=$EmployeeEmail
        user_password=$EmployeePassword
        user_phone="301$($RunId.Substring($RunId.Length - 7))"
    }
    Invoke-BackendTest "Registro de empleado valido" "POST" "$BaseUri/api/public/employees/register" $employeeRegistration @(201) "SUCCESS.CLIENT.CREATED" @{"x-app-origin"="x-business-app"} | Out-Null
    Invoke-BackendTest "Registro doble de empleado" "POST" "$BaseUri/api/public/employees/register" $employeeRegistration @(400) "ERROR.CREATE_USER.EMAIL_ALREADY_EXISTS" @{"x-app-origin"="x-business-app"} | Out-Null

    $employeeLogin = Invoke-BackendTest "Login de empleado valido" "POST" "$BaseUri/api/public/auth/login" @{
        email=$EmployeeEmail
        password=$EmployeePassword
    } @(200) "SUCCESS.LOGIN.AUTHENTICATED" @{"x-app-origin"="x-business-app"}
    if ($employeeLogin.Status -eq 200) {
        $EmployeeToken = $employeeLogin.BodyObj.result.tokens.access_token
        $EmployeeRefresh = $employeeLogin.BodyObj.result.tokens.refresh_token
        $EmployeeUuid = Get-JwtUuid $EmployeeToken
    }

    $authEmployee = @{"Authorization"="Bearer $EmployeeToken"; "x-app-origin"="x-business-app"}
    Invoke-BackendTest "Estado onboarding empleado" "GET" "$BaseUri/api/private/employees/getOnboardingStatus" $null @(200) "SUCCESS.EMPLOYEE.STATUS_RETRIEVED" $authEmployee | Out-Null
    Invoke-BackendTest "Servicios de la barberia del empleado" "GET" "$BaseUri/api/private/employees/getBarbershopServices" $null @(404) "ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE" $authEmployee | Out-Null
    Invoke-BackendTest "Sincronizacion de servicios invalida" "POST" "$BaseUri/api/private/employees/syncEmployeeServices" @{service_ids=@()} @(400) "ERROR.SYNC_SERVICES.INVALID_DATA" $authEmployee | Out-Null
    Invoke-BackendTest "Vincular empleado con codigo invalido" "POST" "$BaseUri/api/private/employees/linkEmployeeToBarbershop" @{barbershop_private_code="INVALIDO"} @(400) "ERROR.JOIN_BARBERSHOP.INVALID_DATA" $authEmployee | Out-Null
    Invoke-BackendTest "Agenda del empleado sin vincular" "GET" "$BaseUri/api/private/employees/getEmployeeSchedule?page=1&limit=20&status=1" $null @(404) "ERROR.EMPLOYEE.NOT_FOUND" $authEmployee | Out-Null
    Invoke-BackendTest "Cancelar reserva invalida" "DELETE" "$BaseUri/api/private/employees/cancelReservation/not-a-number" $null @(400) "ERROR.RESERVATION.INVALID_ID" $authEmployee | Out-Null

    $businessRegistration = @{
        user_name="Doctor"
        user_lastname="Negocio"
        user_email=$BusinessEmail
        user_password=$BusinessPassword
        user_phone="302$($RunId.Substring($RunId.Length - 7))"
        admin_phone_alt="305$($RunId.Substring($RunId.Length - 7))"
    }
    $businessAdminRegister = Invoke-BackendTest "Registro de admin de negocio" "POST" "$BaseUri/api/public/business/register" $businessRegistration @(201) "SUCCESS.ADMIN.CREATED" @{"x-app-origin"="x-business-app"}
    if ($businessAdminRegister.Status -eq 201 -and $businessAdminRegister.BodyObj) {
        $script:BusinessToken = $businessAdminRegister.BodyObj.result.tokens.access_token
        $script:BusinessUuid = Get-JwtUuid $BusinessToken
    }
    $businessLogin = Invoke-BackendTest "Login de administrador de negocio" "POST" "$BaseUri/api/public/auth/login" @{
        email=$BusinessEmail
        password=$BusinessPassword
    } @(200) "SUCCESS.LOGIN.AUTHENTICATED" @{"x-app-origin"="x-business-app"}
    if ($businessLogin.Status -eq 200) {
        $script:BusinessToken = $businessLogin.BodyObj.result.tokens.access_token
        $script:BusinessUuid = Get-JwtUuid $BusinessToken
    }

    Invoke-BackendTest "Registro doble de admin de negocio" "POST" "$BaseUri/api/public/business/register" $businessRegistration @(400) "ERROR.CREATE_USER.EMAIL_ALREADY_EXISTS" @{"x-app-origin"="x-business-app"} | Out-Null

    $authBusiness = @{
        "Authorization" = "Bearer $BusinessToken"
        "x-app-origin" = "x-business-app"
    }
    Invoke-BackendTest "Planes publicos de negocio" "GET" "$BaseUri/api/public/business/plans" $null @(200) "SUCCESS.SUBSCRIPTION.PLANS_RECOVERED" @{"x-app-origin"="x-business-app"} | Out-Null
    Invoke-BackendTest "Suscripcion del administrador" "GET" "$BaseUri/api/private/business/subscription" $null @(200) "SUCCESS.SUBSCRIPTION.RECOVERED" $authBusiness | Out-Null
    Invoke-BackendTest "Historial de suscripcion del administrador" "GET" "$BaseUri/api/private/business/subscription/history" $null @(200) "SUCCESS.SUBSCRIPTION.HISTORY_RECOVERED" $authBusiness | Out-Null
    Invoke-BackendTest "Cliente sin permiso para crear barberia" "POST" "$BaseUri/api/private/business/createBarbershop" @{
        barbershop_name="No autorizado"
        barbershop_phone="3001234567"
        barbershop_address="Direccion de prueba"
    } @(403) "ERROR.AUTH.ROLE_NOT_AUTHORIZED" @{
        "Authorization" = "Bearer $ClientToken"
        "x-app-origin" = "x-business-app"
    } | Out-Null
    Invoke-BackendTest "Cliente sin permiso para consultar codigo privado" "GET" "$BaseUri/api/private/business/getBarbershopPrivateCode/1" $null @(403) "ERROR.AUTH.ROLE_NOT_AUTHORIZED" @{
        "Authorization"="Bearer $ClientToken"
        "x-app-origin"="x-business-app"
    } | Out-Null
    Invoke-BackendTest "Cliente sin permiso para rotar codigo privado" "POST" "$BaseUri/api/private/business/rotateBarbershopPrivateCode/1" $null @(403) "ERROR.AUTH.ROLE_NOT_AUTHORIZED" @{
        "Authorization"="Bearer $ClientToken"
        "x-app-origin"="x-business-app"
    } | Out-Null

    $barbershopUri = "$BaseUri/api/private/business/createBarbershop"
    Invoke-BackendTest "Consultar codigo privado con id invalido" "GET" "$BaseUri/api/private/business/getBarbershopPrivateCode/no-es-id" $null @(400) "ERROR.BARBERSHOP.INVALID_ID" $authBusiness | Out-Null
    Invoke-BackendTest "Rotar codigo privado con id invalido" "POST" "$BaseUri/api/private/business/rotateBarbershopPrivateCode/no-es-id" $null @(400) "ERROR.BARBERSHOP.INVALID_ID" $authBusiness | Out-Null
    $invalidBarbershopData = @{
        barbershop_name="A"
        barbershop_phone="12"
        barbershop_address=""
    }
    Invoke-BackendTest "Crear barberia con datos invalidos" "POST" $barbershopUri $invalidBarbershopData @(400) "ERROR.BARBERSHOP.INVALID_CREATE_DATA" $authBusiness | Out-Null

    $invalidImagePath = Join-Path $env:TEMP "barber-doctor-invalid-$RunId.txt"
    [IO.File]::WriteAllText($invalidImagePath, "este archivo no es una imagen")
    $script:TestFiles += $invalidImagePath
    $validBarbershopData = @{
        barbershop_name="Doctor Barberia $RunId"
        barbershop_phone="303$($RunId.Substring($RunId.Length - 7))"
        barbershop_address="Calle Doctor 123"
        barbershop_description="Barberia temporal creada por el backend doctor"
    }
    Invoke-BackendTest "Rechazar archivo que no es imagen" "POST" $barbershopUri $validBarbershopData @(400) "ERROR.MULTER.INVALID_FILE" $authBusiness -MultipartFiles @{
        barbershop_cover=$invalidImagePath
    } | Out-Null

    if ($script:SkipCloudinary) {
        $createdBarbershop = Invoke-BackendTest `
            "Crear barberia sin imagenes externas" `
            "POST" $barbershopUri $validBarbershopData @(201) `
            "SUCCESS.BARBERSHOP.CREATED" $authBusiness -ForceMultipart
    } else {
        $barbershopProfileImage = New-TestImage "barber-doctor-barbershop-profile-$RunId"
        $barbershopCoverImage = New-TestImage "barber-doctor-barbershop-cover-$RunId"
        $createdBarbershop = Invoke-BackendTest "Crear barberia con perfil y portada" "POST" $barbershopUri $validBarbershopData @(201) "SUCCESS.BARBERSHOP.CREATED" $authBusiness -MultipartFiles @{
            barbershop_profile=$barbershopProfileImage
            barbershop_cover=$barbershopCoverImage
        }
    }

    if ($createdBarbershop.Status -eq 201 -and $createdBarbershop.BodyObj) {
        $createdData = $createdBarbershop.BodyObj.result.barbershop
        $script:BarbershopId = $createdData.id
        $script:BarbershopProfileUrl = $createdData.profileUrl
        $script:BarbershopCoverUrl = $createdData.coverUrl
        Add-CloudinaryAsset $BarbershopProfileUrl
        Add-CloudinaryAsset $BarbershopCoverUrl

        $ownedBarbershops = Invoke-BackendTest "Admin lista sus barberias" "GET" "$BaseUri/api/private/business/barbershops" $null @(200) "SUCCESS.BARBERSHOPS.RECOVERED" $authBusiness
        $ownedBarbershopDetail = Invoke-BackendTest "Admin consulta detalle de su barberia" "GET" "$BaseUri/api/private/business/barbershops/$BarbershopId" $null @(200) "SUCCESS.BARBERSHOP.DETAIL_RECOVERED" $authBusiness
        Invoke-BackendTest "Admin lista empleados de su barberia" "GET" "$BaseUri/api/private/business/barbershops/$BarbershopId/employees" $null @(200) "SUCCESS.EMPLOYEES.RECOVERED" $authBusiness | Out-Null
        Invoke-BackendTest "Admin lista servicios de su barberia" "GET" "$BaseUri/api/private/business/barbershops/$BarbershopId/services" $null @(200) "SUCCESS.SERVICES.RECOVERED" $authBusiness | Out-Null
        Invoke-BackendTest "Admin consulta reservas de su barberia" "GET" "$BaseUri/api/private/business/barbershops/$BarbershopId/reservations" $null @(200) "SUCCESS.RESERVATIONS.RECOVERED" $authBusiness | Out-Null
        $ownedBarbershopValid = $ownedBarbershops.Status -eq 200 -and
            @($ownedBarbershops.BodyObj.result.barbershops | Where-Object { $_.id -eq $BarbershopId }).Count -eq 1 -and
            $ownedBarbershopDetail.BodyObj.result.barbershop.id -eq $BarbershopId -and
            $ownedBarbershopDetail.BodyObj.result.barbershop.schedule -is [array] -and
            $ownedBarbershopDetail.BodyObj.result.barbershop.gallery -is [array]
        $script:Results.Add([pscustomobject]@{
            Name = "Lectura de barberia propia incluye horario y galeria"
            Passed = $ownedBarbershopValid
            Status = if($ownedBarbershopValid){"detalle valido"}else{"detalle invalido"}
            ExpectedStatus = "lista y detalle 200"
            ExpectedMessage = "El detalle queda limitado a barberias del admin"
        })

        $serviceUri = "$BaseUri/api/private/business/barbershops/$BarbershopId/services"
        Invoke-BackendTest "Crear servicio sin token" "POST" $serviceUri @{
            service_name="Doctor service"
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon="feather:scissors"
        } @(401) "ERROR.AUTH.MISSING_TOKEN" @{"x-app-origin"="x-business-app"} | Out-Null
        Invoke-BackendTest "Cliente sin permiso para crear servicios" "POST" $serviceUri @{
            service_name="No autorizado"
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon="feather:scissors"
        } @(403) "ERROR.AUTH.ROLE_NOT_AUTHORIZED" @{
            "Authorization"="Bearer $ClientToken"
            "x-app-origin"="x-business-app"
        } | Out-Null
        Invoke-BackendTest "Crear servicio con origen incorrecto" "POST" $serviceUri @{
            service_name="Origen incorrecto"
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon="feather:scissors"
        } @(403) "ERROR.ORIGIN.FORBIDDEN" @{
            "Authorization"="Bearer $BusinessToken"
            "x-app-origin"="x-client-app"
        } | Out-Null
        Invoke-BackendTest "Crear servicio con id de barberia invalido" "POST" "$BaseUri/api/private/business/barbershops/no-es-id/services" @{
            service_name="ID invalido"
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon="feather:scissors"
        } @(400) "ERROR.BARBERSHOP.INVALID_ID" $authBusiness | Out-Null
        Invoke-BackendTest "Crear servicio con id de barberia cero" "POST" "$BaseUri/api/private/business/barbershops/0/services" @{
            service_name="ID cero"
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon="feather:scissors"
        } @(400) "ERROR.BARBERSHOP.INVALID_ID" $authBusiness | Out-Null
        Invoke-BackendTest "Crear servicio en barberia ajena o inexistente" "POST" "$BaseUri/api/private/business/barbershops/2147483647/services" @{
            service_name="Barberia inexistente"
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon="feather:scissors"
        } @(404) "ERROR.BARBERSHOP.NOT_FOUND" $authBusiness | Out-Null
        Invoke-BackendTest "Crear servicio sin body" "POST" $serviceUri $null @(400) "ERROR.SERVICE.INVALID_CREATE_DATA" $authBusiness | Out-Null

        $invalidServiceCases = @(
            @{ Name="Nombre vacio"; Body=@{ service_name=" "; service_duration="00:30:00"; price=[decimal]10000; service_icon="feather:scissors" } },
            @{ Name="Nombre sobre el limite"; Body=@{ service_name=("N" * 151); service_duration="00:30:00"; price=[decimal]10000; service_icon="feather:scissors" } },
            @{ Name="Duracion con formato invalido"; Body=@{ service_name="Duracion invalida"; service_duration="30 minutos"; price=[decimal]10000; service_icon="feather:scissors" } },
            @{ Name="Duracion en cero"; Body=@{ service_name="Duracion cero"; service_duration="00:00:00"; price=[decimal]10000; service_icon="feather:scissors" } },
            @{ Name="Duracion fuera del intervalo de cinco minutos"; Body=@{ service_name="Duracion intervalo"; service_duration="00:17:00"; price=[decimal]10000; service_icon="feather:scissors" } },
            @{ Name="Duracion con segundos"; Body=@{ service_name="Duracion segundos"; service_duration="00:30:01"; price=[decimal]10000; service_icon="feather:scissors" } },
            @{ Name="Duracion fuera del rango horario"; Body=@{ service_name="Duracion rango"; service_duration="24:00:00"; price=[decimal]10000; service_icon="feather:scissors" } },
            @{ Name="Precio negativo"; Body=@{ service_name="Precio negativo"; service_duration="00:30:00"; price=[decimal]-1; service_icon="feather:scissors" } },
            @{ Name="Precio sobre el maximo"; Body=@{ service_name="Precio maximo"; service_duration="00:30:00"; price=[decimal]100000000; service_icon="feather:scissors" } },
            @{ Name="Precio con mas de dos decimales"; Body=@{ service_name="Precio decimales"; service_duration="00:30:00"; price=[decimal]1.001; service_icon="feather:scissors" } },
            @{ Name="Icono ausente"; Body=@{ service_name="Icono ausente"; service_duration="00:30:00"; price=[decimal]10000 } },
            @{ Name="Icono URL no permitido"; Body=@{ service_name="Icono URL"; service_duration="00:30:00"; price=[decimal]10000; service_icon="https://example.test/icon.png" } },
            @{ Name="Identificador de icono sobre el limite"; Body=@{ service_name="Icono largo"; service_duration="00:30:00"; price=[decimal]10000; service_icon=("a" * 81) } },
            @{ Name="Identificador de icono con espacios"; Body=@{ service_name="Icono espacios"; service_duration="00:30:00"; price=[decimal]10000; service_icon="scissors icon" } }
        )
        foreach ($invalidServiceCase in $invalidServiceCases) {
            Invoke-BackendTest "Crear servicio: $($invalidServiceCase.Name)" "POST" $serviceUri $invalidServiceCase.Body @(400) "ERROR.SERVICE.INVALID_CREATE_DATA" $authBusiness | Out-Null
        }

        $serviceData = @{
            service_name="  Doctor API service $RunId  "
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon=" feather:scissors "
        }
        Set-DoctorSubscriptionActive $BusinessUuid $false
        try {
            Invoke-BackendTest "Crear servicio sin suscripcion activa" "POST" $serviceUri $serviceData @(403) "ERROR.SUBSCRIPTION.NOT_ACTIVE" $authBusiness | Out-Null
        } finally {
            Set-DoctorSubscriptionActive $BusinessUuid $true
        }

        $createdService = Invoke-BackendTest "Crear servicio en barberia inactiva" "POST" $serviceUri $serviceData @(201) "SUCCESS.SERVICES.CREATED" $authBusiness
        $serviceId = $null
        if ($createdService.Status -eq 201 -and $createdService.BodyObj) {
            $createdServiceData = $createdService.BodyObj.result.service
            $serviceId = [int]$createdServiceData.id
        }
        $createdServiceContractValid = $serviceId -gt 0 -and
            $createdServiceData.name -eq "Doctor API service $RunId" -and
            $createdServiceData.duration -eq "00:30:00" -and
            [decimal]$createdServiceData.price -eq [decimal]10000 -and
            $createdServiceData.icon -eq "feather:scissors"
        $script:Results.Add([pscustomobject]@{
            Name = "Servicio creado y campos normalizados"
            Passed = $createdServiceContractValid
            Status = if($createdServiceContractValid){"contrato valido"}else{"contrato invalido"}
            ExpectedStatus = "201 con id, nombre, duracion, precio e icono"
            ExpectedMessage = "El nombre e icono se recortan; crear no depende de activar la barberia"
        })

        Invoke-BackendTest "Editar servicio sin reservas historicas" "PATCH" "$serviceUri/$serviceId" @{
            price=[decimal]11000
        } @(200) "SUCCESS.SERVICES.UPDATED" $authBusiness | Out-Null
        Invoke-BackendTest "Desactivar servicio conserva el registro" "DELETE" "$serviceUri/$serviceId" $null @(200) "SUCCESS.SERVICES.DEACTIVATED" $authBusiness | Out-Null
        $activeServicesAfterRemoval = Invoke-BackendTest "Ocultar servicio desactivado del catalogo" "GET" $serviceUri $null @(200) "SUCCESS.SERVICES.RECOVERED" $authBusiness
        $allServicesAfterRemoval = Invoke-BackendTest "Consultar servicios activos e inactivos" "GET" "$($serviceUri)?include_inactive=true" $null @(200) "SUCCESS.SERVICES.RECOVERED" $authBusiness
        Invoke-BackendTest "Reactivar servicio dentro del limite" "PATCH" "$serviceUri/$serviceId/activate" $null @(200) "SUCCESS.SERVICES.ACTIVATED" $authBusiness | Out-Null
        $serviceSoftDeleteValid = @($activeServicesAfterRemoval.BodyObj.result.services | Where-Object { $_.id -eq $serviceId }).Count -eq 0 -and
            @($allServicesAfterRemoval.BodyObj.result.services | Where-Object { $_.id -eq $serviceId -and -not $_.isActive }).Count -eq 1
        $script:Results.Add([pscustomobject]@{
            Name = "Baja logica y reactivacion de servicios"
            Passed = $serviceSoftDeleteValid
            Status = if($serviceSoftDeleteValid){"historial conservado"}else{"resultado inesperado"}
            ExpectedStatus = "desactivado no aparece en catalogo activo"
            ExpectedMessage = "La reactivacion vuelve a validar la cuota"
        })

        Invoke-BackendTest "Rechazar servicio duplicado en barberia" "POST" $serviceUri $serviceData @(409) "ERROR.DATABASE.DUPLICATE_ENTRY" $authBusiness | Out-Null
        $maxServiceName = "N" * 150
        Invoke-BackendTest "Crear servicio con limites minimos y nombre maximo" "POST" $serviceUri @{
            service_name=$maxServiceName
            service_duration="00:05:00"
            price=[decimal]0
            service_icon="feather:clock"
        } @(201) "SUCCESS.SERVICES.CREATED" $authBusiness | Out-Null
        $maxIconIdentifier = "a" + ("b" * 79)
        Invoke-BackendTest "Crear servicio con limites maximos de precio e icono" "POST" $serviceUri @{
            service_name="Doctor limite superior $RunId"
            service_duration="23:55:00"
            price=[decimal]99999999.99
            service_icon=$maxIconIdentifier
        } @(201) "SUCCESS.SERVICES.CREATED" $authBusiness | Out-Null
        Invoke-BackendTest "Rechazar servicio al exceder cuota del plan" "POST" $serviceUri @{
            service_name="Doctor excede cuota $RunId"
            service_duration="00:30:00"
            price=[decimal]10000
            service_icon="feather:scissors"
        } @(403) "ERROR.SUBSCRIPTION.LIMIT_REACHED" $authBusiness | Out-Null

        $previousPrivateCode = $createdData.privateCode
        $rotationResponse = Invoke-BackendTest "Admin rota codigo privado de su barberia" "POST" "$BaseUri/api/private/business/rotateBarbershopPrivateCode/$BarbershopId" $null @(200) "SUCCESS.BARBERSHOP.PRIVATE_CODE_ROTATED" $authBusiness
        $rotatedPrivateCode = $rotationResponse.BodyObj.result.barbershop.privateCode
        $rotationValid = $rotationResponse.Status -eq 200 -and
            $rotatedPrivateCode -match "^[ABD-Z]-[0-9]{3}-[0-9ABD-Z]{3}-[0-9][0-9ABD-Z][ABD-Z]-C$BarbershopId$" -and
            $rotatedPrivateCode -ne $previousPrivateCode
        $script:Results.Add([pscustomobject]@{
            Name = "Rotacion crea y persiste codigo nuevo"
            Passed = $rotationValid
            Status = if($rotationValid){"nuevo"}else{"no cambio"}
            ExpectedStatus = "codigo nuevo con id correcto"
            ExpectedMessage = "codigo anterior invalidado"
        })
        if ($rotationResponse.Status -eq 200) {
            $createdData.privateCode = $rotatedPrivateCode
            Invoke-BackendTest "Codigo nuevo disponible para QR" "GET" "$BaseUri/api/private/business/getBarbershopPrivateCode/$BarbershopId" $null @(200) "SUCCESS.BARBERSHOP.PRIVATE_CODE_RECOVERED" $authBusiness | Out-Null
            Invoke-BackendTest "Codigo QR anterior ya no vincula empleado" "POST" "$BaseUri/api/private/employees/linkEmployeeToBarbershop" @{
                barbershop_private_code=$previousPrivateCode
            } @(404) "ERROR.BARBERSHOP.NOT_FOUND" $authEmployee | Out-Null
        }

        $privateCodeLookup = Invoke-BackendTest "Admin consulta codigo privado de su barberia" "GET" "$BaseUri/api/private/business/getBarbershopPrivateCode/$BarbershopId" $null @(200) "SUCCESS.BARBERSHOP.PRIVATE_CODE_RECOVERED" $authBusiness
        $lookupMatchesCreated = $privateCodeLookup.Status -eq 200 -and
            $privateCodeLookup.BodyObj.result.barbershop.id -eq $BarbershopId -and
            $privateCodeLookup.BodyObj.result.barbershop.privateCode -eq $createdData.privateCode
        $script:Results.Add([pscustomobject]@{
            Name = "Codigo consultado corresponde a barberia creada"
            Passed = $lookupMatchesCreated
            Status = if($lookupMatchesCreated){"coincide"}else{"no coincide"}
            ExpectedStatus = "id y codigo privado de la barberia"
            ExpectedMessage = "barbershop.privateCode"
        })
        Invoke-BackendTest "Admin consulta barberia ajena o inexistente" "GET" "$BaseUri/api/private/business/getBarbershopPrivateCode/2147483647" $null @(404) "ERROR.BARBERSHOP.NOT_FOUND" $authBusiness | Out-Null

        $initialStateValid = Assert-AndActivateDoctorBarbershop $BarbershopId
        $script:Results.Add([pscustomobject]@{
            Name = "Barberia nueva nace tier 0 e inactiva"
            Passed = $initialStateValid
            Status = "tier 0 / inactive"
            ExpectedStatus = "tier 0 / inactive"
            ExpectedMessage = "El doctor activa la fixture para continuar pruebas"
        })

        $publicCodeValid = $createdData.code -match "^[A-Z]{3}-[0-9]{3}$"
        $privateCodeValid = $createdData.privateCode -match "^[ABD-Z]-[0-9]{3}-[0-9ABD-Z]{3}-[0-9][0-9ABD-Z][ABD-Z]-C[0-9]+$"
        $expectedBarbershopFolder = "/barbernow/barbershops/${BarbershopId}_doctor-barberia-$RunId/"
        $contractPassed = $publicCodeValid -and $privateCodeValid
        if (!$script:SkipCloudinary) {
            $profileFolderValid = $BarbershopProfileUrl -and $BarbershopProfileUrl.Contains(
                "${expectedBarbershopFolder}profile/profile_picture/"
            )
            $coverFolderValid = $BarbershopCoverUrl -and $BarbershopCoverUrl.Contains(
                "${expectedBarbershopFolder}profile/cover/"
            )
            $contractPassed = $contractPassed -and $profileFolderValid -and $coverFolderValid
        }
        Write-Host ""
        Write-Host "PRUEBA: Respuesta, codigos y carpetas Cloudinary" -ForegroundColor Cyan
        Write-Host "Public code valido: $publicCodeValid; private code enlazado al id: $privateCodeValid"
        if ($script:SkipCloudinary) {
            Write-Host "Carpetas Cloudinary omitidas en modo seguro."
        } else {
            Write-Host "Profile URL: $BarbershopProfileUrl"
            Write-Host "Cover URL:   $BarbershopCoverUrl"
        }
        Write-Host "RESULTADO: $(if($contractPassed){'APROBADO'}else{'FALLO'})" -ForegroundColor $(if($contractPassed){"Green"}else{"Red"})
        $script:Results.Add([pscustomobject]@{
            Name = "Respuesta y carpetas Cloudinary de barberia"
            Passed = $contractPassed
            Status = if($contractPassed){"valid"}else{"invalid"}
            ExpectedStatus = if ($script:SkipCloudinary) { "codigos correctos; uploads omitidos" } else { "codigos y carpetas correctos" }
            ExpectedMessage = "barbernow/barbershops"
        })

        if ($script:SkipCloudinary) {
            Invoke-BackendTest `
                "Ruta de fotos valida cuota antes de exigir archivo" `
                "POST" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/photos" `
                $null @(400) "ERROR.BARBERSHOP_GALLERY.FILE_REQUIRED" $authBusiness | Out-Null
            Invoke-BackendTest `
                "Ruta de videos rechaza tier gratis antes de upload" `
                "POST" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/videos" `
                $null @(403) "ERROR.SUBSCRIPTION.LIMIT_REACHED" $authBusiness | Out-Null
        } else {
            $galleryImage = New-TestCompressionImage "barber-doctor-gallery-$RunId"
            $galleryImageSourceBytes = (Get-Item -LiteralPath $galleryImage).Length
            $galleryUpload = Invoke-BackendTest "Subir foto a galeria de barberia" "POST" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/photos" @{} @(201) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPLOADED" $authBusiness -MultipartFiles @{
                gallery_file=$galleryImage
            }
            $galleryUrl = $null
            $galleryImageMetrics = $null
            if ($galleryUpload.Status -eq 201 -and $galleryUpload.BodyObj) {
                $galleryUrl = $galleryUpload.BodyObj.result.data.url
                Add-CloudinaryAsset $galleryUrl
                $galleryImageMetrics = Get-RemoteAssetMetrics $galleryUrl
            }
            $galleryFolderValid = $null -ne $galleryUrl -and
                $galleryUrl.Contains("${expectedBarbershopFolder}gallery/pictures/")
            $script:Results.Add([pscustomobject]@{
                Name = "Foto de galeria guardada en carpeta de barberia"
                Passed = $galleryFolderValid
                Status = if($galleryFolderValid){"gallery/pictures"}else{"carpeta inesperada"}
                ExpectedStatus = "${expectedBarbershopFolder}gallery/pictures/"
                ExpectedMessage = "El asset debe incluir id y nombre de la barberia"
            })

            $galleryImageCompressed = $null -ne $galleryImageMetrics -and
                ([string]$galleryImageMetrics.ContentType).StartsWith(
                    "image/",
                    [StringComparison]::OrdinalIgnoreCase
                ) -and
                $galleryImageMetrics.Bytes -gt 0 -and
                $galleryImageMetrics.Bytes -lt $galleryImageSourceBytes
            if ($galleryImageMetrics) {
                Write-Host ("Imagen: {0} bytes de entrada -> {1} bytes servidos ({2})." -f
                    $galleryImageSourceBytes,
                    $galleryImageMetrics.Bytes,
                    $galleryImageMetrics.ContentType)
            }
            $script:Results.Add([pscustomobject]@{
                Name = "Foto de galeria optimizada por Cloudinary"
                Passed = $galleryImageCompressed
                Status = if($galleryImageCompressed){"comprimida"}else{"sin reduccion verificable"}
                ExpectedStatus = "image/* con menos bytes que el JPEG de calidad 100"
                ExpectedMessage = "Transformacion Cloudinary reduce el peso entregado"
            })

            Set-DoctorSubscriptionTier $BusinessUuid 1
            $galleryVideo = New-TestVideo "barber-doctor-gallery-video-$RunId"
            $galleryVideoSourceBytes = (Get-Item -LiteralPath $galleryVideo).Length
            $galleryVideoUpload = Invoke-BackendTest "Subir video corto a galeria de barberia" "POST" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/videos" @{} @(201) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPLOADED" $authBusiness -MultipartFiles @{
                gallery_file=$galleryVideo
            }
            $galleryVideoUrl = $null
            $galleryVideoMetrics = $null
            if ($galleryVideoUpload.Status -eq 201 -and $galleryVideoUpload.BodyObj) {
                $galleryVideoData = $galleryVideoUpload.BodyObj.result.data
                $galleryVideoUrl = $galleryVideoData.url
                Add-CloudinaryAsset $galleryVideoUrl -ResourceType "video"
                $galleryVideoMetrics = Get-RemoteAssetMetrics $galleryVideoUrl
            }
            $galleryVideoFolderValid = $null -ne $galleryVideoUrl -and
                $galleryVideoUrl.Contains("${expectedBarbershopFolder}gallery/video/")
            $galleryVideoCompressed = $null -ne $galleryVideoMetrics -and
                ([string]$galleryVideoMetrics.ContentType).StartsWith(
                    "video/",
                    [StringComparison]::OrdinalIgnoreCase
                ) -and
                $galleryVideoMetrics.Bytes -gt 0 -and
                $galleryVideoMetrics.Bytes -lt $galleryVideoSourceBytes
            if ($galleryVideoMetrics) {
                Write-Host ("Video: {0} bytes de entrada -> {1} bytes servidos ({2})." -f
                    $galleryVideoSourceBytes,
                    $galleryVideoMetrics.Bytes,
                    $galleryVideoMetrics.ContentType)
            }
            $galleryVideoValid = $galleryVideoUpload.Status -eq 201 -and
                $galleryVideoData.mediaType -eq "video" -and
                $galleryVideoFolderValid -and
                $galleryVideoCompressed
            $script:Results.Add([pscustomobject]@{
                Name = "Video corto de galeria optimizado y organizado"
                Passed = $galleryVideoValid
                Status = if($galleryVideoValid){"comprimido en gallery/video"}else{"upload, compresion o carpeta invalida"}
                ExpectedStatus = "video/* con menos bytes que el WebM original"
                ExpectedMessage = "${expectedBarbershopFolder}gallery/video/"
            })

            $galleryImageId = if ($galleryUpload.BodyObj) {
                [int]$galleryUpload.BodyObj.result.data.id
            } else { 0 }
            $galleryVideoId = if ($galleryVideoUpload.BodyObj) {
                [int]$galleryVideoUpload.BodyObj.result.data.id
            } else { 0 }
            Invoke-BackendTest `
                "Rechazar caption invalido de galeria" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryImageId" `
                @{invalid_field="caption"} @(400) "ERROR.BARBERSHOP_GALLERY.INVALID_CAPTION" $authBusiness | Out-Null

            $galleryCaption = "Doctor gallery caption $RunId"
            $captionUpdate = Invoke-BackendTest `
                "Actualizar caption de elemento de galeria" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryImageId" `
                @{gallery_caption=$galleryCaption} @(200) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED" $authBusiness
            $captionUpdateValid = $captionUpdate.Status -eq 200 -and
                $captionUpdate.BodyObj.result.data.id -eq $galleryImageId -and
                $captionUpdate.BodyObj.result.data.caption -eq $galleryCaption
            $script:Results.Add([pscustomobject]@{
                Name = "Caption de galeria actualizado"
                Passed = $captionUpdateValid
                Status = if($captionUpdateValid){"caption guardado"}else{"caption no coincide"}
                ExpectedStatus = "200; caption actualizado en el mismo gallery_id"
                ExpectedMessage = "El archivo y el id deben conservarse"
            })
            $clearGalleryCaption = Invoke-BackendTest `
                "Limpiar caption de foto de galeria" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryImageId" `
                @{gallery_caption=""} @(200) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED" $authBusiness
            $clearGalleryCaptionValid = $clearGalleryCaption.Status -eq 200 -and
                $null -eq $clearGalleryCaption.BodyObj.result.data.caption
            $script:Results.Add([pscustomobject]@{
                Name = "Caption vacio se guarda como null"
                Passed = $clearGalleryCaptionValid
                Status = if($clearGalleryCaptionValid){"caption limpiado"}else{"caption no se limpio"}
                ExpectedStatus = "200; caption=null"
                ExpectedMessage = "Una cadena vacia elimina el caption existente"
            })
            Invoke-BackendTest `
                "Restaurar caption para verificar perfil publico" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryImageId" `
                @{gallery_caption=$galleryCaption} @(200) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED" $authBusiness | Out-Null

            Invoke-BackendTest `
                "Rechazar reemplazo con tipo de medio incorrecto" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryVideoId/photos" `
                @{} @(409) "ERROR.BARBERSHOP_GALLERY.MEDIA_TYPE_MISMATCH" $authBusiness | Out-Null

            $oldGalleryImageUrl = $galleryUrl
            $replacementGalleryImage = New-TestImage "barber-doctor-gallery-replacement-$RunId"
            $replacementGalleryImageResponse = Invoke-BackendTest `
                "Reemplazar foto existente de galeria" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryImageId/photos" `
                @{} @(200) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED" $authBusiness `
                -MultipartFiles @{gallery_file=$replacementGalleryImage}
            $replacementGalleryImageData = if ($replacementGalleryImageResponse.BodyObj) {
                $replacementGalleryImageResponse.BodyObj.result.data
            } else { $null }
            $replacementGalleryImageUrl = $replacementGalleryImageData.url
            if ($replacementGalleryImageUrl) {
                Add-CloudinaryAsset $replacementGalleryImageUrl
            }
            $replacementGalleryImageValid = $replacementGalleryImageResponse.Status -eq 200 -and
                $replacementGalleryImageData.id -eq $galleryImageId -and
                $replacementGalleryImageData.mediaType -eq "photo" -and
                $replacementGalleryImageUrl -ne $oldGalleryImageUrl -and
                $replacementGalleryImageData.cleanupPending -eq $false
            $script:Results.Add([pscustomobject]@{
                Name = "Reemplazar foto conserva id y limpia asset previo"
                Passed = $replacementGalleryImageValid
                Status = if($replacementGalleryImageValid){"foto reemplazada"}else{"reemplazo o limpieza incompleta"}
                ExpectedStatus = "200; mismo id, URL nueva y cleanupPending=false"
                ExpectedMessage = "El asset anterior se elimina despues del commit"
            })

            $oldGalleryVideoUrl = $galleryVideoUrl
            $replacementGalleryVideo = New-TestVideo "barber-doctor-gallery-video-replacement-$RunId"
            $replacementGalleryVideoResponse = Invoke-BackendTest `
                "Reemplazar video existente de galeria" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryVideoId/videos" `
                @{} @(200) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED" $authBusiness `
                -MultipartFiles @{gallery_file=$replacementGalleryVideo}
            $replacementGalleryVideoData = if ($replacementGalleryVideoResponse.BodyObj) {
                $replacementGalleryVideoResponse.BodyObj.result.data
            } else { $null }
            $replacementGalleryVideoUrl = $replacementGalleryVideoData.url
            if ($replacementGalleryVideoUrl) {
                Add-CloudinaryAsset $replacementGalleryVideoUrl -ResourceType "video"
            }
            $replacementGalleryVideoValid = $replacementGalleryVideoResponse.Status -eq 200 -and
                $replacementGalleryVideoData.id -eq $galleryVideoId -and
                $replacementGalleryVideoData.mediaType -eq "video" -and
                $replacementGalleryVideoUrl -ne $oldGalleryVideoUrl -and
                $replacementGalleryVideoData.cleanupPending -eq $false
            $script:Results.Add([pscustomobject]@{
                Name = "Reemplazar video conserva id y limpia asset previo"
                Passed = $replacementGalleryVideoValid
                Status = if($replacementGalleryVideoValid){"video reemplazado"}else{"reemplazo o limpieza incompleta"}
                ExpectedStatus = "200; mismo id, URL nueva y cleanupPending=false"
                ExpectedMessage = "Cloudinary elimina el recurso de tipo video anterior"
            })
        }

        Invoke-BackendTest `
            "Rechazar edicion vacia de barberia" `
            "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId" `
            @{} @(400) "ERROR.BARBERSHOP.INVALID_UPDATE_DATA" $authBusiness | Out-Null
        Invoke-BackendTest `
            "Rechazar id invalido al editar barberia" `
            "PATCH" "$BaseUri/api/private/business/barbershops/0" `
            @{} @(400) "ERROR.BARBERSHOP.INVALID_ID" $authBusiness | Out-Null

        $privateCodeBeforeEdit = Get-DoctorPrivateCode $BarbershopId
        $updatedBarbershopName = "Doctor Barberia Actualizada $RunId"
        $barbershopEdit = Invoke-BackendTest `
            "Admin edita datos basicos de su barberia" `
            "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId" `
            @{
                update_barbershop_data = @{
                    barbershop_name = "  $updatedBarbershopName  "
                    barbershop_phone = "306$($RunId.Substring($RunId.Length - 7))"
                    barbershop_address = "Calle 123 # 45-67"
                    barbershop_description = "Descripcion actualizada $RunId"
                }
            } @(200) "SUCCESS.BARBERSHOP.UPDATED" $authBusiness
        $editedBarbershop = $barbershopEdit.BodyObj.result.barbershop
        $privateCodeAfterEdit = Get-DoctorPrivateCode $BarbershopId
        $barbershopEditValid = $barbershopEdit.Status -eq 200 -and
            $editedBarbershop.name -eq $updatedBarbershopName -and
            $editedBarbershop.phone -eq "306$($RunId.Substring($RunId.Length - 7))" -and
            $editedBarbershop.address -eq "Calle 123 # 45-67" -and
            $editedBarbershop.description -eq "Descripcion actualizada $RunId" -and
            $editedBarbershop.profileUrl -eq $BarbershopProfileUrl -and
            $editedBarbershop.coverUrl -eq $BarbershopCoverUrl -and
            $privateCodeAfterEdit -eq $privateCodeBeforeEdit
        $script:Results.Add([pscustomobject]@{
            Name = "Edicion parcial conserva imagenes y codigos"
            Passed = $barbershopEditValid
            Status = if($barbershopEditValid){"datos actualizados"}else{"respuesta inconsistente"}
            ExpectedStatus = "campos editados; URLs y codigo sin reemplazo se conservan"
            ExpectedMessage = "El nombre actualizado no mueve assets existentes"
        })

        Invoke-BackendTest `
            "Permitir limpiar descripcion de barberia" `
            "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId" `
            @{barbershop_description=$null} @(200) "SUCCESS.BARBERSHOP.UPDATED" $authBusiness | Out-Null

        if (!$script:SkipCloudinary) {
            $oldProfileUrl = $BarbershopProfileUrl
            $oldCoverUrl = $BarbershopCoverUrl
            Add-CloudinaryAsset $oldProfileUrl
            Add-CloudinaryAsset $oldCoverUrl
            $replacementProfile = New-TestImage "barber-doctor-profile-replacement-$RunId"
            $replacementCover = New-TestImage "barber-doctor-cover-replacement-$RunId"
            $replacementResponse = Invoke-BackendTest `
                "Reemplazar perfil y portada de barberia" `
                "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId" `
                @{} @(200) "SUCCESS.BARBERSHOP.UPDATED" $authBusiness `
                -MultipartFiles @{
                    barbershop_profile = $replacementProfile
                    barbershop_cover = $replacementCover
                }
            $replacementData = $replacementResponse.BodyObj.result
            $replacementBarbershop = $replacementData.barbershop
            $replacementFolder = "/barbernow/barbershops/${BarbershopId}_doctor-barberia-actualizada-$RunId/"
            $replacementValid = $replacementResponse.Status -eq 200 -and
                @($replacementData.cleanupPending).Count -eq 0 -and
                $replacementBarbershop.profileUrl -ne $oldProfileUrl -and
                $replacementBarbershop.coverUrl -ne $oldCoverUrl -and
                $replacementBarbershop.profileUrl.Contains(
                    "${replacementFolder}profile/profile_picture/"
                ) -and
                $replacementBarbershop.coverUrl.Contains(
                    "${replacementFolder}profile/cover/"
                )
            $script:Results.Add([pscustomobject]@{
                Name = "Reemplazo de imagenes elimina las anteriores"
                Passed = $replacementValid
                Status = if($replacementValid){"URLs nuevas; limpieza confirmada"}else{"reemplazo o limpieza incompleta"}
                ExpectedStatus = "URLs nuevas bajo el nombre actualizado y cleanupPending vacio"
                ExpectedMessage = "Cloudinary profile/profile_picture y profile/cover"
            })
            if ($replacementResponse.Status -eq 200 -and $replacementBarbershop) {
                $BarbershopProfileUrl = $replacementBarbershop.profileUrl
                $BarbershopCoverUrl = $replacementBarbershop.coverUrl
                Add-CloudinaryAsset $BarbershopProfileUrl
                Add-CloudinaryAsset $BarbershopCoverUrl
            }
        }

        Initialize-DoctorSchedulingData $BarbershopId $BaseUri $authBusiness | Out-Null
        if (!$serviceId) {
            throw "La creación del servicio por API falló; no se puede continuar con reservas."
        }

        $employeeLink = Invoke-BackendTest "Vincular empleado con codigo privado vigente" "POST" "$BaseUri/api/private/employees/linkEmployeeToBarbershop" @{
            barbershop_private_code=$createdData.privateCode
        } @(200) "SUCCESS.BARBERSHOP.JOINED" $authEmployee
        if ($employeeLink.Status -eq 200) {
            $rotatedPrivateCode = Get-DoctorPrivateCode $BarbershopId
            $codeRotated = $rotatedPrivateCode -ne $createdData.privateCode
            $script:Results.Add([pscustomobject]@{
                Name = "Rotacion de codigo privado al vincular"
                Passed = $codeRotated
                Status = if($codeRotated){"rotado"}else{"sin cambio"}
                ExpectedStatus = "codigo nuevo"
                ExpectedMessage = "el codigo anterior deja de servir"
            })
            Invoke-BackendTest "Rechazar codigo privado anterior" "POST" "$BaseUri/api/private/employees/linkEmployeeToBarbershop" @{
                barbershop_private_code=$createdData.privateCode
            } @(404) "ERROR.BARBERSHOP.NOT_FOUND" $authEmployee | Out-Null
        }

        $employeeServicesResponse = Invoke-BackendTest "Servicios disponibles para empleado vinculado" "GET" "$BaseUri/api/private/employees/getBarbershopServices" $null @(200) "SUCCESS.RESERVATIONS.RECOVERED" $authEmployee
        $createdServiceAvailableToEmployee = $employeeServicesResponse.Status -eq 200 -and
            @($employeeServicesResponse.BodyObj.result.barbershop_services | Where-Object { [int]$_.id -eq $serviceId }).Count -eq 1
        $script:Results.Add([pscustomobject]@{
            Name = "Servicio creado aparece en catalogo del empleado"
            Passed = $createdServiceAvailableToEmployee
            Status = if($createdServiceAvailableToEmployee){"servicio encontrado"}else{"servicio ausente"}
            ExpectedStatus = "catalogo contiene id $serviceId"
            ExpectedMessage = "El servicio debe poder asignarse al empleado"
        })
        Invoke-BackendTest "Sincronizar servicio del empleado" "POST" "$BaseUri/api/private/employees/syncEmployeeServices" @{
            service_ids=@($serviceId)
        } @(200) "SUCCESS.EMPLOYEE_SERVICES.SYNCED" $authEmployee | Out-Null
        $businessEmployees = Invoke-BackendTest "Nomina administrativa incluye barbero y servicios" "GET" "$BaseUri/api/private/business/barbershops/$BarbershopId/employees" $null @(200) "SUCCESS.EMPLOYEES.RECOVERED" $authBusiness
        $employeeInRoster = @($businessEmployees.BodyObj.result.employees | Where-Object { $_.user.uuid -eq $EmployeeUuid }).Count -eq 1 -and
            @($businessEmployees.BodyObj.result.employees | Where-Object { $_.user.uuid -eq $EmployeeUuid -and $_.services.id -contains $serviceId }).Count -eq 1
        $script:Results.Add([pscustomobject]@{
            Name = "Nomina de barberia devuelve vinculo y servicios"
            Passed = $employeeInRoster
            Status = if($employeeInRoster){"barbero encontrado"}else{"barbero ausente"}
            ExpectedStatus = "empleado activo con servicios asignados"
            ExpectedMessage = "El roster pertenece a la barberia consultada"
        })
        $onboardingAfterSetup = Invoke-BackendTest "Onboarding luego de vincular y sincronizar" "GET" "$BaseUri/api/private/employees/getOnboardingStatus" $null @(200) "SUCCESS.EMPLOYEE.STATUS_RETRIEVED" $authEmployee

        $employeeId = Get-DoctorEmployeeId $EmployeeUuid $BarbershopId
        Invoke-BackendTest `
            "Admin desvincula empleado sin reservas pendientes" `
            "DELETE" "$BaseUri/api/private/business/barbershops/$BarbershopId/employees/$employeeId" `
            $null @(200) "SUCCESS.EMPLOYEE.REMOVED" $authBusiness | Out-Null
        Invoke-BackendTest `
            "Empleado eliminado deja de acceder a servicios" `
            "GET" "$BaseUri/api/private/employees/getBarbershopServices" `
            $null @(404) "ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE" $authEmployee | Out-Null

        $currentPrivateCode = Get-DoctorPrivateCode $BarbershopId
        Invoke-BackendTest `
            "Empleado puede volver a vincularse tras ser eliminado" `
            "POST" "$BaseUri/api/private/employees/linkEmployeeToBarbershop" `
            @{barbershop_private_code=$currentPrivateCode} @(200) "SUCCESS.BARBERSHOP.JOINED" $authEmployee | Out-Null
        Invoke-BackendTest `
            "Barbero se desvincula por voluntad propia" `
            "DELETE" "$BaseUri/api/private/employees/barbershops/$BarbershopId/me" `
            $null @(200) "SUCCESS.EMPLOYEE.UNLINKED" $authEmployee | Out-Null
        Invoke-BackendTest `
            "Barbero desvinculado deja de acceder a servicios" `
            "GET" "$BaseUri/api/private/employees/getBarbershopServices" `
            $null @(404) "ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE" $authEmployee | Out-Null

        $currentPrivateCode = Get-DoctorPrivateCode $BarbershopId
        Invoke-BackendTest `
            "Barbero puede volver a vincularse tras salir" `
            "POST" "$BaseUri/api/private/employees/linkEmployeeToBarbershop" `
            @{barbershop_private_code=$currentPrivateCode} @(200) "SUCCESS.BARBERSHOP.JOINED" $authEmployee | Out-Null

        Invoke-BackendTest "Unirse a barberia existente" "POST" "$BaseUri/api/private/clients/joinBarbershop" @{
            barbershop_code=$createdData.code
        } @(200) "SUCCESS.BARBERSHOP.JOINED" $authClient | Out-Null
        $barbershopProfileResponse = Invoke-BackendTest "Perfil de barberia existente" "POST" "$BaseUri/api/private/clients/getBarbershopProfile" @{
            barbershop_code=$createdData.code
        } @(200) "SUCCESS.BARBERSHOPS.PROFILE_RECOVERED" $authClient
        $publicService = @($barbershopProfileResponse.BodyObj.result.data.services | Where-Object { [int]$_.id -eq $serviceId }) | Select-Object -First 1
        $publicServiceHasIcon = $barbershopProfileResponse.Status -eq 200 -and
            $null -ne $publicService -and
            $publicService.icon -eq "feather:scissors" -and
            $publicService.duration -eq "00:30:00" -and
            [decimal]$publicService.price -eq [decimal]10000
        $script:Results.Add([pscustomobject]@{
            Name = "Perfil publico expone el icono del servicio creado"
            Passed = $publicServiceHasIcon
            Status = if($publicServiceHasIcon){"icono y datos presentes"}else{"datos del servicio incompletos"}
            ExpectedStatus = "servicio con icon, duration y price"
            ExpectedMessage = "El id, icono, duracion y precio deben coincidir"
        })
        if (!$script:SkipCloudinary) {
            $publicGalleryImage = @(
                $barbershopProfileResponse.BodyObj.result.data.barbershop_info.gallery_media |
                    Where-Object { [int]$_.id -eq $galleryImageId }
            ) | Select-Object -First 1
            $publicGalleryCaptionValid = $null -ne $publicGalleryImage -and
                $publicGalleryImage.caption -eq $galleryCaption -and
                $publicGalleryImage.url -eq $replacementGalleryImageUrl
            $script:Results.Add([pscustomobject]@{
                Name = "Perfil publico expone caption y URL actualizados"
                Passed = $publicGalleryCaptionValid
                Status = if($publicGalleryCaptionValid){"caption y URL visibles"}else{"datos de galeria no actualizados"}
                ExpectedStatus = "gallery_media refleja caption y URL de reemplazo"
                ExpectedMessage = "La salida publica no debe conservar el archivo anterior"
            })

            $deleteGalleryImage = Invoke-BackendTest `
                "Eliminar foto de galeria y asset Cloudinary" `
                "DELETE" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryImageId" `
                $null @(200) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_DELETED" $authBusiness
            $deleteGalleryImageValid = $deleteGalleryImage.Status -eq 200 -and
                $deleteGalleryImage.BodyObj.result.data.deleted -eq $true -and
                $deleteGalleryImage.BodyObj.result.data.cleanupPending -eq $false
            $script:Results.Add([pscustomobject]@{
                Name = "Eliminar foto elimina fila y asset"
                Passed = $deleteGalleryImageValid
                Status = if($deleteGalleryImageValid){"foto eliminada"}else{"eliminacion incompleta"}
                ExpectedStatus = "deleted=true; cleanupPending=false"
                ExpectedMessage = "La fila y el archivo de imagen desaparecen"
            })

            $deleteGalleryVideo = Invoke-BackendTest `
                "Eliminar video de galeria y asset Cloudinary" `
                "DELETE" "$BaseUri/api/private/business/barbershops/$BarbershopId/gallery/$galleryVideoId" `
                $null @(200) "SUCCESS.BARBERSHOP_GALLERY.MEDIA_DELETED" $authBusiness
            $deleteGalleryVideoValid = $deleteGalleryVideo.Status -eq 200 -and
                $deleteGalleryVideo.BodyObj.result.data.deleted -eq $true -and
                $deleteGalleryVideo.BodyObj.result.data.cleanupPending -eq $false
            $script:Results.Add([pscustomobject]@{
                Name = "Eliminar video elimina fila y asset"
                Passed = $deleteGalleryVideoValid
                Status = if($deleteGalleryVideoValid){"video eliminado"}else{"eliminacion incompleta"}
                ExpectedStatus = "deleted=true; cleanupPending=false"
                ExpectedMessage = "La fila y el recurso de tipo video desaparecen"
            })
        }

        $bogotaNow = [TimeZoneInfo]::ConvertTimeFromUtc(
            [DateTime]::UtcNow,
            [TimeZoneInfo]::FindSystemTimeZoneById("SA Pacific Standard Time")
        )
        $reservationDate = $bogotaNow.Date.AddDays(1)
        $reservationTime1 = $reservationDate.AddHours(10).ToString("yyyy-MM-dd HH:mm")
        $reservationTime2 = $reservationDate.AddHours(11).ToString("yyyy-MM-dd HH:mm")
        $reservationTime3 = $reservationDate.AddHours(12).ToString("yyyy-MM-dd HH:mm")
        $reservationTimeConcurrent = $reservationDate.AddHours(14).ToString("yyyy-MM-dd HH:mm")
        $reservationRequest = @{
            reservation_info = @{
                reservation_barbershop = [int]$BarbershopId
                reservation_service = [int]$serviceId
                reservation_employee = [string]$EmployeeUuid
                reservation_datetime = $reservationTime1
            }
        }

        Set-DoctorSubscriptionTier $BusinessUuid 1
        Set-DoctorSubscriptionActive $BusinessUuid $true
        Set-DoctorBarbershopActive $BarbershopId $false
        Invoke-BackendTest `
            "Rechazar reserva en barberia inactiva aunque tenga plan pago" `
            "POST" "$BaseUri/api/private/clients/createReservation" `
            $reservationRequest @(403) "ERROR.BARBERSHOP.NOT_ACTIVE" $authClient | Out-Null

        Set-DoctorBarbershopActive $BarbershopId $true
        Set-DoctorSubscriptionTier $BusinessUuid 0
        Invoke-BackendTest `
            "Rechazar reserva con tier gratis" `
            "POST" "$BaseUri/api/private/clients/createReservation" `
            $reservationRequest @(403) "ERROR.SUBSCRIPTION.PAID_PLAN_REQUIRED" $authClient | Out-Null

        Set-DoctorSubscriptionTier $BusinessUuid 1
        Set-DoctorSubscriptionActive $BusinessUuid $false
        Invoke-BackendTest `
            "Rechazar reserva con suscripcion inactiva" `
            "POST" "$BaseUri/api/private/clients/createReservation" `
            $reservationRequest @(403) "ERROR.SUBSCRIPTION.NOT_ACTIVE" $authClient | Out-Null
        Set-DoctorSubscriptionActive $BusinessUuid $true

        $concurrentReservationRequest = @{
            reservation_info = @{
                reservation_barbershop = [int]$BarbershopId
                reservation_service = [int]$serviceId
                reservation_employee = [string]$EmployeeUuid
                reservation_datetime = $reservationTimeConcurrent
            }
        }
        Invoke-ConcurrentReservationTest `
            "20 reservas simultaneas para el mismo slot" `
            "$BaseUri/api/private/clients/createReservation" `
            $concurrentReservationRequest $authClient 20 | Out-Null

        $reservation1 = Invoke-BackendTest "Crear reserva valida" "POST" "$BaseUri/api/private/clients/createReservation" @{
            reservation_info=@{
                reservation_barbershop=[int]$BarbershopId
                reservation_service=[int]$serviceId
                reservation_employee=[string]$EmployeeUuid
                reservation_datetime=$reservationTime1
            }
        } @(201) "SUCCESS.RESERVATION.CREATED" $authClient
        if ($reservation1.Status -eq 201) {
            $reservationId1 = Get-DoctorReservationId $ClientUuid $BarbershopId
            Invoke-BackendTest "Editar servicio con reservas historicas" "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/services/$serviceId" @{
                price=[decimal]12000
            } @(409) "ERROR.SERVICE.HAS_RESERVATIONS" $authBusiness | Out-Null
            Invoke-BackendTest "Listar reservas del negocio por fecha y estado" "GET" "$BaseUri/api/private/business/barbershops/$BarbershopId/reservations?startDate=$($reservationDate.ToString('yyyy-MM-dd'))&endDate=$($reservationDate.ToString('yyyy-MM-dd'))&status=1&page=1&limit=20" $null @(200) "SUCCESS.RESERVATIONS.RECOVERED" $authBusiness | Out-Null
            Invoke-BackendTest `
                "Bloquear eliminacion con reserva pendiente" `
                "DELETE" "$BaseUri/api/private/business/barbershops/$BarbershopId/employees/$employeeId" `
                $null @(409) "ERROR.EMPLOYEE.PENDING_RESERVATIONS" $authBusiness | Out-Null
            Invoke-BackendTest `
                "Bloquear desvinculacion propia con reserva pendiente" `
                "DELETE" "$BaseUri/api/private/employees/barbershops/$BarbershopId/me" `
                $null @(409) "ERROR.EMPLOYEE.PENDING_RESERVATIONS" $authEmployee | Out-Null
            Invoke-BackendTest "Reprogramar reserva pendiente" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
                reservation_info=@{
                    reservation_id=$reservationId1
                    reservation_datetime=$reservationTime2
                }
            } @(200) "SUCCESS.RESERVATION.UPDATED" $authClient | Out-Null
            Set-DoctorBarbershopActive $BarbershopId $false
            Invoke-BackendTest `
                "Rechazar reprogramacion en barberia inactiva" `
                "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
                    reservation_info = @{
                        reservation_id = $reservationId1
                        reservation_datetime = $reservationTime3
                    }
                } @(403) "ERROR.BARBERSHOP.NOT_ACTIVE" $authClient | Out-Null
            Set-DoctorBarbershopActive $BarbershopId $true

            Set-DoctorSubscriptionTier $BusinessUuid 0
            Invoke-BackendTest `
                "Rechazar reprogramacion con tier gratis" `
                "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
                    reservation_info = @{
                        reservation_id = $reservationId1
                        reservation_datetime = $reservationTime3
                    }
                } @(403) "ERROR.SUBSCRIPTION.PAID_PLAN_REQUIRED" $authClient | Out-Null
            Set-DoctorSubscriptionTier $BusinessUuid 1

            Invoke-BackendTest "Agenda del empleado con reserva" "GET" "$BaseUri/api/private/employees/getEmployeeSchedule?startDate=$($reservationDate.ToString('yyyy-MM-dd'))&endDate=$($reservationDate.ToString('yyyy-MM-dd'))&status=1&page=1&limit=20" $null @(200) "SUCCESS.EMPLOYEE_AGENDA.FETCHED" $authEmployee | Out-Null
            Invoke-BackendTest "Reservas del cliente con cita" "GET" "$BaseUri/api/private/clients/getClientReservations?status_id=1&page=1&limit=20" $null @(200) "SUCCESS.RESERVATIONS.RECOVERED" $authClient | Out-Null
            Invoke-BackendTest "Cancelar reserva reprogramada desde empleado" "DELETE" "$BaseUri/api/private/employees/cancelReservation/$reservationId1" $null @(200) "SUCCESS.RESERVATION.CANCELLED" $authEmployee | Out-Null
            Invoke-BackendTest "No modificar reserva cancelada por empleado" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
                reservation_info=@{
                    reservation_id=$reservationId1
                    reservation_datetime=$reservationTime3
                }
            } @(409) "ERROR.RESERVATION.NOT_MODIFIABLE" $authClient | Out-Null
        }

        $reservation2 = Invoke-BackendTest "Crear segunda reserva para cancelacion de cliente" "POST" "$BaseUri/api/private/clients/createReservation" @{
            reservation_info=@{
                reservation_barbershop=[int]$BarbershopId
                reservation_service=[int]$serviceId
                reservation_employee=[string]$EmployeeUuid
                reservation_datetime=$reservationTime3
            }
        } @(201) "SUCCESS.RESERVATION.CREATED" $authClient
        if ($reservation2.Status -eq 201) {
            $reservationId2 = Get-DoctorReservationId $ClientUuid $BarbershopId
            Set-DoctorSubscriptionActive $BusinessUuid $false
            Invoke-BackendTest "Cancelar reserva pendiente desde cliente" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
                reservation_info=@{
                    reservation_id=$reservationId2
                    reservation_status=3
                }
            } @(200) "SUCCESS.RESERVATION.UPDATED" $authClient | Out-Null
            Set-DoctorSubscriptionActive $BusinessUuid $true
            Invoke-BackendTest "No reprogramar reserva cancelada por cliente" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
                reservation_info=@{
                    reservation_id=$reservationId2
                    reservation_datetime=$reservationTime2
                }
            } @(409) "ERROR.RESERVATION.NOT_MODIFIABLE" $authClient | Out-Null
        }

        $reservationTime4 = $reservationDate.AddHours(13).ToString("yyyy-MM-dd HH:mm")
        $reservation3 = Invoke-BackendTest "Crear reserva para cancelacion del negocio" "POST" "$BaseUri/api/private/clients/createReservation" @{
            reservation_info=@{
                reservation_barbershop=[int]$BarbershopId
                reservation_service=[int]$serviceId
                reservation_employee=[string]$EmployeeUuid
                reservation_datetime=$reservationTime4
            }
        } @(201) "SUCCESS.RESERVATION.CREATED" $authClient
        if ($reservation3.Status -eq 201) {
            $reservationId3 = Get-DoctorReservationId $ClientUuid $BarbershopId
            Invoke-BackendTest "Cancelar reserva pendiente desde BusinessAdmin" "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/reservations/$reservationId3/cancel" $null @(200) "SUCCESS.RESERVATION.CANCELLED" $authBusiness | Out-Null
            Invoke-BackendTest "Reserva cancelada por negocio no se vuelve a cancelar" "PATCH" "$BaseUri/api/private/business/barbershops/$BarbershopId/reservations/$reservationId3/cancel" $null @(409) "ERROR.RESERVATION.NOT_FOUND_OR_NOT_PENDING" $authBusiness | Out-Null
        }
    }

    Cleanup-Cloudinary

    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "RESUMEN FINAL" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
    $passedCount = 0
    foreach ($result in $Results) {
        $statusText = if ($result.Passed) { "APROBADO" } else { "FALLO" }
        $color = if ($result.Passed) { "Green" } else { "Red" }
        if ($result.Passed) { $passedCount++ }
        Write-Host ("{0,-55} {1,-8} HTTP {2}" -f $result.Name, $statusText, $result.Status) -ForegroundColor $color
    }
    Write-Host ""
    Write-Host ("TOTAL: {0}/{1} pruebas aprobadas" -f $passedCount, $Results.Count) -ForegroundColor $(if($passedCount-eq $Results.Count){"Green"}else{"Yellow"})
    $script:DoctorSuitePassed = $passedCount -eq $Results.Count
    Write-Host ""
}

Read-DotEnv (Join-Path $BackendRoot ".env")
Write-Host "Destino de BD configurado: DB_HOST=$($env:DB_HOST); DB_NAME=$($env:DB_NAME)" -ForegroundColor Yellow
$script:SkipCloudinary = $env:BARBERSYNC_DOCTOR_SKIP_CLOUDINARY -eq "1"
if ($script:SkipCloudinary) {
    $env:DOCTOR_SKIP_CLOUDINARY = "1"
    Write-Host "Cloudinary omitido: no se subiran archivos ni se llamara al servicio remoto." -ForegroundColor Yellow
}
$Port = 3000
if ($env:PORT -and [int]::TryParse($env:PORT, [ref]$Port)) { }
$BaseUri = "http://localhost:$Port"
$script:BaseUri = $BaseUri

if ($env:BARBERSYNC_DOCTOR_MODE -eq "automatic") {
    $InteractiveMode = $false
    Write-Host "Modo automatico solicitado por entorno." -ForegroundColor Cyan
} else {
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "BARBER-SYNC BACKEND DOCTOR" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "1. Modo interactivo: muestra cada envio, espera Enter y limpia."
    Write-Host "2. Modo automatico: ejecuta toda la suite sin pausas."
    Write-Host "3. Mostrar cobertura de pruebas."
    Write-Host "4. Salir."

    while ($true) {
        $choice = (Read-Host "Seleccione una opcion").Trim()
        switch ($choice) {
            "1" { $InteractiveMode = $true }
            "2" { $InteractiveMode = $false }
            "3" {
                Write-Host ""
                Write-Host "Cobertura: rutas publicas, auth, servicios, horarios, empleados, reservas y 20 solicitudes concurrentes; uploads Cloudinary de foto/video con carpetas, optimizacion y limpieza. BARBERSYNC_DOCTOR_SKIP_CLOUDINARY=1 omite las operaciones remotas."
                continue
            }
            "4" { exit 0 }
            default { Write-Host "Opcion invalida." -ForegroundColor Red; continue }
        }
        break
    }
}

Set-Location $BackendRoot
try {
    Write-Host ""
    Write-Host "Limpiando residuos de ejecuciones anteriores antes de iniciar..." -ForegroundColor Cyan
    Cleanup-DoctorData
    $started = Start-Backend $BaseUri
    if (!$started -and !(Test-Backend "$BaseUri/")) {
        throw "El backend no responde."
    }
    $OwnServer = $started
    Run-Suite $BaseUri
} catch {
    $script:DoctorSuitePassed = $false
    Write-Host ""
    Write-Host "ERROR DEL DOCTOR: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    if (!$script:CloudinaryCleanupComplete) {
        try {
            Cleanup-Cloudinary
        } catch {
            $script:DoctorSuitePassed = $false
            Write-Host "  ERROR limpiando assets de Cloudinary: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
    try { Cleanup-DoctorData } catch {
        $script:DoctorSuitePassed = $false
        Write-Host "  ERROR limpiando datos temporales: $($_.Exception.Message)" -ForegroundColor Red
    }
    if ($OwnServer -and $script:ServerProcess) {
        Stop-ProcessTree -RootPid $script:ServerProcess.Id
    }
    foreach ($testFile in $TestFiles) {
        Remove-Item $testFile -Force -ErrorAction SilentlyContinue
    }
    Write-Host ""
    Write-Host "Pruebas finalizadas. El resumen queda visible en la consola." -ForegroundColor Cyan
}

if (!$DoctorSuitePassed) { exit 1 }
exit 0
