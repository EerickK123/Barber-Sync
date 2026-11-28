@echo off
setlocal
title Barber-Sync Backend Doctor
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$text=[IO.File]::ReadAllText((Resolve-Path '%~f0')); $marker=':__POWERSHELL_DOCTOR__'; $i=$text.LastIndexOf($marker); if($i -lt 0){exit 10}; $script=$text.Substring($i+$marker.Length).TrimStart([char]13,[char]10); $path=Join-Path $env:TEMP 'BarberSyncBackendDoctor.ps1'; [IO.File]::WriteAllText($path,$script,[Text.UTF8Encoding]::new($false)); try { & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $path '%~dp0' } finally { Remove-Item $path -Force -ErrorAction SilentlyContinue }"
exit /b %errorlevel%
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
$TestImages = @()
$ClientAvatarUrl = $null
$OldAvatarUrl = $null
$SecondAvatarUrl = $null
$BarbershopProfileUrl = $null
$BarbershopCoverUrl = $null
$BarbershopId = $null
$CloudinaryAssetIds = New-Object System.Collections.Generic.List[string]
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
$OwnServer = $false
$BaseUri = $null
$CloudinaryCleanupComplete = $false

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
        $pid = $queue.Dequeue()
        if ($pids.Contains($pid)) { continue }
        $pids.Add($pid)
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$pid" -ErrorAction SilentlyContinue |
            ForEach-Object { $queue.Enqueue([int]$_.ProcessId) }
    }
    foreach ($pidToStop in $pids) {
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
    $script:ServerProcess = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/d /c npm run dev" `
        -WorkingDirectory $BackendRoot `
        -WindowStyle Hidden `
        -PassThru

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
    $script:TestImages += $path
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

function Add-CloudinaryAsset {
    param([string]$Url)
    $publicId = Get-CloudinaryPublicId $Url
    if ($publicId -and !$script:CloudinaryAssetIds.Contains($publicId)) {
        $script:CloudinaryAssetIds.Add($publicId)
    }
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
        [hashtable]$MultipartFiles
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
    } elseif ($MultipartFiles) {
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
      const staleAssetUrls = users.map((row) => row.user_avatar).filter(Boolean);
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
        staleAssetUrls.push(
          ...shops.flatMap((row) => [
            row.barbershop_profile_url,
            row.barbershop_cover_url,
          ]).filter(Boolean)
        );

        const cloudinary = require("cloudinary").v2;
        const stalePublicIds = [...new Set(staleAssetUrls.map((url) => {
          const marker = "barbernow/";
          const markerIndex = url.indexOf(marker);
          if (markerIndex < 0) return null;
          const path = url.slice(markerIndex).split("?")[0];
          return path.replace(/\.[^./]+$/, "");
        }).filter(Boolean))];
        if (stalePublicIds.length) {
          if (!process.env.CLOUD_NAME || !process.env.API_KEY || !process.env.API_SECRET) {
            throw new Error("Faltan credenciales Cloudinary para limpiar imagenes de datos de prueba anteriores.");
          }
          cloudinary.config({
            cloud_name: process.env.CLOUD_NAME,
            api_key: process.env.API_KEY,
            api_secret: process.env.API_SECRET,
          });
          for (const publicId of stalePublicIds) {
            let removed = false;
            let lastError;
            for (let attempt = 1; attempt <= 3 && !removed; attempt++) {
              try {
                const result = await cloudinary.uploader.destroy(publicId, {
                  resource_type: "image",
                  invalidate: true,
                });
                if (result.result === "ok" || result.result === "not found") {
                  console.log("STALE_CLOUDINARY_CLEAN " + publicId + " " + result.result);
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
              throw new Error("No se pudo limpiar el asset anterior " + publicId + ": " +
                (lastError ? lastError.message : "unknown error"));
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
    $ids = @($script:CloudinaryAssetIds | Select-Object -Unique)
    if ($ids.Count -eq 0) {
        Write-Host "  No se detectaron assets de Cloudinary creados por esta ejecucion." -ForegroundColor Yellow
        return
    }
    if (!$Env:CLOUD_NAME -or !$Env:API_KEY -or !$Env:API_SECRET) {
        Write-Host "  ERROR: faltan credenciales Cloudinary; no se puede garantizar la limpieza de $($ids.Count) imagen(es)." -ForegroundColor Red
        $script:Results.Add([pscustomobject]@{
            Name = "Limpieza de imagenes Cloudinary"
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
  const ids = JSON.parse(process.env.DOCTOR_CLOUDINARY_IDS || "[]");
  let failed = false;
  for (const id of ids) {
    let removed = false;
    let lastError;
    for (let attempt = 1; attempt <= 3 && !removed; attempt++) {
      try {
        const result = await cloudinary.uploader.destroy(id, {
          resource_type: "image",
          invalidate: true
        });
        if (result.result === "ok" || result.result === "not found") {
          console.log("CLOUDINARY_ASSET_CLEAN " + id + " " + result.result);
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
      console.error("CLOUDINARY_ASSET_FAILED " + id + " " +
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
    $previousIds = $env:DOCTOR_CLOUDINARY_IDS
    $env:DOCTOR_CLOUDINARY_IDS = ConvertTo-Json -InputObject $ids -Compress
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
                Name = "Limpieza de imagenes Cloudinary"
                Passed = $false
                Status = "error $LASTEXITCODE"
                ExpectedStatus = "eliminadas"
                ExpectedMessage = "Cloudinary"
            })
        } else {
            $script:Results.Add([pscustomobject]@{
                Name = "Limpieza de imagenes Cloudinary"
                Passed = $true
                Status = "eliminadas"
                ExpectedStatus = "eliminadas"
                ExpectedMessage = "Cloudinary"
            })
        }
    } finally {
        if ($null -eq $previousIds) {
            Remove-Item Env:DOCTOR_CLOUDINARY_IDS -ErrorAction SilentlyContinue
        } else {
            $env:DOCTOR_CLOUDINARY_IDS = $previousIds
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

    $clientImage = New-TestImage "barber-doctor-client-$RunId"
    $registrationJson = @{
        user_name="Doctor"
        user_lastname="Cliente"
        user_email=$ClientEmail
        user_password=$ClientPassword
        user_phone="300$($RunId.Substring($RunId.Length - 7))"
    }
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

    Invoke-BackendTest "Login de cliente con password incorrecta" "POST" "$BaseUri/api/public/auth/login" @{
        email=$ClientEmail
        password="Incorrecta!123"
    } @(401) "ERROR.AUTH.INVALID_CREDENTIALS" @{"x-app-origin"="x-client-app"} | Out-Null

    Invoke-BackendTest "Refresh invalido" "POST" "$BaseUri/api/public/session/refresh" @{
        refresh_token="token-inexistente"
    } @(401) "ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN" @{"x-app-origin"="x-client-app"} | Out-Null

    $refreshResponse = Invoke-BackendTest "Refresh valido" "POST" "$BaseUri/api/public/session/refresh" @{
        refresh_token=$ClientRefresh
    } @(200) "SUCCESS.SESSION.REFRESHED" @{"x-app-origin"="x-client-app"}
    if ($refreshResponse.Status -eq 200) {
        $script:ClientToken = $refreshResponse.BodyObj.result.tokens.access_token
    }

    Invoke-BackendTest "Reutilizacion del refresh rotado" "POST" "$BaseUri/api/public/session/refresh" @{
        refresh_token=$ClientRefresh
    } @(401) "ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN" @{"x-app-origin"="x-client-app"} | Out-Null

    $authClient = @{"Authorization"="Bearer $ClientToken"; "x-app-origin"="x-client-app"}
    Invoke-BackendTest "Perfil de cliente" "GET" "$BaseUri/api/private/clients/getClientProfile" $null @(200) "SUCCESS.CLIENT.PROFILE_RECOVERED" $authClient | Out-Null

    $profileImage1 = New-TestImage "barber-doctor-avatar1-$RunId"
    $profileData1 = @{ "update-profile" = @{ profile_info = @{ name = "DoctorActualizado"; phone = "3001234567" } } }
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
    Invoke-BackendTest "Actualizar reserva inexistente" "PATCH" "$BaseUri/api/private/clients/updateReservation" @{
        reservation_info=@{ reservation_id=999999; reservation_status=4 }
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
        admin_phone_alt="3027654321"
    }
    $businessAdminRegister = Invoke-BackendTest "Registro de admin de negocio" "POST" "$BaseUri/api/public/business/register" $businessRegistration @(201) "SUCCESS.ADMIN.CREATED" @{"x-app-origin"="x-business-app"}
    if ($businessAdminRegister.Status -eq 201 -and $businessAdminRegister.BodyObj) {
        $script:BusinessToken = $businessAdminRegister.BodyObj.result.tokens.access_token
        $script:BusinessUuid = Get-JwtUuid $BusinessToken
    }

    Invoke-BackendTest "Registro doble de admin de negocio" "POST" "$BaseUri/api/public/business/register" $businessRegistration @(400) "ERROR.CREATE_USER.EMAIL_ALREADY_EXISTS" @{"x-app-origin"="x-business-app"} | Out-Null

    $authBusiness = @{
        "Authorization" = "Bearer $BusinessToken"
        "x-app-origin" = "x-business-app"
    }
    Invoke-BackendTest "Cliente sin permiso para crear barberia" "POST" "$BaseUri/api/private/business/createBarbershop" @{
        barbershop_name="No autorizado"
        barbershop_phone="3001234567"
        barbershop_address="Direccion de prueba"
    } @(403) "ERROR.AUTH.ROLE_NOT_AUTHORIZED" @{
        "Authorization" = "Bearer $ClientToken"
        "x-app-origin" = "x-business-app"
    } | Out-Null

    $barbershopUri = "$BaseUri/api/private/business/createBarbershop"
    $invalidBarbershopData = @{
        barbershop_name="A"
        barbershop_phone="12"
        barbershop_address=""
    }
    Invoke-BackendTest "Crear barberia con datos invalidos" "POST" $barbershopUri $invalidBarbershopData @(400) "ERROR.BARBERSHOP.INVALID_CREATE_DATA" $authBusiness | Out-Null

    $invalidImagePath = Join-Path $env:TEMP "barber-doctor-invalid-$RunId.txt"
    [IO.File]::WriteAllText($invalidImagePath, "este archivo no es una imagen")
    $script:TestImages += $invalidImagePath
    $validBarbershopData = @{
        barbershop_name="Doctor Barberia $RunId"
        barbershop_phone="303$($RunId.Substring($RunId.Length - 7))"
        barbershop_address="Calle Doctor 123"
        barbershop_description="Barberia temporal creada por el backend doctor"
    }
    Invoke-BackendTest "Rechazar archivo que no es imagen" "POST" $barbershopUri $validBarbershopData @(400) "ERROR.MULTER.INVALID_FILE" $authBusiness -MultipartFiles @{
        barbershop_cover=$invalidImagePath
    } | Out-Null

    $barbershopProfileImage = New-TestImage "barber-doctor-barbershop-profile-$RunId"
    $barbershopCoverImage = New-TestImage "barber-doctor-barbershop-cover-$RunId"
    $createdBarbershop = Invoke-BackendTest "Crear barberia con perfil y portada" "POST" $barbershopUri $validBarbershopData @(201) "SUCCESS.BARBERSHOP.CREATED" $authBusiness -MultipartFiles @{
        barbershop_profile=$barbershopProfileImage
        barbershop_cover=$barbershopCoverImage
    }

    if ($createdBarbershop.Status -eq 201 -and $createdBarbershop.BodyObj) {
        $createdData = $createdBarbershop.BodyObj.result.barbershop
        $script:BarbershopId = $createdData.id
        $script:BarbershopProfileUrl = $createdData.profileUrl
        $script:BarbershopCoverUrl = $createdData.coverUrl
        Add-CloudinaryAsset $BarbershopProfileUrl
        Add-CloudinaryAsset $BarbershopCoverUrl

        $publicCodeValid = $createdData.code -match "^[A-Z]{3}-[0-9]{3}$"
        $privateCodeValid = $createdData.privateCode -match "^[ABD-Z]-[0-9]{3}-[0-9ABD-Z]{3}-[0-9][0-9ABD-Z][ABD-Z]-C[0-9]+$"
        $profileFolderValid = $BarbershopProfileUrl -match "/barbernow/barbershops/profiles/"
        $coverFolderValid = $BarbershopCoverUrl -match "/barbernow/barbershops/covers/"
        $contractPassed = $publicCodeValid -and $privateCodeValid -and $profileFolderValid -and $coverFolderValid
        Write-Host ""
        Write-Host "PRUEBA: Respuesta, codigos y carpetas Cloudinary" -ForegroundColor Cyan
        Write-Host "Public code valido: $publicCodeValid; private code enlazado al id: $privateCodeValid"
        Write-Host "Profile URL: $BarbershopProfileUrl"
        Write-Host "Cover URL:   $BarbershopCoverUrl"
        Write-Host "RESULTADO: $(if($contractPassed){'APROBADO'}else{'FALLO'})" -ForegroundColor $(if($contractPassed){"Green"}else{"Red"})
        $script:Results.Add([pscustomobject]@{
            Name = "Respuesta y carpetas Cloudinary de barberia"
            Passed = $contractPassed
            Status = if($contractPassed){"valid"}else{"invalid"}
            ExpectedStatus = "codigos y carpetas correctos"
            ExpectedMessage = "barbernow/barbershops"
        })
    }

    Cleanup-Cloudinary
    $script:CloudinaryCleanupComplete = $true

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
    Write-Host ""
}

Read-DotEnv (Join-Path $BackendRoot ".env")
$Port = 3000
if ($env:PORT -and [int]::TryParse($env:PORT, [ref]$Port)) { }
$BaseUri = "http://localhost:$Port"
$script:BaseUri = $BaseUri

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
            Write-Host "Cobertura: salud, auth, refresh, clientes, reservas, perfiles, Cloudinary, barberias, push, empleados, agenda y cancelacion."
            continue
        }
        "4" { exit 0 }
        default { Write-Host "Opcion invalida." -ForegroundColor Red; continue }
    }
    break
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
    Write-Host ""
    Write-Host "ERROR DEL DOCTOR: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    if (!$script:CloudinaryCleanupComplete) {
        try {
            Cleanup-Cloudinary
            $script:CloudinaryCleanupComplete = $true
        } catch {
            Write-Host "  ERROR limpiando assets de Cloudinary: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
    try { Cleanup-DoctorData } catch {
        Write-Host "  ERROR limpiando datos temporales: $($_.Exception.Message)" -ForegroundColor Red
    }
    if ($OwnServer -and $script:ServerProcess) {
        Stop-ProcessTree -RootPid $script:ServerProcess.Id
    }
    foreach ($image in $TestImages) {
        Remove-Item $image -Force -ErrorAction SilentlyContinue
    }
    Write-Host ""
    Read-Host "Presione Enter para cerrar"
}
