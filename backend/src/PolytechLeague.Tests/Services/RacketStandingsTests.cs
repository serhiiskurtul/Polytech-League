using Xunit;
using PolytechLeague.Application.Services.Implementations;
using static PolytechLeague.Application.Services.Implementations.RacketStandings;

namespace PolytechLeague.Tests.Services;

public class RacketStandingsTests
{
    [Fact]
    public void Win_gives_one_point_and_loss_gives_zero()
    {
        var table = Calculate([new MatchResult(1, 2, 2, 1, null)]);

        Assert.Equal(1, table[1].Points);
        Assert.Equal(0, table[2].Points);
        Assert.Equal(1, table[1].SetDifference);
        Assert.Equal(-1, table[2].SetDifference);
    }

    [Fact]
    public void Equal_points_are_ordered_by_set_difference()
    {
        // 1 перемагає 2 з рахунком 2:0, 2 перемагає 3 з рахунком 2:1, 3 перемагає 1 з рахунком 2:1 — у всіх по 1 очку
        var table = Calculate([
            new MatchResult(1, 2, 2, 0, null),
            new MatchResult(2, 3, 2, 1, null),
            new MatchResult(3, 1, 2, 1, null),
        ]);

        Assert.All(table.Values, s => Assert.Equal(1, s.Points));
        Assert.Equal(new long[] { 1, 3, 2 }, Order(table, [2, 3, 1]).ToArray());
    }

    [Fact]
    public void Explicit_winner_overrides_set_score_and_players_without_matches_get_zero()
    {
        var table = Calculate([new MatchResult(1, 2, 0, 0, 2)]);

        Assert.Equal(1, table[2].Points);
        // 1 і 5 мають по 0 очок і 0 різниці, тож лишаються в початковому порядку
        Assert.Equal(new long[] { 2, 5, 1 }, Order(table, [5, 1, 2]).ToArray());
    }
}
