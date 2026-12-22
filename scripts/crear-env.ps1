# Crea .env a partir de .env.example con claves aleatorias. No toca un .env existente.
param([string]$Carpeta = (Split-Path $PSScriptRoot -Parent))
$ErrorActionPreference = 'Stop'
$destino = Join-Path $Carpeta '.env'
if (Test-Path $destino) { exit 0 }

function New-Clave([int]$Largo) {
    $letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
    $azar = [Security.Cryptography.RandomNumberGenerator]::Create()
    $byte = New-Object byte[] 1
    $clave = ''
    while ($clave.Length -lt $Largo) {
        $azar.GetBytes($byte)
        # Se descartan los valores altos para que todas las letras sean igual de probables.
        if ($byte[0] -lt 4 * $letras.Length) { $clave += $letras[$byte[0] % $letras.Length] }
    }
    $clave
}

$texto = [IO.File]::ReadAllText((Join-Path $Carpeta '.env.example'))
$valores = @{ MYSQL_ROOT_PASSWORD = (New-Clave 24); HCE_ADMIN_PASSWORD = (New-Clave 12); JWT_SECRET = (New-Clave 64) }
foreach ($nombre in $valores.Keys) {
    $texto = [regex]::Replace($texto, "(?m)^$nombre=[^\r\n]*", "$nombre=$($valores[$nombre])")
}
[IO.File]::WriteAllText($destino, $texto, (New-Object Text.UTF8Encoding $false))
