$ErrorActionPreference = 'Stop'
$exe = (Get-Command dotnet -CommandType Application).Source
$entry = Join-Path $PSScriptRoot 'bin\Debug\net8.0\MapaAstral.Api.dll'
if ($env:MAPA_ASTRAL_DLL) { $entry = $env:MAPA_ASTRAL_DLL }
if (-not (Test-Path -LiteralPath $entry)) { throw 'Compile a API antes do teste.' }
$key = [guid]::NewGuid().ToString('N')
$out = Join-Path ([IO.Path]::GetTempPath()) "mapa-astral-$key.stdout"
$err = Join-Path ([IO.Path]::GetTempPath()) "mapa-astral-$key.stderr"
$portBefore = $env:MAPA_ASTRAL_PORT
$p = $null
try {
    $env:MAPA_ASTRAL_PORT = '0'
    $p = Start-Process -FilePath $exe -ArgumentList ('"' + $entry + '"') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err -PassThru
    for ($i = 0; $i -lt 80; $i++) {
        if ($p.HasExited) { throw "A API saiu: $(Get-Content -LiteralPath $err -Raw)" }
        $line = [string](Get-Content -LiteralPath $out -Raw)
        if ($line -match 'Now listening on: (http://127\.0\.0\.1:\d+)') { $base = $Matches[1]; break }
        Start-Sleep -Milliseconds 150
    }
    if (-not $base) { throw 'API nao iniciou em loopback.' }
    $total = 0
    function Check([bool]$pass, [string]$label) {
        if (-not $pass) { throw "Falhou: $label" }
        $script:total++
        Write-Output "OK: $label"
    }
    function Post($data, $hora, $offset, $cidade = 'sao-paulo-sp') {
        $payload = @{ cidadeId=$cidade; data=$data }
        if ($null -ne $hora) { $payload.hora = $hora }
        if ($null -ne $offset) { $payload.offsetMinutos = $offset }
        Invoke-WebRequest -Uri "$base/api/v1/mapas" -Method Post -ContentType 'application/json' -Body ($payload | ConvertTo-Json -Compress) -SkipHttpErrorCheck -TimeoutSec 5
    }
    $r = Invoke-WebRequest "$base/health" -TimeoutSec 5
    Check (($r.Content | ConvertFrom-Json).status -eq 'ok') 'Saude em loopback'
    $r = Invoke-WebRequest "$base/api/v1/cidades" -TimeoutSec 5
    $j = ConvertFrom-Json -InputObject $r.Content -NoEnumerate
    Check ($j.Count -eq 5571 -and @($j.id | Sort-Object -Unique).Count -eq 5571 -and @($j.uf | Sort-Object -Unique).Count -eq 27) 'Catalogo: 5571 localidades em 27 UFs'
    $estados = (Invoke-WebRequest "$base/api/v1/estados").Content | ConvertFrom-Json
    $spCatalog = (Invoke-WebRequest "$base/api/v1/cidades?uf=SP").Content | ConvertFrom-Json
    Check ($estados.Count -eq 27 -and ($estados | Measure-Object -Property total -Sum).Sum -eq 5571 -and $spCatalog.Count -eq 645 -and @($spCatalog | Where-Object uf -ne 'SP').Count -eq 0 -and $spCatalog.id -contains '3547809') 'Filtro UF: 645 municipios de SP, incluindo Santo Andre'
    $badUf = Invoke-WebRequest "$base/api/v1/cidades?uf=ZZ" -SkipHttpErrorCheck
    Check ($badUf.StatusCode -eq 400) 'UF invalida'
    foreach ($city in @($j | Where-Object id -NotMatch '^\d')) {
        $cityResult = Post '2024-04-08' '21:00' $null $city.id
        $cityJson = $cityResult.Content | ConvertFrom-Json
        Check ($cityResult.StatusCode -eq 200 -and $cityJson.cidade.id -eq $city.id -and $cityJson.cidade.fuso -eq $city.fuso -and $cityJson.casas.Count -eq 12) "Regressao da capital $($city.id)"
    }
    foreach($sample in @(
        @{ id='3547809'; fuso='America/Sao_Paulo'; offset=-180 },
        @{ id='1304062'; fuso='America/Eirunepe'; offset=-300 },
        @{ id='2605459'; fuso='America/Noronha'; offset=-120 },
        @{ id='5101837'; fuso='America/Cuiaba'; offset=-240 }
    )){
        $probe=Post '2024-04-08' '21:00' $null $sample.id
        $p0=$probe.Content|ConvertFrom-Json
        Check ($probe.StatusCode -eq 200 -and $p0.cidade.fuso -eq $sample.fuso -and $p0.offsetMinutos -eq $sample.offset -and !$p0.fusoHistoricoEstimado) "Município $($sample.id), fuso e horário"
    }
    $sant = (Post '2007-06-15' '10:00' $null '1506807').Content | ConvertFrom-Json
    Check ($sant.cidade.fuso -eq 'America/Santarem' -and $sant.offsetMinutos -eq -240) 'Santarém antes da unificacao do Pará'
    $historic = Post '1930-01-01' '10:00' $null '3547809'
    $hist = $historic.Content | ConvertFrom-Json
    Check ($historic.StatusCode -eq 200 -and $hist.fusoHistoricoEstimado -and $hist.offsetMinutos -eq -180 -and $hist.casas.Count -eq 12) 'Primeira data: 01/01/1930 em Santo André'
    $ref1930=(Post '1930-01-01' '21:00' $null '3547809').Content | ConvertFrom-Json
    Check (([DateTimeOffset]$ref1930.instanteUtc).UtcDateTime -eq ([DateTimeOffset]'1930-01-02T00:00:00Z').UtcDateTime -and
        [math]::Abs($ref1930.sol.longitude-280.87762753) -lt 0.02 -and [math]::Abs($ref1930.lua.longitude-302.72303390) -lt 0.02 -and
        [math]::Abs($ref1930.ascendente.longitude-134.42648265) -lt 0.02 -and [math]::Abs($ref1930.angulos.meioDoCeu.longitude-56.66607588) -lt 0.02) '1930: Sol, Lua, Ascendente e MC comparados com Swiss Ephemeris'
    $before = Post '1929-12-31' '10:00' $null '3547809'
    Check ($before.StatusCode -eq 400) 'Data anterior a 1930 rejeitada'
    $dst1931=(Post '1931-10-03' '14:00' $null '3547809').Content | ConvertFrom-Json
    $gap1931=Post '1931-10-03' '11:30' $null '3547809'
    Check ($dst1931.offsetMinutos -eq -120 -and $gap1931.StatusCode -eq 422) 'Horário de verão de 1931: adiantamento e lacuna de 11h'
    $spOld=(Post '1963-11-01' '10:00' $null).Content | ConvertFrom-Json
    $prOld=(Post '1963-11-01' '10:00' $null 'curitiba-pr').Content | ConvertFrom-Json
    $prGap=Post '1963-12-09' '00:30' $null 'curitiba-pr'
    Check ($spOld.offsetMinutos -eq -120 -and $prOld.offsetMinutos -eq -180 -and $prGap.StatusCode -eq 422) 'Decretos de 1963: SP adiantou antes do Paraná'
    $rbNow = (Post '2024-04-08' '21:00' $null 'rio-branco-ac').Content | ConvertFrom-Json
    $rbOld = (Post '2009-06-15' '21:00' $null 'rio-branco-ac').Content | ConvertFrom-Json
    Check ($rbNow.offsetMinutos -eq -300 -and ([DateTimeOffset]$rbNow.instanteUtc).UtcDateTime -eq ([DateTimeOffset]'2024-04-09T02:00:00Z').UtcDateTime -and $rbOld.offsetMinutos -eq -240) 'Acre: mudanca historica de UTC-4 para UTC-5'
    $manaus = (Post '2024-04-08' '21:00' $null 'manaus-am').Content | ConvertFrom-Json
    Check ($manaus.offsetMinutos -eq -240 -and ([DateTimeOffset]$manaus.instanteUtc).UtcDateTime -eq ([DateTimeOffset]'2024-04-09T01:00:00Z').UtcDateTime) 'Manaus: UTC-4'
    $excecoes = @('1300060','1301951','1302306','1303908')
    foreach ($id in ($excecoes + @('1304062','manaus-am','1300706','1302405','1303502'))) {
        $oeste = $id -in ($excecoes + @('1304062'))
        $zona = if ($oeste) { 'America/Eirunepe' } else { 'America/Manaus' }
        $delta = if ($oeste) { -300 } else { -240 }
        $diaUtc = ([DateTimeOffset]'2026-10-04T00:00:00Z').AddMinutes(-$delta)
        $m = (Post '2026-10-04' '10:00' $null $id).Content | ConvertFrom-Json
        $d = (Post '2026-10-04' $null $null $id).Content | ConvertFrom-Json
        Check ($m.cidade.fuso -eq $zona -and $m.offsetMinutos -eq $delta -and !$m.fusoHistoricoEstimado -and ([DateTimeOffset]$m.instanteUtc) -eq $diaUtc.AddHours(10)) "Amazonas com hora: $id"
        Check ($d.cidade.fuso -eq $zona -and !$d.fusoHistoricoEstimado -and ([DateTimeOffset]$d.janelaUtc.inicio) -eq $diaUtc -and ([DateTimeOffset]$d.janelaUtc.fimExclusivo) -eq $diaUtc.AddDays(1) -and $null -eq $d.ascendente) "Amazonas sem hora: $id"
    }
    foreach ($id in $excecoes) {
        $old = (Post '2015-03-20' '10:00' $null $id).Content | ConvertFrom-Json
        $overlap = (Post '2009-07-01' '10:00' $null $id).Content | ConvertFrom-Json
        $before = (Post '2022-10-01' $null $null $id).Content | ConvertFrom-Json
        $first = (Post '2022-10-02' $null $null $id).Content | ConvertFrom-Json
        Check ($old.fusoHistoricoEstimado -and $old.fusoMunicipalEstimado -and $old.offsetMinutos -eq -240 -and ([DateTimeOffset]$overlap.instanteUtc) -eq [DateTimeOffset]'2009-07-01T14:00:00Z') "Amazonas fuso-base estimado: $id"
        Check ($before.fusoMunicipalEstimado -and ([DateTimeOffset]$before.janelaUtc.fimExclusivo) -eq [DateTimeOffset]'2022-10-02T04:00:00Z' -and !$first.fusoHistoricoEstimado -and ([DateTimeOffset]$first.janelaUtc.inicio) -eq [DateTimeOffset]'2022-10-02T05:00:00Z') "Amazonas limite de evidencia: $id"
    }
    $rec = (Post '2024-04-08' '21:00' $null 'recife-pe').Content | ConvertFrom-Json
    $sp = (Post '2024-04-08' '21:00' $null).Content | ConvertFrom-Json
    Check ($rec.instanteUtc -eq $sp.instanteUtc -and $rec.sol.longitude -eq $sp.sol.longitude -and [math]::Abs($rec.ascendente.longitude - $sp.ascendente.longitude) -gt 1) 'Mesmo instante em Recife e Sao Paulo: Sol igual, Ascendente distinto'
    $r = Post '2018-11-04' '00:30' $null 'recife-pe'
    Check ($r.StatusCode -eq 200 -and ($r.Content | ConvertFrom-Json).offsetMinutos -eq -180) 'Recife: hora que nao existiu em SP e valida'
    $rbDay = (Post '2024-04-08' $null $null 'rio-branco-ac').Content | ConvertFrom-Json
    Check (([DateTimeOffset]$rbDay.janelaUtc.inicio).UtcDateTime -eq ([DateTimeOffset]'2024-04-08T05:00:00Z').UtcDateTime -and ([DateTimeOffset]$rbDay.janelaUtc.fimExclusivo).UtcDateTime -eq ([DateTimeOffset]'2024-04-09T05:00:00Z').UtcDateTime -and $null -eq $rbDay.ascendente) 'Sem hora: janela civil do Acre'
    $r = Post '2024-04-08' '21:00' $null
    $j = $r.Content | ConvertFrom-Json
    Check ($r.StatusCode -eq 200 -and $r.Headers['Cache-Control'] -contains 'no-store' -and $j.precisao -eq 'hora' -and $j.offsetMinutos -eq -180 -and $j.sol.signoId -eq 'aries' -and $j.lua.signoId -eq 'aries' -and [math]::Abs($j.ascendente.longitude-252.854895482) -lt 0.02 -and $j.casas.Count -eq 12 -and $j.casas[0].inicio.longitude -eq 240) 'Hora conhecida, posicoes, casas e no-store'
    $an = $j.angulos
    $twoAxes = ($an.ascendente.longitude -eq $j.ascendente.longitude) -and ([math]::Abs([math]::Abs($an.ascendente.longitude-$an.descendente.longitude)-180) -lt 0.000001) -and ([math]::Abs([math]::Abs($an.meioDoCeu.longitude-$an.fundoDoCeu.longitude)-180) -lt 0.000001)
    Check ($twoAxes -and $an.meioDoCeu.longitude -ne $j.casas[9].inicio.longitude) 'Quatro angulos: eixos opostos; MC independente da casa 10'
    $expected = @{mercurio=24.65;venus=4.733333;marte=343.233333;jupiter=49.10;saturno=344.483333;urano=51.183333;netuno=358.20;plutao=301.966667}
    $allMatch = $j.planetas.Count -eq 8
    foreach($body in $j.planetas) {
        $allMatch = $allMatch -and $expected.ContainsKey($body.id) -and [math]::Abs($body.posicao.longitude-$expected[$body.id]) -le 0.02
    }
    if (-not $allMatch) { $j.planetas | ForEach-Object { Write-Output ('{0} {1}' -f $_.id,$_.posicao.longitude) } }
    Check $allMatch 'Oito planetas conferidos com efemeride independente'
    $cj = @($j.aspectos | Where-Object {$_.de -eq 'marte' -and $_.para -eq 'saturno' -and $_.tipo -eq 'conjuncao'})
    $q = @($j.aspectos | Where-Object {$_.de -eq 'venus' -and $_.para -eq 'plutao' -and $_.tipo -eq 'sextil'})
    $pairs = @($j.aspectos | ForEach-Object {"$($_.de):$($_.para)"})
    Check ($cj.Count -eq 1 -and $cj[0].orbe -lt 1.3 -and $q.Count -eq 1 -and $q[0].orbe -lt 3 -and @($pairs | Select-Object -Unique).Count -eq $pairs.Count -and @($j.aspectos | Where-Object {$_.orbe -gt $_.orbeMaximo -or $_.separacao -gt 180}).Count -eq 0) 'Aspectos, circularidade, orbes e pares unicos'
    $r = Post '2024-04-09' $null $null
    $j = $r.Content | ConvertFrom-Json
    Check ($r.StatusCode -eq 200 -and $j.precisao -eq 'dia' -and $null -eq $j.ascendente -and $null -eq $j.angulos -and $null -eq $j.casas -and $null -eq $j.instanteUtc -and $j.lua.certeza -eq 'varia-no-dia' -and ($j.lua.signosPossiveis.signoId -join ',') -eq 'aries,touro') 'Sem hora: Lua varia, sem Ascendente ou casas'
    Check ($null -eq $j.aspectos -and $j.planetas.Count -eq 8 -and @($j.planetas | Where-Object {$null -ne $_.posicao -or $_.signos.signosPossiveis.Count -eq 0}).Count -eq 0) 'Sem hora: signos possiveis dos planetas e aspectos omitidos'
    $r = Post '2018-12-15' '10:00' $null
    $j = $r.Content | ConvertFrom-Json
    Check ($r.StatusCode -eq 200 -and $j.offsetMinutos -eq -120 -and ([DateTimeOffset]$j.instanteUtc).UtcDateTime -eq ([DateTimeOffset]'2018-12-15T12:00:00Z').UtcDateTime) 'Fuso historico'
    $r = Post '2018-11-04' '00:30' $null
    Check ($r.StatusCode -eq 422 -and ($r.Content | ConvertFrom-Json).codigo -eq 'hora-inexistente') 'Hora inexistente'
    $r = Post '2019-02-16' '23:30' $null
    $j = $r.Content | ConvertFrom-Json
    Check ($r.StatusCode -eq 409 -and ($j.opcoes.offsetMinutos -join ',') -eq '-120,-180') 'Hora repetida pede escolha'
    $r = Post '2019-02-16' '23:30' -180
    $j = $r.Content | ConvertFrom-Json
    Check ($r.StatusCode -eq 200 -and ([DateTimeOffset]$j.instanteUtc).UtcDateTime -eq ([DateTimeOffset]'2019-02-17T02:30:00Z').UtcDateTime) 'Segunda ocorrencia escolhida'
    $r = Post '2019-02-16' '23:30' -60
    Check ($r.StatusCode -eq 400 -and ($r.Content | ConvertFrom-Json).codigo -eq 'offset-invalido') 'Offset rejeitado'
    $r = Post '2024-04-08' '21:00' $null 'outra-cidade'
    Check ($r.StatusCode -eq 400 -and ($r.Content | ConvertFrom-Json).codigo -eq 'cidade-nao-suportada') 'Cidade fora do piloto'
    $r = Post '2024-02-30' '21:00' $null
    Check ($r.StatusCode -eq 400 -and ($r.Content | ConvertFrom-Json).codigo -eq 'data-invalida') 'Data impossivel'
    Write-Output "$total verificacoes HTTP passaram."
} finally {
    if ($p -and -not $p.HasExited) { Stop-Process -InputObject $p -ErrorAction SilentlyContinue }
    foreach ($file in @($out,$err)) { if(Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file -ErrorAction SilentlyContinue } }
    $env:MAPA_ASTRAL_PORT = $portBefore
}
