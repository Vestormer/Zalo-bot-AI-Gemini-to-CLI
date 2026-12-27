param([ValidateSet("install", "uninstall")][string]$Mode = "install")

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
if (-not ("ZbGuiDpi" -as [type])) {
  Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public static class ZbGuiDpi {
  [DllImport("user32.dll")]
  public static extern bool SetProcessDPIAware();
}
"@
}
[void][ZbGuiDpi]::SetProcessDPIAware()
[System.Windows.Forms.Application]::EnableVisualStyles()

function U([string]$s) {
  return [regex]::Replace($s, '\\u([0-9a-fA-F]{4})', { param($m) [char][int]('0x' + $m.Groups[1].Value) })
}

$RootDir = Split-Path -Parent $PSScriptRoot
$DefaultTarget = Join-Path $env:LOCALAPPDATA "AntigravityCLIControl"
$BgFile = Join-Path $RootDir "assets\Background.png"
$IconFile = Join-Path $RootDir "assets\iconzalobot.ico"
$CoreFiles = @("app\server.js", "app\core\apiRouter.js", "app\public\main.js")
$ExtFiles = @("extension\background.js", "extension\extension\background.js")

$form = New-Object System.Windows.Forms.Form
$form.Text = U "Zalo Bot AI \u2014 C\u00e0i \u0111\u1eb7t cho Antigravity CLI Control"
$form.ClientSize = New-Object System.Drawing.Size(640, 520)
$form.StartPosition = "CenterScreen"
$form.FormBorderStyle = "FixedDialog"
$form.MaximizeBox = $false
$form.BackColor = [System.Drawing.Color]::FromArgb(244, 248, 252)
$form.Font = New-Object System.Drawing.Font("Segoe UI", 9.5)

$appIcon = $null
if (Test-Path -LiteralPath $IconFile) {
  try {
    $appIcon = New-Object System.Drawing.Icon($IconFile)
    $form.Icon = $appIcon; $form.ShowIcon = $true
  } catch {}
}

$banner = New-Object System.Windows.Forms.PictureBox
$banner.Location = New-Object System.Drawing.Point(0, 0); $banner.Size = New-Object System.Drawing.Size(640, 196)
$banner.SizeMode = "Zoom"; $banner.BackColor = [System.Drawing.Color]::FromArgb(243, 247, 251)
if (Test-Path -LiteralPath $BgFile) {
  $bytes = [System.IO.File]::ReadAllBytes($BgFile)
  $ms = New-Object System.IO.MemoryStream(, $bytes)
  $banner.Image = [System.Drawing.Image]::FromStream($ms)
}
$form.Controls.Add($banner)

$lblTarget = New-Object System.Windows.Forms.Label
$lblTarget.Location = New-Object System.Drawing.Point(18, 208); $lblTarget.Size = New-Object System.Drawing.Size(604, 20)
$lblTarget.Font = New-Object System.Drawing.Font("Segoe UI", 9.5, [System.Drawing.FontStyle]::Bold)
$lblTarget.ForeColor = [System.Drawing.Color]::FromArgb(15, 23, 42)
$lblTarget.Text = U "Th\u01b0 m\u1ee5c c\u00e0i \u0111\u1eb7t Antigravity CLI Control:"
$form.Controls.Add($lblTarget)

$txtPath = New-Object System.Windows.Forms.TextBox
$txtPath.Location = New-Object System.Drawing.Point(18, 232); $txtPath.Size = New-Object System.Drawing.Size(428, 26)
$txtPath.Text = $DefaultTarget
$form.Controls.Add($txtPath)

$btnBrowse = New-Object System.Windows.Forms.Button
$btnBrowse.Location = New-Object System.Drawing.Point(452, 230); $btnBrowse.Size = New-Object System.Drawing.Size(96, 28)
$btnBrowse.Text = U "Ch\u1ecdn..."
$form.Controls.Add($btnBrowse)

$btnDefault = New-Object System.Windows.Forms.Button
$btnDefault.Location = New-Object System.Drawing.Point(554, 230); $btnDefault.Size = New-Object System.Drawing.Size(68, 28)
$btnDefault.Text = U "M\u1eb7c \u0111\u1ecbnh"
$form.Controls.Add($btnDefault)

$lblStatus = New-Object System.Windows.Forms.Label
$lblStatus.Location = New-Object System.Drawing.Point(18, 264); $lblStatus.Size = New-Object System.Drawing.Size(604, 40)
$lblStatus.ForeColor = [System.Drawing.Color]::FromArgb(51, 65, 85)
$form.Controls.Add($lblStatus)

$chkKeep = New-Object System.Windows.Forms.CheckBox
$chkKeep.Location = New-Object System.Drawing.Point(18, 308); $chkKeep.Size = New-Object System.Drawing.Size(420, 22); $chkKeep.Checked = $true
$chkKeep.Text = U "Gi\u1eef l\u1ea1i c\u1ea5u h\u00ecnh (app\\data\\zalobot.json) khi g\u1ee1 c\u00e0i \u0111\u1eb7t"
$form.Controls.Add($chkKeep)

$btnInstall = New-Object System.Windows.Forms.Button
$btnInstall.Location = New-Object System.Drawing.Point(18, 338); $btnInstall.Size = New-Object System.Drawing.Size(190, 36)
$btnInstall.FlatStyle = "Flat"; $btnInstall.FlatAppearance.BorderSize = 0
$btnInstall.BackColor = [System.Drawing.Color]::FromArgb(2, 132, 199); $btnInstall.ForeColor = [System.Drawing.Color]::White
$btnInstall.Font = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)
$btnInstall.Text = U "C\u00e0i \u0111\u1eb7t ngay"
$form.Controls.Add($btnInstall)

$btnUninstall = New-Object System.Windows.Forms.Button
$btnUninstall.Location = New-Object System.Drawing.Point(218, 338); $btnUninstall.Size = New-Object System.Drawing.Size(160, 36)
$btnUninstall.FlatStyle = "Flat"; $btnUninstall.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(220, 38, 38)
$btnUninstall.BackColor = $(if ($Mode -eq "uninstall") { [System.Drawing.Color]::FromArgb(220, 38, 38) } else { [System.Drawing.Color]::White })
$btnUninstall.ForeColor = $(if ($Mode -eq "uninstall") { [System.Drawing.Color]::White } else { [System.Drawing.Color]::FromArgb(185, 28, 28) })
$btnUninstall.Font = New-Object System.Drawing.Font("Segoe UI", 9.5, [System.Drawing.FontStyle]::Bold)
$btnUninstall.Text = U "G\u1ee1 c\u00e0i \u0111\u1eb7t"
$form.Controls.Add($btnUninstall)

$btnClose = New-Object System.Windows.Forms.Button
$btnClose.Location = New-Object System.Drawing.Point(522, 338)
$btnClose.Size = New-Object System.Drawing.Size(100, 36)
$btnClose.Text = U "\u0110\u00f3ng"
$form.Controls.Add($btnClose)

$txtLog = New-Object System.Windows.Forms.TextBox
$txtLog.Location = New-Object System.Drawing.Point(18, 386)
$txtLog.Size = New-Object System.Drawing.Size(604, 116)
$txtLog.Multiline = $true
$txtLog.ReadOnly = $true
$txtLog.ScrollBars = "Vertical"
$txtLog.BackColor = [System.Drawing.Color]::FromArgb(15, 23, 42)
$txtLog.ForeColor = [System.Drawing.Color]::FromArgb(226, 232, 240)
$txtLog.Font = New-Object System.Drawing.Font("Consolas", 9)
$txtLog.Text = U "S\u1eb5n s\u00e0ng. B\u1ea5m 'C\u00e0i \u0111\u1eb7t ngay' \u0111\u1ec3 t\u1ef1 \u0111\u1ed9ng c\u00e0i v\u00e0o th\u01b0 m\u1ee5c \u0111\u00e3 ch\u1ecdn."
$form.Controls.Add($txtLog)

$script:CoreValid = $false
function Update-TargetStatus {
  $dir = $txtPath.Text.Trim().Trim('"')
  if (-not $dir -or -not (Test-Path -LiteralPath $dir)) {
    $script:CoreValid = $false
    $lblStatus.ForeColor = [System.Drawing.Color]::FromArgb(185, 28, 28)
    $lblStatus.Text = U "Kh\u00f4ng t\u00ecm th\u1ea5y th\u01b0 m\u1ee5c. H\u00e3y b\u1ea5m 'Ch\u1ecdn...' \u0111\u1ec3 ch\u1ecdn th\u01b0 m\u1ee5c Antigravity CLI Control."
    $btnInstall.Enabled = $false; $btnUninstall.Enabled = $false; return
  }
  $missing = @($CoreFiles | Where-Object { -not (Test-Path -LiteralPath (Join-Path $dir $_)) })
  if ($missing.Count -gt 0) {
    $script:CoreValid = $false
    $lblStatus.ForeColor = [System.Drawing.Color]::FromArgb(185, 28, 28)
    $lblStatus.Text = (U "Ch\u01b0a \u0111\u00fang th\u01b0 m\u1ee5c Antigravity CLI Control (thi\u1ebfu: ") + ($missing -join ", ") + ")"
    $btnInstall.Enabled = $false; $btnUninstall.Enabled = $false; return
  }
  $script:CoreValid = $true
  $extHit = @($ExtFiles | Where-Object { Test-Path -LiteralPath (Join-Path $dir $_) })
  $installed = Test-Path -LiteralPath (Join-Path $dir "app\features\zalobot\zaloModule.js")
  $extTxt = if ($extHit.Count -gt 0) { (U "Extension: \u0110\u00e3 t\u00ecm th\u1ea5y (") + ($extHit -join ", ") + ")" } else { U "Extension: Kh\u00f4ng th\u1ea5y (v\u1eabn c\u00e0i \u0111\u01b0\u1ee3c Backend + UI)" }
  $stTxt = if ($installed) { U "Tr\u1ea1ng th\u00e1i: \u0110\u00e3 c\u00e0i Zalo Bot" } else { U "Tr\u1ea1ng th\u00e1i: Ch\u01b0a c\u00e0i" }
  $lblStatus.ForeColor = [System.Drawing.Color]::FromArgb(4, 120, 87)
  $lblStatus.Text = (U "Core App: H\u1ee3p l\u1ec7  |  ") + $stTxt + "`r`n" + $extTxt
  $btnInstall.Enabled = $true; $btnUninstall.Enabled = $true
}

function Invoke-NodeAction([string]$ScriptName, [string[]]$ExtraArgs) {
  $dir = $txtPath.Text.Trim().Trim('"')
  $btnInstall.Enabled = $false; $btnUninstall.Enabled = $false; $btnBrowse.Enabled = $false
  $txtLog.Text = U "\u0110ang x\u1eed l\u00fd..."
  $form.Refresh()
  try {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = "node"
    $scriptPath = Join-Path $RootDir ("scripts\" + $ScriptName)
    $argList = @("`"$scriptPath`"", "--target", "`"$dir`"") + $ExtraArgs
    $psi.Arguments = ($argList -join " ")
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
    $p = [System.Diagnostics.Process]::Start($psi)
    $out = $p.StandardOutput.ReadToEnd()
    $err = $p.StandardError.ReadToEnd()
    $p.WaitForExit()
    $txtLog.Text = (($out + "`n" + $err).Trim() -replace "\r?\n", "`r`n")
    if ($p.ExitCode -eq 0) {
      $msg = if ($ScriptName -eq "install.mjs") {
        $running = $false; try { $running = @(Get-NetTCPConnection -LocalPort 50101 -State Listen -ErrorAction SilentlyContinue).Count -gt 0 } catch {}
        $warn = if ($running) { "`r`n`r`n" + (U "L\u01afU \u00dd: Antigravity CLI Control \u0111ang ch\u1ea1y phi\u00ean b\u1ea3n c\u0169 tr\u00ean c\u1ed5ng 50101 \u2014 PH\u1ea2I \u0111\u00f3ng h\u1eb3n (Quit \u1edf khay h\u1ec7 th\u1ed1ng) r\u1ed3i m\u1edf l\u1ea1i \u0111\u1ec3 n\u1ea1p API Zalo Bot, tr\u00e1nh l\u1ed7i Not found.") } else { "" }
        (U "C\u00e0i \u0111\u1eb7t th\u00e0nh c\u00f4ng!") + "`r`n`r`n" + (U "H\u00e3y kh\u1edfi \u0111\u1ed9ng l\u1ea1i Antigravity CLI Control v\u00e0 b\u1ea5m Reload Extension trong opera://extensions (ho\u1eb7c chrome://extensions).") + $warn
      } else {
        U "\u0110\u00e3 g\u1ee1 s\u1ea1ch Zalo Bot kh\u1ecfi Antigravity CLI Control!"
      }
      [System.Windows.Forms.MessageBox]::Show($form, $msg, "Zalo Bot AI", "OK", "Information") | Out-Null
    } else {
      [System.Windows.Forms.MessageBox]::Show($form, (U "Thao t\u00e1c th\u1ea5t b\u1ea1i (m\u00e3 ") + $p.ExitCode + (U "). Xem chi ti\u1ebft trong khung nh\u1eadt k\u00fd."), "Zalo Bot AI", "OK", "Error") | Out-Null
    }
  } catch {
    $txtLog.Text = $_.Exception.Message
    [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, "Zalo Bot AI", "OK", "Error") | Out-Null
  } finally {
    $btnBrowse.Enabled = $true
    Update-TargetStatus
  }
}

$txtPath.Add_TextChanged({ Update-TargetStatus })
$btnDefault.Add_Click({ $txtPath.Text = $DefaultTarget })
$btnBrowse.Add_Click({
  $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
  $dlg.Description = U "Ch\u1ecdn th\u01b0 m\u1ee5c ch\u1ee9a Antigravity CLI Control (c\u00f3 th\u01b0 m\u1ee5c app)"
  if (Test-Path -LiteralPath $txtPath.Text) { $dlg.SelectedPath = $txtPath.Text }
  if ($dlg.ShowDialog($form) -eq [System.Windows.Forms.DialogResult]::OK) { $txtPath.Text = $dlg.SelectedPath }
  $dlg.Dispose()
})
$btnInstall.Add_Click({ Invoke-NodeAction "install.mjs" @("--yes") })
$btnUninstall.Add_Click({
  $flag = if ($chkKeep.Checked) { "--keep-data" } else { "--delete-data" }
  Invoke-NodeAction "uninstall.mjs" @($flag)
})
$btnClose.Add_Click({ $form.Close() })
$form.AcceptButton = $(if ($Mode -eq "uninstall") { $btnUninstall } else { $btnInstall })

Update-TargetStatus
[void]$form.ShowDialog()
if ($banner.Image) { $banner.Image.Dispose() }
if ($appIcon) { $appIcon.Dispose() }
$form.Dispose()
