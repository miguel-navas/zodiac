using CosineKitty;
using NodaTime;

internal static class NatalAngles
{
    internal sealed record Result(double Ascendant, double Midheaven, double[] HouseStarts);

    internal static Result? At(Instant? instant, double latitude, double longitude)
    {
        if (instant is null) return null;
        if (!double.IsFinite(latitude) || Math.Abs(latitude) >= 90)
            throw new ArgumentOutOfRangeException(nameof(latitude));
        if (!double.IsFinite(longitude) || Math.Abs(longitude) > 180)
            throw new ArgumentOutOfRangeException(nameof(longitude));

        var time = new AstroTime(instant.Value.ToDateTimeUtc());
        var phi = Radians(latitude);
        var theta = Radians(15 * Astronomy.SiderealTime(time) + longitude);
        double ZenithProjection(AstroVector v) =>
            v.x * Math.Cos(phi) * Math.Cos(theta) +
            v.y * Math.Cos(phi) * Math.Sin(theta) + v.z * Math.Sin(phi);
        double EastProjection(AstroVector v) => -v.x * Math.Sin(theta) + v.y * Math.Cos(theta);

        // Orient the two ecliptic unit vectors in the true equatorial frame of date.
        var r = Astronomy.Rotation_ECT_EQD(time);
        var x = Astronomy.RotateVector(r, new AstroVector(1, 0, 0, time));
        var y = Astronomy.RotateVector(r, new AstroVector(0, 1, 0, time));
        // Find where the ecliptic and geometric horizon intersect, then choose the eastern point.
        var a = ZenithProjection(y);
        var b = -ZenithProjection(x);
        var east = a * EastProjection(x) + b * EastProjection(y);
        if (Math.Abs(east) < 1e-12) throw new InvalidOperationException("Horizonte leste indeterminado.");
        if (east < 0) (a, b) = (-a, -b);
        var asc = Normalize(Math.Atan2(b, a) * 180 / Math.PI);
        // The meridian is perpendicular to the east vector. Select the intersection
        // whose equatorial right ascension equals local sidereal time (upper transit).
        var ma = EastProjection(y);
        var mb = -EastProjection(x);
        double AlongMeridian(AstroVector v) => v.x * Math.Cos(theta) + v.y * Math.Sin(theta);
        if (ma * AlongMeridian(x) + mb * AlongMeridian(y) < 0) (ma, mb) = (-ma, -mb);
        var mc = Normalize(Math.Atan2(mb, ma) * 180 / Math.PI);
        var first = 30 * Math.Floor(asc / 30);
        var houses = Enumerable.Range(0, 12).Select(i => Normalize(first + 30 * i)).ToArray();
        return new Result(asc, mc, houses);
    }

    private static double Radians(double degrees) => degrees * Math.PI / 180;
    private static double Normalize(double degrees) => ((degrees % 360) + 360) % 360;
}
