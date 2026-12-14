using System.Globalization;
using System.Text;
using System.Text.Json;

// Coordinates: IBGE, Anuário Estatístico, table 1.1.1.2 (2025), except Maceió
// (SEMARH/AL, Perfil Municipal 2015, p. 7) and São Paulo (original fixture).
// Historical time zones: IANA tzdb zone.tab; assign to the specific capital,
// never to arbitrary municipalities or whole states by default.
internal sealed record Cidade(string Id, string Nome, string Uf, string Fuso, double Latitude, double Longitude)
{
    internal object Resumo() => new { Id, Nome, Uf, Fuso };
}

internal static class CatalogoCidades
{
        private static string Indexar(string valor) => string.Concat(
        valor.Normalize(NormalizationForm.FormD)
             .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
             .Select(c => char.IsLetterOrDigit(c) ? char.ToLowerInvariant(c) : ' ')).Trim();

    internal static IReadOnlyList<Cidade> Carregar()
    {
        using var input = typeof(CatalogoCidades).Assembly.GetManifestResourceStream("Zodiac.MunicipiosBR")
            ?? throw new InvalidOperationException("Catálogo brasileiro não encontrado.");
        var todos = JsonSerializer.Deserialize<Cidade[]>(input)
            ?? throw new InvalidOperationException("Catálogo brasileiro vazio.");
        if (todos.Length != 5571 || todos.Select(c => c.Id).Distinct().Count() != todos.Length)
            throw new InvalidOperationException("Cobertura do catálogo brasileiro inconsistente.");
        var referencias = Capitais.ToDictionary(c => (c.Uf, Indexar(c.Nome)));
        var resultado = todos.Select(c => referencias.TryGetValue((c.Uf, Indexar(c.Nome)), out var capital) ? capital : c)
            .OrderBy(c => c.Nome, StringComparer.Create(CultureInfo.GetCultureInfo("pt-BR"), true)).ToArray();
        if (resultado.Count(c => !char.IsDigit(c.Id[0])) != Capitais.Count)
            throw new InvalidOperationException("A compatibilidade dos identificadores das capitais não foi preservada.");
        return resultado;
    }

    private static IReadOnlyList<Cidade> Capitais { get; } =
    [
        new("aracaju-se", "Aracaju", "SE", "America/Maceio", -10.9444194, -37.0690278),
        new("belem-pa", "Belém", "PA", "America/Belem", -1.4553833, -48.5051444),
        new("belo-horizonte-mg", "Belo Horizonte", "MG", "America/Sao_Paulo", -19.9237000, -43.9363000),
        new("boa-vista-rr", "Boa Vista", "RR", "America/Boa_Vista", 2.8211833, -60.6729833),
        new("brasilia-df", "Brasília", "DF", "America/Sao_Paulo", -15.7843000, -47.9081000),
        new("campo-grande-ms", "Campo Grande", "MS", "America/Campo_Grande", -20.4626000, -54.6086000),
        new("cuiaba-mt", "Cuiabá", "MT", "America/Cuiaba", -15.5676333, -56.0750028),
        new("curitiba-pr", "Curitiba", "PR", "America/Sao_Paulo", -25.4132972, -49.2679083),
        new("florianopolis-sc", "Florianópolis", "SC", "America/Sao_Paulo", -27.5975000, -48.5497000),
        new("fortaleza-ce", "Fortaleza", "CE", "America/Fortaleza", -3.7254083, -38.5236139),
        new("goiania-go", "Goiânia", "GO", "America/Sao_Paulo", -16.6802278, -49.2564528),
        new("joao-pessoa-pb", "João Pessoa", "PB", "America/Fortaleza", -7.1687500, -34.8637722),
        new("macapa-ap", "Macapá", "AP", "America/Belem", 0.0407417, -51.0573750),
        new("maceio-al", "Maceió", "AL", "America/Maceio", -9.6658333, -35.7352778),
        new("manaus-am", "Manaus", "AM", "America/Manaus", -3.0921556, -60.0604389),
        new("natal-rn", "Natal", "RN", "America/Fortaleza", -5.8301250, -35.2128167),
        new("palmas-to", "Palmas", "TO", "America/Araguaina", -10.1845000, -48.3337000),
        new("porto-alegre-rs", "Porto Alegre", "RS", "America/Sao_Paulo", -30.0281750, -51.2285861),
        new("porto-velho-ro", "Porto Velho", "RO", "America/Porto_Velho", -8.7493750, -63.9106250),
        new("recife-pe", "Recife", "PE", "America/Recife", -8.0631639, -34.8711389),
        new("rio-branco-ac", "Rio Branco", "AC", "America/Rio_Branco", -9.9724000, -67.8101000),
        new("rio-de-janeiro-rj", "Rio de Janeiro", "RJ", "America/Sao_Paulo", -22.9111000, -43.2057000),
        new("salvador-ba", "Salvador", "BA", "America/Bahia", -12.9742000, -38.5124000),
        new("sao-luis-ma", "São Luís", "MA", "America/Fortaleza", -2.5273944, -44.3060917),
        new("sao-paulo-sp", "São Paulo", "SP", "America/Sao_Paulo", -23.5505, -46.6333),
        new("teresina-pi", "Teresina", "PI", "America/Fortaleza", -5.0911083, -42.8116139),
        new("vitoria-es", "Vitória", "ES", "America/Sao_Paulo", -20.3212000, -40.3393000)
    ];
}
