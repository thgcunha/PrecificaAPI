param(
  [string]$Destino = 'backups',
  [string]$ComposeFile,
  [string]$EnvFile
)

$precificaDocker = (Get-Command docker -ErrorAction Stop).Source
$precificaCompose = @('compose')
if ($ComposeFile) { $precificaCompose += @('-f', $ComposeFile) }
if ($EnvFile) { $precificaCompose += @('--env-file', $EnvFile) }
$precificaDiretorio = New-Item -ItemType Directory -Path $Destino -Force
$precificaNome = 'precifica-' + [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 6) + '.dump'
$precificaFinal = Join-Path $precificaDiretorio.FullName $precificaNome
$precificaTemp = "$precificaFinal.parcial"
$precificaNoContainer = '/tmp/' + $precificaNome
try {
  $precificaComando = 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-acl -f ' + $precificaNoContainer
  & $precificaDocker @precificaCompose exec -T postgres sh -c $precificaComando
  if ($LASTEXITCODE -ne 0) { throw 'O pg_dump falhou.' }
  & $precificaDocker @precificaCompose exec -T postgres pg_restore --list $precificaNoContainer | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Não foi possível verificar o arquivo gerado.' }
  & $precificaDocker @precificaCompose cp "postgres:${precificaNoContainer}" $precificaTemp
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $precificaTemp -PathType Leaf)) { throw 'A cópia do backup falhou.' }
  Move-Item -LiteralPath $precificaTemp -Destination $precificaFinal
  Write-Output $precificaFinal
} finally {
  & $precificaDocker @precificaCompose exec -T postgres rm -f $precificaNoContainer | Out-Null
  if (Test-Path -LiteralPath $precificaTemp -PathType Leaf) { Remove-Item -LiteralPath $precificaTemp }
}
