$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
New-Item -ItemType Directory -Force -Path Runtime,Build | Out-Null
$env:PYINSTALLER_CONFIG_DIR=Join-Path $PSScriptRoot 'Build\installer'
& .\.venv\Scripts\python.exe -m PyInstaller --noconfirm --onedir --console --log-level WARN --name OctopusCore --icon (Join-Path $PSScriptRoot "app\web\assets\octo.ico") --specpath Build --workpath Build\temp --distpath Build\dist app\server.py
if($LASTEXITCODE){throw 'Core build failed'}
Copy-Item -Path 'Build\dist\OctopusCore\*' -Destination Runtime -Recurse -Force
# Some Python distributions require an auxiliary public CA distrust list.
$sslData=& .\.venv\Scripts\python.exe -c "import ssl,pathlib; print(pathlib.Path(ssl.__file__).with_name('codex-rejected-cas.pem'))"
if(Test-Path -LiteralPath $sslData){
 if((Get-Content -Raw -LiteralPath $sslData) -notmatch '\A-----BEGIN TRUSTED CERTIFICATE-----[\sA-Za-z0-9+/=]+-----END TRUSTED CERTIFICATE-----\s*\z'){throw 'Unexpected SSL resource'}
 Copy-Item -LiteralPath $sslData -Destination Runtime/_internal
}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /codepage:65001 /reference:System.Windows.Forms.dll /win32icon:app\web\assets\octo.ico /out:科研八爪鱼.exe app\Window.cs
if($LASTEXITCODE){throw 'Launcher build failed'}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /codepage:65001 /reference:System.Windows.Forms.dll /reference:System.IO.Compression.dll /reference:System.IO.Compression.FileSystem.dll /out:Runtime\Install.exe app\Install.cs
if($LASTEXITCODE){throw 'Updater build failed'}
Get-Item '.\科研八爪鱼.exe','.\Runtime\OctopusCore.exe' | Select-Object Name,Length