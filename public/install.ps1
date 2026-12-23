# Sets up CreativeFarmPedia on Windows with one command in PowerShell:
#
#   irm https://imagine-art.github.io/AnimationReelFarm/install.ps1 | iex
#
# It downloads the app and its own copy of Node.js into one folder and checks both. Then local/setup.mjs in the app puts
# a shortcut on the desktop and in the Start menu, starts the app, opens it and downloads the free writer. It needs no
# administrator. To take everything away again:  & "$env:LOCALAPPDATA\CreativeFarmPedia\remove.cmd"

function Install-CreativeFarmPedia {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue' # the progress bar of Windows PowerShell makes a download many times slower
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072 # TLS 1.2

  $version = 'v22.24.0'
  $release = if ($env:CREATIVEFARMPEDIA_FROM) { $env:CREATIVEFARMPEDIA_FROM } else { 'https://github.com/imagine-art/AnimationReelFarm/releases/latest/download' }
  $file = 'AnimationReelFarm-local.tar.gz'
  $place = if ($env:CREATIVEFARMPEDIA_HOME) { $env:CREATIVEFARMPEDIA_HOME } else { Join-Path $env:LOCALAPPDATA 'CreativeFarmPedia' }
  $sums = @{
    'win-x64'   = '4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366'
    'win-arm64' = '05f458a6f16a9f035b1ee8e007416892b081fc3e3ce89f8f60feba99a8efae61'
  }
  $system = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'win-arm64' } else { 'win-x64' }
  $tar = Join-Path $env:SystemRoot 'System32\tar.exe'
  if (-not (Test-Path $tar)) { throw 'This needs Windows 10 or newer.' }

  function Get-Checked($url, $to, $want) {
    Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $to
    # Get-FileHash is missing when Windows PowerShell was started from PowerShell 7, so this does it without.
    $sha = [Security.Cryptography.SHA256]::Create()
    $stream = [IO.File]::OpenRead($to)
    try { $sum = [BitConverter]::ToString($sha.ComputeHash($stream)) -replace '-', '' } finally { $stream.Dispose(); $sha.Dispose() }
    if ($sum -ne $want) { throw "The download of $url was damaged. Run the command again." }
  }
  function Expand($archive, $to, $only) {
    & $tar -xf $archive -C $to $only
    if ($LASTEXITCODE) { throw "Could not open $archive" }
  }

  Write-Host "`n  CreativeFarmPedia`n"
  $new = Join-Path $place 'app.new'
  $app = Join-Path $place 'app'
  $node = Join-Path $place "node\$version\node.exe"
  if (Test-Path $new) { Remove-Item -Recurse -Force $new }
  New-Item -ItemType Directory -Force $new | Out-Null

  if (-not (Test-Path $node)) {
    Write-Host '  Getting Node.js, which runs the app'
    $name = "node-$version-$system"
    $zip = Join-Path $new 'node.zip'
    Get-Checked "https://nodejs.org/dist/$version/$name.zip" $zip $sums[$system]
    Expand $zip $new "$name/node.exe"
    New-Item -ItemType Directory -Force (Split-Path $node) | Out-Null
    Move-Item (Join-Path $new "$name\node.exe") $node
  }

  Write-Host '  Getting the app'
  $list = Join-Path $new 'SHA256SUMS'
  Invoke-WebRequest -UseBasicParsing -Uri "$release/SHA256SUMS" -OutFile $list
  $line = Get-Content $list | Where-Object { $_ -match "\s\*?$([regex]::Escape($file))$" } | Select-Object -First 1
  if (-not $line) { throw 'The list of checksums has no line for the app.' }
  $archive = Join-Path $new $file
  Get-Checked "$release/$file" $archive ($line -split '\s')[0]
  Expand $archive $new 'AnimationReelFarm'

  # An older version can still be running.
  $open = Join-Path $app 'local\open.mjs'
  if (Test-Path $open) { & $node $open --stop }
  if (Test-Path $app) { Remove-Item -Recurse -Force $app }
  Move-Item (Join-Path $new 'AnimationReelFarm') $app
  Remove-Item -Recurse -Force $new
  $setup = Join-Path $app 'local\setup.mjs'
  $remove = "@`"%~dp0node\$version\node.exe`" `"%~dp0app\local\setup.mjs`" --remove && cd /d `"%TEMP%`" && rd /s /q `"%~dp0.`""
  Set-Content -Encoding ascii -Path (Join-Path $place 'remove.cmd') -Value $remove
  $more = if ($env:CREATIVEFARMPEDIA_OPTIONS) { $env:CREATIVEFARMPEDIA_OPTIONS -split ' ' } else { @() }
  & $node $setup @more
}

Install-CreativeFarmPedia
