namespace PolytechLeague.Application.Services.Implementations;

/// <summary>
/// Таблиця для особистих матчів настільного тенісу та бадмінтону (гра до 2 виграних партій):
/// 1 очко за перемогу, 0 за поразку; при рівних очках вище той, у кого краща різниця партій.
/// </summary>
public static class RacketStandings
{
    public record MatchResult(long Player1Id, long Player2Id, int Player1Sets, int Player2Sets, long? WinnerId);

    public record Standing(double Points, int SetDifference);

    public static Dictionary<long, Standing> Calculate(IEnumerable<MatchResult> matches)
    {
        var table = new Dictionary<long, (int Wins, int SetDiff)>();

        void Add(long playerId, bool won, int setDiff)
        {
            table.TryGetValue(playerId, out var current);
            table[playerId] = (current.Wins + (won ? 1 : 0), current.SetDiff + setDiff);
        }

        foreach (var m in matches)
        {
            var winner = m.WinnerId
                ?? (m.Player1Sets > m.Player2Sets ? m.Player1Id
                    : m.Player2Sets > m.Player1Sets ? m.Player2Id
                    : (long?)null);

            Add(m.Player1Id, winner == m.Player1Id, m.Player1Sets - m.Player2Sets);
            Add(m.Player2Id, winner == m.Player2Id, m.Player2Sets - m.Player1Sets);
        }

        return table.ToDictionary(kv => kv.Key, kv => new Standing(kv.Value.Wins, kv.Value.SetDiff));
    }

    /// <summary>Порядок місць: очки, потім різниця партій.</summary>
    public static IEnumerable<long> Order(Dictionary<long, Standing> table, IEnumerable<long> playerIds) =>
        playerIds
            .OrderByDescending(id => table.TryGetValue(id, out var s) ? s.Points : 0)
            .ThenByDescending(id => table.TryGetValue(id, out var s) ? s.SetDifference : 0);
}
