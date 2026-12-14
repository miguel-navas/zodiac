using CosineKitty;
using NodaTime;

internal static class Planetas
{
    internal sealed record Corpo(string Id, string Nome, Body Efemeride);
    internal static readonly Corpo[] Oito =
    [
        new("mercurio", "Mercúrio", Body.Mercury), new("venus", "Vênus", Body.Venus),
        new("marte", "Marte", Body.Mars), new("jupiter", "Júpiter", Body.Jupiter),
        new("saturno", "Saturno", Body.Saturn), new("urano", "Urano", Body.Uranus),
        new("netuno", "Netuno", Body.Neptune), new("plutao", "Plutão", Body.Pluto)
    ];
    internal sealed record Regra(string Id, string Nome, int Angulo, int OrbeMaximo);
    internal static readonly Regra[] Regras =
    [
        new("conjuncao", "Conjunção", 0, 8),
        new("sextil", "Sextil", 60, 4),
        new("quadratura", "Quadratura", 90, 6),
        new("trigono", "Trígono", 120, 6),
        new("oposicao", "Oposição", 180, 8)
    ];
    internal sealed record Aspecto(string De, string Para, string Tipo, string Nome, int Angulo, double Separacao, double Orbe, int OrbeMaximo);
    internal static double Longitude(Body body, Instant instant) =>
        Astronomy.EquatorialToEcliptic(Astronomy.GeoVector(body, new AstroTime(instant.ToDateTimeUtc()), Aberration.Corrected)).elon;

    internal static IEnumerable<Aspecto> Aspectos(IReadOnlyList<(string Id, double Longitude)> pontos)
    {
        for (var i = 0; i < pontos.Count; ++i)
        for (var j = i + 1; j < pontos.Count; ++j)
        {
            var (de, origem) = pontos[i];
            var (para, destino) = pontos[j];
            var separacao = Math.Abs(Delta(destino - origem));
            foreach (var regra in Regras)
            {
                var orbe = Math.Abs(separacao - regra.Angulo);
                if (orbe <= regra.OrbeMaximo)
                    yield return new(de, para, regra.Id, regra.Nome, regra.Angulo, separacao, orbe, regra.OrbeMaximo);
            }
        }
    }
    internal static double Delta(double graus) => ((graus + 180) % 360 + 360) % 360 - 180;
}
