namespace LibraryManagementSystem_BE.Services.Finance;

public static class LibraryBusinessDate
{
    private static readonly TimeZoneInfo HoChiMinh = ResolveTimeZone();

    public static DateOnly Today(DateTime? utcNow = null)
    {
        var instant = utcNow ?? DateTime.UtcNow;
        var utc = instant.Kind == DateTimeKind.Utc ? instant : DateTime.SpecifyKind(instant, DateTimeKind.Utc);
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(utc, HoChiMinh));
    }

    private static TimeZoneInfo ResolveTimeZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Asia/Ho_Chi_Minh"); }
        catch (TimeZoneNotFoundException) { return TimeZoneInfo.FindSystemTimeZoneById("SE Asia Standard Time"); }
    }
}
