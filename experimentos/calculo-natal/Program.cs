using CosineKitty;
using NodaTime;
using System.Globalization;

CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
var tz = DateTimeZoneProviders.Tzdb["America/Sao_Paulo"];
var cases = new (string Name, Action Run)[]
{
    ("Hora conhecida", () => {
        var m = tz.MapLocal(new LocalDateTime(2024, 4, 8, 21, 0));
        Equal(1, m.Count);
        Equal(Instant.FromUtc(2024, 4, 9, 0, 0), m.Single().ToInstant());
    }),
    ("Sol e Lua contra a efeméride", () => {
        var t = Astro(Instant.FromUtc(2024, 4, 9, 0, 0));
        var sun = Astronomy.SunPosition(t).elon;
        var moon = Astronomy.EclipticGeoMoon(t).lon;
        NearAngle(19 + 37.0/60 + 55.0/3600, sun);
        NearAngle(22 + 56.0/60, moon);
        Console.WriteLine($"  Eclíptica: Sol {sun:F6}°, Lua {moon:F6}°");
    }),
    ("Sem hora: dia contém Lua em Áries e em Touro", () => {
        var (start, end) = Day(tz, new LocalDate(2024, 4, 9));
        Equal(Instant.FromUtc(2024, 4, 9, 3, 0), start);
        Equal(Instant.FromUtc(2024, 4, 10, 3, 0), end);
        Equal(0, MoonSign(start));
        Equal(0, MoonSign(Instant.FromUtc(2024, 4, 9, 11, 0)));
        Equal(1, MoonSign(Instant.FromUtc(2024, 4, 9, 12, 0)));
        Equal(1, MoonSign(end - Duration.FromSeconds(1)));
    }),
    ("Horário de verão histórico", () => {
        var date = tz.MapLocal(new LocalDateTime(2018, 12, 15, 10, 0)).Single();
        Equal(Offset.FromHours(-2), date.Offset);
        Equal(Instant.FromUtc(2018, 12, 15, 12, 0), date.ToInstant());
    }),
    ("Hora inexistente e dia de 23 horas", () => {
        Equal(0, tz.MapLocal(new LocalDateTime(2018, 11, 4, 0, 30)).Count);
        var (start, end) = Day(tz, new LocalDate(2018, 11, 4));
        Equal(Instant.FromUtc(2018, 11, 4, 3, 0), start);
        Equal(Instant.FromUtc(2018, 11, 5, 2, 0), end);
        Equal(Duration.FromHours(23), end - start);
    }),
    ("Hora repetida e dia de 25 horas", () => {
        var m = tz.MapLocal(new LocalDateTime(2019, 2, 16, 23, 30));
        Equal(2, m.Count);
        Equal(Instant.FromUtc(2019, 2, 17, 1, 30), m.First().ToInstant());
        Equal(Instant.FromUtc(2019, 2, 17, 2, 30), m.Last().ToInstant());
        var (start, end) = Day(tz, new LocalDate(2019, 2, 16));
        Equal(Instant.FromUtc(2019, 2, 16, 2, 0), start);
        Equal(Instant.FromUtc(2019, 2, 17, 3, 0), end);
        Equal(Duration.FromHours(25), end - start);
    }),
    ("Ascendente e 12 casas de signo inteiro: horário conhecido", () =>
        ValidateAngles(tz.MapLocal(new LocalDateTime(2024, 4, 8, 21, 0)).Single().ToInstant(),
            252.854895482, [240,270,300,330,0,30,60,90,120,150,180,210])),
    ("Ascendente e 12 casas: horário de verão", () =>
        ValidateAngles(tz.MapLocal(new LocalDateTime(2018, 12, 15, 10, 0)).Single().ToInstant(),
            312.657407650, [300,330,0,30,60,90,120,150,180,210,240,270])),
    ("Antes da passagem de Peixes para Áries", () =>
        ValidateAngles(Instant.FromUtc(2024, 4, 9, 7, 0),
            347.536735222, [330,0,30,60,90,120,150,180,210,240,270,300])),
    ("Depois da passagem de Peixes para Áries", () =>
        ValidateAngles(Instant.FromUtc(2024, 4, 9, 8, 0),
            1.306822338, [0,30,60,90,120,150,180,210,240,270,300,330])),
    ("Sem hora: Ascendente e casas ausentes", () =>
        Equal<NatalAngles.Result?>(null, NatalAngles.At(null, -23.5505, -46.6333))),
    ("Meio do Céu na tabela Swiss Ephemeris: ARMC 37,5° e 37,75°", () => {
        var t = Instant.FromUtc(2000, 1, 1, 12, 0);
        var sidereal = Astronomy.SiderealTime(Astro(t)) * 15;
        foreach (var (armc, mc) in new[] {(37.5, 39 + 54.0/60 + 26.0/3600), (37.75, 40 + 9.0/60 + 42.0/3600)}) {
            var longitude = Normalize(armc - sidereal + 180) - 180;
            NearAngle(mc, NatalAngles.At(t, -23.5505, longitude)!.Midheaven);
        }
    })
};
Console.WriteLine(DateTimeZoneProviders.Tzdb.VersionId);
var errors = 0;
foreach (var (name, run) in cases)
    try { run(); Console.WriteLine($"OK: {name}"); }
    catch (Exception ex) { errors++; Console.Error.WriteLine($"FALHOU: {name}: {ex.Message}"); }
Console.WriteLine($"{cases.Length-errors}/{cases.Length} cenários passaram.");
return errors == 0 ? 0 : 1;

static AstroTime Astro(Instant i) => new(i.ToDateTimeUtc());
static int MoonSign(Instant i) => (int)Math.Floor(Normalize(Astronomy.EclipticGeoMoon(Astro(i)).lon) / 30);
static double Normalize(double degrees) => ((degrees % 360) + 360) % 360;
static (Instant, Instant) Day(DateTimeZone zone, LocalDate date) =>
    (zone.AtStartOfDay(date).ToInstant(), zone.AtStartOfDay(date.PlusDays(1)).ToInstant());
static void Equal<T>(T expected, T actual) {
    if (!EqualityComparer<T>.Default.Equals(expected, actual))
        throw new InvalidOperationException($"Esperado {expected}; obtido {actual}.");
}
static void NearAngle(double expected, double actual) {
    const double tolerance = 0.02;
    var delta = Math.Abs(Normalize(actual - expected + 180) - 180);
    if (!double.IsFinite(delta) || delta > tolerance)
        throw new InvalidOperationException($"Esperado {expected:F6}° ± {tolerance}°; obtido {actual:F6}°.");
}


static void ValidateAngles(Instant at, double expected, double[] houseStarts) {
    var actual = NatalAngles.At(at, -23.5505, -46.6333) ?? throw new InvalidOperationException("Resultado ausente.");
    NearAngle(expected, actual.Ascendant);
    Equal(12, actual.HouseStarts.Length);
    for (var i = 0; i < houseStarts.Length; ++i) Equal(houseStarts[i], actual.HouseStarts[i]);
    Console.WriteLine($"  Ascendente: {actual.Ascendant:F6}° (referência: {expected:F6}°)");
}
