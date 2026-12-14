using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

internal sealed class LeituraOllama
{
    private static readonly string[] Pontos = ["sol", "lua", "ascendente"];
    private static readonly string[] Focos = ["cotidiano", "equilibrio", "iniciativa"];
    private const string Model = "gemma:latest";
    private const int Limite = 32768;
    private readonly SemaphoreSlim gate = new(1, 1);
    private readonly HttpClient http = new(new SocketsHttpHandler { AllowAutoRedirect = false, UseProxy = false })
    {
        BaseAddress = new Uri("http://127.0.0.1:" + Porta() + "/"),
        Timeout = Timeout.InfiniteTimeSpan
    };

    public async Task<PlanoLeitura?> Escolher(PontosLeitura pontos, CancellationToken cancel)
    {
        if (!gate.Wait(0)) return null;
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancel);
        deadline.CancelAfter(TimeSpan.FromSeconds(45));
        var ct = deadline.Token;
        try
        {
            var body = new
            {
                model = Model,
                stream = false,
                keep_alive = "1m",
                options = new { temperature = 0, num_predict = 96, num_ctx = 2048 },
                format = new
                {
                    type = "object", additionalProperties = false, required = new[] { "ordem", "foco" },
                    properties = new
                    {
                        ordem = new { type = "array", minItems = 3, maxItems = 3, items = new { type = "string", @enum = Pontos } },
                        foco = new { type = "string", @enum = Focos }
                    }
                },
                messages = new[]
                {
                    new { role = "system", content = "Organize uma leitura astrológica simbólica em português. Responda somente JSON com ordem dos três pontos, cada um uma vez, e foco. cotidiano enfatiza hábitos; equilibrio, conciliar necessidades; iniciativa, começar algo. Escolha com base no trio fornecido. Não escreva texto livre." },
                    new { role = "user", content = JsonSerializer.Serialize(pontos) }
                }
            };
            using var request = new HttpRequestMessage(HttpMethod.Post, "api/chat") { Content = JsonContent.Create(body) };
            using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            if (!response.IsSuccessStatusCode || response.Content.Headers.ContentLength > Limite) return null;
            using var stream = await response.Content.ReadAsStreamAsync(ct);
            var buffer = new byte[Limite + 1];
            var count = 0;
            while (count < buffer.Length)
            {
                var n = await stream.ReadAsync(buffer.AsMemory(count), ct);
                if (n == 0) break;
                count += n;
            }
            if (count > Limite) return null;
            using var envelope = JsonDocument.Parse(buffer.AsMemory(0, count));
            if (envelope.RootElement.ValueKind != JsonValueKind.Object ||
                !envelope.RootElement.TryGetProperty("message", out var m) || m.ValueKind != JsonValueKind.Object ||
                !m.TryGetProperty("content", out var c) || c.ValueKind != JsonValueKind.String) return null;
            return Validar(c.GetString()!);
        }
        catch (Exception e) when (e is HttpRequestException or JsonException or IOException or OperationCanceledException)
        { return null; }
        finally { gate.Release(); }
    }

    private static PlanoLeitura? Validar(string content)
    {
        if (content.Length > 512) return null;
        using var doc = JsonDocument.Parse(content);
        var root = doc.RootElement;
        if (root.ValueKind != JsonValueKind.Object || root.EnumerateObject().Count() != 2 ||
            !root.TryGetProperty("ordem", out var ordem) || ordem.ValueKind != JsonValueKind.Array || ordem.GetArrayLength() != 3 ||
            !root.TryGetProperty("foco", out var foco) || foco.ValueKind != JsonValueKind.String) return null;
        var order = ordem.EnumerateArray().Select(x => x.ValueKind == JsonValueKind.String ? x.GetString() : null).ToArray();
        if (!order.All(x => x is not null && Pontos.Contains(x)) || order.Distinct().Count() != 3 || !Focos.Contains(foco.GetString()))
            return null;
        return new(order.Select(x => x!).ToArray(), foco.GetString()!);
    }

    private static int Porta()
    {
        var value = Environment.GetEnvironmentVariable("MAPA_ASTRAL_OLLAMA_PORT");
        return int.TryParse(value, out var p) && p is > 0 and <= 65535 ? p : 11434;
    }
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record PontosLeitura(string? Sol, string? Lua, string? Ascendente);
internal sealed record PlanoLeitura(string[] Ordem, string Foco);
