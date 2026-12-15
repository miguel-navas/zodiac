using CosineKitty;
using NodaTime;
using NodaTime.Text;
using System.Globalization;
using System.Net;

var builder = WebApplication.CreateBuilder(args);
var port = int.Parse(Environment.GetEnvironmentVariable("MAPA_ASTRAL_PORT") ?? "5077", CultureInfo.InvariantCulture);
builder.WebHost.ConfigureKestrel(o => {
    o.Listen(IPAddress.Loopback, port);
    o.Limits.MaxRequestBodySize = 4096;
});
var leituraLocal = Environment.GetEnvironmentVariable("MAPA_ASTRAL_PUBLICO") != "1";
builder.Services.AddSingleton<LeituraOllama>();
var app = builder.Build();
app.Use(async (ctx, next) => {
    ctx.Response.Headers.CacheControl = "no-store";
    ctx.Response.Headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
    await next(ctx);
});
app.UseDefaultFiles();
app.UseStaticFiles();
var catalogo = CatalogoCidades.Carregar();
var cidades = catalogo.ToDictionary(c => c.Id, StringComparer.Ordinal);
var cidadesUf = catalogo.GroupBy(c => c.Uf).ToDictionary(grupo => grupo.Key, grupo => grupo.ToArray());
var fusos = catalogo.Select(c => (c.Uf, c.Fuso)).Distinct()
    .ToDictionary(c => c, c => FusoHistorico.Resolver(c.Uf, c.Fuso));
string[] names = ["Áries","Touro","Gêmeos","Câncer","Leão","Virgem","Libra","Escorpião","Sagitário","Capricórnio","Aquário","Peixes"];
string[] ids = ["aries","touro","gemeos","cancer","leao","virgem","libra","escorpiao","sagitario","capricornio","aquario","peixes"];
var conventions = new { zodiaco = "tropical", sistemaCasas = "signo-inteiro", tzdb = DateTimeZoneProviders.Tzdb.VersionId, versao = "piloto-4", orbes = Planetas.Regras };

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapGet("/api/v1/estados", () => Results.Ok(cidadesUf.Select(kv => new { uf = kv.Key, total = kv.Value.Length })));
app.MapGet("/api/v1/cidades", (string? uf) =>
    uf is null ? Results.Ok(catalogo.Select(c => c.Resumo())) :
    cidadesUf.TryGetValue(uf.Trim().ToUpperInvariant(), out var lista) ? Results.Ok(lista.Select(c => c.Resumo())) :
    Erro(400, "uf-invalida", "Selecione um estado válido."));
app.MapPost("/api/v1/mapas", (Pedido p) => {
    if (p.CidadeId is null || !cidades.TryGetValue(p.CidadeId, out var cidade))
        return Erro(400, "cidade-nao-suportada", "Selecione uma cidade da lista do piloto.");
    var parsed = LocalDatePattern.Iso.Parse(p.Data ?? "");
    if (!parsed.Success || parsed.Value.Year is < 1930 or > 2050)
        return Erro(400, "data-invalida", "Informe uma data ISO (AAAA-MM-DD) entre 1930 e 2050.");
    var date = parsed.Value;
    var (zone, fusoCalculado, fusoMunicipalEstimado) = FusoHistorico.ParaData(cidade, date, fusos[(cidade.Uf, cidade.Fuso)]);
    var fusoHistoricoEstimado = date.Year < 1970 || fusoMunicipalEstimado;
    var cidadeCalculada = (cidade with { Fuso = fusoCalculado }).Resumo();
    if (p.Hora is null) {
        if (p.OffsetMinutos.HasValue) return Erro(400, "offset-sem-hora", "Informe a hora antes de escolher o deslocamento.");
        var start = zone.AtStartOfDay(date).ToInstant();
        var end = zone.AtStartOfDay(date.PlusDays(1)).ToInstant();
        return Results.Ok(new {
            precisao = "dia", cidade = cidadeCalculada, fusoHistoricoEstimado, fusoMunicipalEstimado, leituraLocal, convencoes = conventions, instanteUtc = (string?)null,
            janelaUtc = new { inicio = Iso(start), fimExclusivo = Iso(end) },
            sol = NoDia(start, end, Sol), lua = NoDia(start, end, Lua),
            planetas = Planetas.Oito.Select(c => new { c.Id, c.Nome, signos = PlanetaNoDia(start,end,c.Efemeride) }).ToArray(),
            aspectos = (object?)null, ascendente = (Posicao?)null, angulos = (object?)null, casas = (object?)null
        });
    }
    var parsedTime = LocalTimePattern.CreateWithInvariantCulture("HH:mm").Parse(p.Hora);
    if (!parsedTime.Success) return Erro(400, "hora-invalida", "Informe a hora local no formato HH:mm ou omita a hora.");
    var matches = zone.MapLocal(date.At(parsedTime.Value));
    if (matches.Count == 0) return Erro(422, "hora-inexistente", $"Esse horário não existiu em {cidade.Nome} ({cidade.Uf}) nessa data.");
    var options = matches.Count == 1 ? new[] {matches.Single()} : new[] {matches.First(), matches.Last()};
    if (matches.Count == 2 && p.OffsetMinutos is null)
        return Results.Json(new { codigo = "hora-ambigua", mensagem = "Escolha uma das duas ocorrências.",
            opcoes = options.Select(o => new { offsetMinutos = Minutos(o), instanteUtc = Iso(o.ToInstant()) }) }, statusCode: 409);
    if (!options.Any(o => p.OffsetMinutos is null || Minutos(o) == p.OffsetMinutos))
        return Erro(400, "offset-invalido", "O deslocamento informado não corresponde à hora local.");
    var selected = options.Single(o => p.OffsetMinutos is null || Minutos(o) == p.OffsetMinutos);
    var instant = selected.ToInstant();
    var angles = NatalAngles.At(instant, cidade.Latitude, cidade.Longitude)!;
    var sol = Exata(Sol(instant));
    var lua = Exata(Lua(instant));
    var planetas = Planetas.Oito.Select(c => new { c.Id, c.Nome, posicao = Exata(Planetas.Longitude(c.Efemeride, instant)) }).ToArray();
    var pontos = new[] { (Id: "sol", sol.Longitude), (Id: "lua", lua.Longitude) }
        .Concat(planetas.Select(c => (c.Id, c.posicao.Longitude))).ToArray();
    return Results.Ok(new {
        precisao = "hora", cidade = cidadeCalculada, fusoHistoricoEstimado, fusoMunicipalEstimado, leituraLocal, convencoes = conventions, instanteUtc = Iso(instant), offsetMinutos = Minutos(selected),
        sol, lua, ascendente = Exata(angles.Ascendant), planetas,
        angulos = new {
            ascendente = Exata(angles.Ascendant), meioDoCeu = Exata(angles.Midheaven),
            descendente = Exata(angles.Ascendant + 180), fundoDoCeu = Exata(angles.Midheaven + 180)
        },
        aspectos = Planetas.Aspectos(pontos).OrderBy(a => a.Orbe).ToArray(),
        casas = angles.HouseStarts.Select((lon, i) => new { numero = i + 1, inicio = Exata(lon) })
    });
});
app.MapPost("/api/v1/leituras", async (PontosLeitura p, IServiceProvider services, CancellationToken cancel) =>
{
    if (p.Sol is null || p.Lua is null || p.Ascendente is null ||
        !ids.Contains(p.Sol) || !ids.Contains(p.Lua) || !ids.Contains(p.Ascendente))
        return Erro(400, "trio-invalido", "A leitura requer os três signos calculados.");
    if (!leituraLocal) return Results.Ok(new { modo = "editorial" });
    var plano = await services.GetRequiredService<LeituraOllama>().Escolher(p, cancel);
    return plano is null ? Results.Ok(new { modo = "editorial" }) :
        Results.Ok(new { modo = "ollama", plano.Ordem, plano.Foco });
});
app.Run();

string Iso(Instant value) => InstantPattern.ExtendedIso.Format(value);
int Minutos(ZonedDateTime z) => z.Offset.Seconds / 60;
IResult Erro(int status, string codigo, string mensagem) => Results.Json(new { codigo, mensagem }, statusCode: status);
double Norm(double x) => ((x % 360) + 360) % 360;
int Index(double x) => (int)Math.Floor(Norm(x) / 30);
Posicao Exata(double x) => new(ids[Index(x)], names[Index(x)], Norm(x));
double Sol(Instant i) => Astronomy.SunPosition(new AstroTime(i.ToDateTimeUtc())).elon;
double Lua(Instant i) => Astronomy.EclipticGeoMoon(new AstroTime(i.ToDateTimeUtc())).lon;
object NoDia(Instant start, Instant end, Func<Instant,double> longitude) {
    // For the Sun and Moon use the forward tropical arc, without assigning an exact degree.
    // Widen near boundaries rather than presenting unwarranted certainty.
    const double margin = 0.02;
    var first = Norm(longitude(start));
    var span = Norm(longitude(end - Duration.FromTicks(1)) - first);
    var low = (int)Math.Floor((first - margin) / 30);
    var high = (int)Math.Floor((first + span + margin) / 30);
    var possible = Enumerable.Range(low, high-low+1).Select(x => (x+12)%12).Distinct()
        .Select(i => new { signoId = ids[i], signo = names[i] }).ToArray();
    return new { certeza = possible.Length == 1 ? "signo-no-dia" : "varia-no-dia", signosPossiveis = possible };
}
object PlanetaNoDia(Instant start, Instant end, Body body) {
    // Use the entire civil day, including retrograde motion and zodiac wrap.
    // Results are an estimate: half-hour samples and a conservative buffer near boundaries.
    var last = end - Duration.FromTicks(1);
    var previous = Planetas.Longitude(body, start);
    var angle = previous; var min = angle; var max = angle;
    for (var cursor = start; cursor < last;) {
        cursor += Duration.FromMinutes(30);
        if (cursor > last) cursor = last;
        var value = Planetas.Longitude(body, cursor);
        angle += Planetas.Delta(value - previous); previous = value;
        min = Math.Min(min, angle); max = Math.Max(max, angle);
    }
    const double margin = 0.10;
    var low = (int)Math.Floor((min - margin) / 30);
    var high = (int)Math.Floor((max + margin) / 30);
    var possible = Enumerable.Range(low, high-low+1).Select(x => ((x%12)+12)%12).Distinct()
        .Select(i => new { signoId = ids[i], signo = names[i] }).ToArray();
    return new { certeza = possible.Length == 1 ? "signo-no-dia" : "varia-no-dia", signosPossiveis = possible };
}
record Pedido(string? CidadeId, string? Data, string? Hora, int? OffsetMinutos);
record Posicao(string SignoId, string Signo, double Longitude);
