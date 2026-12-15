using NodaTime;
using NodaTime.TimeZones;

internal static class FusoHistorico
{
    // Evidence boundary (TSE 2022), not an asserted clock transition.
    private static readonly LocalDate InicioEvidenciaAm = new(2022, 10, 2);
    private static readonly DateTimeZone OesteAm = DateTimeZoneProviders.Tzdb["America/Eirunepe"];

    internal static (DateTimeZone Zona, string Id, bool Estimado) ParaData(Cidade cidade, LocalDate data, DateTimeZone fusoBase)
    {
        if (cidade.Uf != "AM" || cidade.Id is not ("1300060" or "1301951" or "1302306" or "1303908"))
            return (fusoBase, cidade.Fuso, false);
        return data >= InicioEvidenciaAm ? (OesteAm, OesteAm.Id, false) : (fusoBase, cidade.Fuso, true);
    }

    internal static DateTimeZone Resolver(string uf, string fuso)
    {
        var tz = DateTimeZoneProviders.Tzdb[fuso];
        // Decretos 52.700 e 53.071: os estados abaixo, que hoje compartilham
        // America/Sao_Paulo, só entraram no horário de verão em 9/12/1963.
        return fuso == "America/Sao_Paulo" && uf is "DF" or "GO" or "PR" or "SC" or "RS"
            ? new ZonaComAjuste1963(tz) : tz;
    }

    private sealed class ZonaComAjuste1963(DateTimeZone tz)
        : DateTimeZone(tz.Id + "-regional-1963", false, tz.MinOffset, tz.MaxOffset)
    {
        private static readonly Instant Inicio = Instant.FromUtc(1963, 10, 23, 3, 0);
        private static readonly Instant Fim = Instant.FromUtc(1963, 12, 9, 3, 0);
        private static readonly ZoneInterval Intervalo = new("-03", Inicio, Fim, Offset.FromHours(-3), Offset.Zero);

        public override ZoneInterval GetZoneInterval(Instant instant)
        {
            if (instant >= Inicio && instant < Fim) return Intervalo;
            var nativo = tz.GetZoneInterval(instant);
            if (instant >= Fim && (!nativo.HasStart || nativo.Start < Fim))
                return new(nativo.Name, Fim, nativo.HasEnd ? nativo.End : null, nativo.WallOffset, nativo.Savings);
            return nativo;
        }
    }
}