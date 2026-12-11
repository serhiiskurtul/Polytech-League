using PolytechLeague.Domain.Entities.TableTennis;
using Microsoft.Extensions.Logging;
using PolytechLeague.Application.Services.Interfaces.TableTennis;
using PolytechLeague.Persistence.Database;
using Microsoft.EntityFrameworkCore;

namespace PolytechLeague.Application.Services.Implementations.TableTennis;

public class TableTennisMatchService(
    ApplicationDbContext _dbcontext,
    ILogger<AbstractEntityService<TableTennisMatch>> _logger
) :
    AbstractEntityService<TableTennisMatch>(_dbcontext, _logger),
    ITableTennisMatchService
{
    protected override void UpdateValues(TableTennisMatch oldEntity, TableTennisMatch newEntity)
    {
        oldEntity.TournamentId = newEntity.TournamentId;
        oldEntity.Player1Id = newEntity.Player1Id;
        oldEntity.Player2Id = newEntity.Player2Id;
        oldEntity.HomeTeamId = newEntity.HomeTeamId;
        oldEntity.AwayTeamId = newEntity.AwayTeamId;
        oldEntity.WinnerId = newEntity.WinnerId;
        oldEntity.WinnerTeamId = newEntity.WinnerTeamId;
        oldEntity.HomeTeamScore = newEntity.HomeTeamScore;
        oldEntity.AwayTeamScore = newEntity.AwayTeamScore;
        oldEntity.Stage = newEntity.Stage;
        oldEntity.TableNumber = newEntity.TableNumber;
        oldEntity.SetsToWin = newEntity.SetsToWin;
    }

    public override async Task<TableTennisMatch> CreateAsync(TableTennisMatch entity, CancellationToken cancellationToken = default)
    {
        var created = await base.CreateAsync(entity, cancellationToken);
        if (IsSingles(entity)) await RecalculateStandingsAsync(entity.TournamentId, cancellationToken);
        return created;
    }

    public override async Task UpdateAsync(long id, TableTennisMatch newEntity, CancellationToken cancellationToken = default)
    {
        await base.UpdateAsync(id, newEntity, cancellationToken);
        if (IsSingles(newEntity)) await RecalculateStandingsAsync(newEntity.TournamentId, cancellationToken);
    }

    public override async Task DeleteAsync(long id, CancellationToken cancellationToken = default)
    {
        var match = await _dbcontext.TableTennisMatches.AsNoTracking().FirstOrDefaultAsync(m => m.Id == id, cancellationToken);
        await base.DeleteAsync(id, cancellationToken);
        if (match != null && IsSingles(match)) await RecalculateStandingsAsync(match.TournamentId, cancellationToken);
    }

    private static bool IsSingles(TableTennisMatch m) => m.Player1Id != null && m.Player2Id != null;

    // Очки учасників рахуються з особистих матчів: 1 за перемогу, місце — за очками та різницею партій
    private async Task RecalculateStandingsAsync(long tournamentId, CancellationToken cancellationToken)
    {
        var matches = await _dbcontext.TableTennisMatches
            .AsNoTracking()
            .Where(m => m.TournamentId == tournamentId && m.Player1Id != null && m.Player2Id != null)
            .Select(m => new RacketStandings.MatchResult(
                m.Player1Id!.Value, m.Player2Id!.Value, m.HomeTeamScore ?? 0, m.AwayTeamScore ?? 0, m.WinnerId))
            .ToListAsync(cancellationToken);

        var table = RacketStandings.Calculate(matches);
        var participants = await _dbcontext.TableTennisEventParticipants
            .Where(p => p.TournamentId == tournamentId)
            .ToListAsync(cancellationToken);

        var rank = 1;
        foreach (var playerId in RacketStandings.Order(table, participants.Select(p => p.PlayerId)))
        {
            var participant = participants.First(p => p.PlayerId == playerId);
            participant.Points = table.TryGetValue(playerId, out var s) ? s.Points : 0;
            participant.Rank = rank++;
        }

        await _dbcontext.SaveChangesAsync(cancellationToken);
    }
}
